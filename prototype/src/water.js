import * as T from 'three'
import { waterLevel } from './lands.js'
import { lightHead } from './matter.js'
import { airUniform } from './air.js'
import { crown } from './matter.js'
import { field } from './ground.js'

export const wakes = Array.from({ length: 4 }, () => new T.Vector4(0, 0, 0, 0))
export const waterHead = `
uniform vec4 wake[4];
vec3 waves(vec2 p,float away,out float crest){
  float t=air[0].w;
  vec2 g=vec2(0.);crest=0.;
  float amp=1.,f=.42;vec2 q=p;
  for(int i=0;i<5;i++){
    float a=float(i)*2.17+.4;vec2 d=vec2(cos(a),sin(a));
    float x=dot(d,q)*f+t*(.7+float(i)*.42)+1.7*sin(dot(d.yx,q)*f*.37);
    g+=d*cos(x)*amp*.062;crest+=sin(x)*amp*.2;
    amp*=.78;f*=1.83;
  }
  float fine=exp(-away*.055);
  g+=fine*(vec2(sin(p.x*5.3+p.y*3.1+t*2.7)+sin(p.y*9.7-p.x*4.+t*3.9)*.6,sin(p.y*5.9-p.x*2.7+t*2.3)+sin(p.x*10.3+p.y*3.+t*4.3)*.6)*.045);
  for(int i=0;i<4;i++){
    if(wake[i].z<.01)continue;
    vec2 v=p-wake[i].xy;float r=length(v);
    float h=sin(r*5.5-t*9.)*exp(-r*.62)*wake[i].z;
    g+=v/max(r,.2)*h*.24;crest+=h*.9;
  }
  // Rain draws small rings.
  if(air[8].w>.01&&away<40.){
    vec2 c=floor(p*1.4),k=fract(p*1.4)-.5;
    float s=fract(sin(dot(c,vec2(12.98,78.2)))*43758.5),u=fract(t*1.1+s);
    float r=length(k-(fract(vec2(s*7.,s*13.))-.5)*.5);
    g+=normalize(k+.001)*sin(r*46.-u*22.)*exp(-r*7.)*(1.-u)*step(r,u*.55)*air[8].w*.5;
  }
  return normalize(vec3(-g.x,1./(1.+away*.004),-g.y));
}`
export function makeWater(scene) {
  const g = new T.PlaneGeometry(900, 900, 1, 1).rotateX(-Math.PI / 2)
  const m = new T.ShaderMaterial({
    uniforms: { air: airUniform, crown, wake: { value: wakes }, fieldMap: { value: field.map } },
    transparent: true,
    vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `varying vec3 w;uniform sampler2D fieldMap;
    ${lightHead}
    ${waterHead}
    void main(){
      float away=length(w-cameraPosition),crest;
      vec3 n=waves(w.xz,away,crest),V=normalize(cameraPosition-w);
      float close=1.-smoothstep(44.,58.,length(w.xz-air[5].xz));
      float depth=close>0.?w.y-texture2D(fieldMap,(w.xz+n.xz*1.2+.5)/128.).x:3.;
      depth=mix(3.,depth,close);
      float sun=dapple(w);
      float fres=.03+.97*pow(1.-max(dot(n,V),0.),5.);
      vec3 R=reflect(-V,n);R.y=abs(R.y);
      vec3 sky=skyColor(R);
      // The banks and crowns darken low reflections.
      sky=mix(sky*vec3(.23,.3,.2),sky,smoothstep(.10,.62,R.y+.22*(textureLod(crown,R.xz*.4+w.xz*.01,2.).r-.5)));
      vec3 light=air[1].rgb*.32*sun+skyColor(vec3(0.,1.,0.))*.35;
      float d=clamp(depth/2.4,0.,1.);
      vec3 body=mix(vec3(.12,.17,.075),vec3(.012,.05,.042),pow(d,.6))*light;
      vec3 col=mix(body,sky,fres);
      vec3 H=normalize(air[0].xyz+V);
      col+=air[1].rgb*pow(max(dot(n,H),0.),340.)*5.*sun;
      // Light seen through the crest of small waves.
      col+=air[1].rgb*vec3(.05,.13,.07)*max(0.,crest-.12)*sun*(1.-d*.4)*.5;
      float line=smoothstep(.34,.0,depth+.13*sin(air[0].w*1.3+w.x*.6+w.z*.8)+.12*crest);
      float speck=textureLod(crown,w.xz*.23+n.xz*.8,0.).r;
      float foam=line*smoothstep(.75,.2,speck)*close;
      col=mix(col,(air[1].rgb*.3*sun+sky*.3)*1.15+.02,foam*.8);
      float alpha=mix(smoothstep(-.02,.75,depth)*.55+.42,1.,max(fres,d));
      alpha=max(alpha*smoothstep(-.03,.10,depth),foam);
      gl_FragColor=vec4(throughAir(col,w-cameraPosition,cameraPosition),alpha);
    }`,
  })
  const mesh = new T.Mesh(g, m)
  mesh.position.y = waterLevel
  mesh.renderOrder = 2
  scene.add(mesh)
  return {
    update(p) {
      mesh.position.x = p.x
      mesh.position.z = p.z
    },
    mesh,
  }
}
