import * as T from 'three'
import { common } from './surfaces.js'
import { Model, TAU, attach } from './models.js'
import { lake, rng } from './world.js'

// Ripples propagate out from each pair of feet. Mix sky, canopy and the
// shallows using the slope of the surface and the grazing angle of the eye.
export function pond(scene) {
  const wakes = [new T.Vector3(), new T.Vector3()]
  const water = new T.ShaderMaterial({
    uniforms: { ...common, wake: { value: wakes } },
    vertexShader: `
     varying vec3 world;
     void main(){
       world=(modelMatrix*vec4(position,1.)).xyz;
       gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
     }`,
    fragmentShader: `
    varying vec3 world;
    uniform sampler2D crown;
    uniform vec3 wake[2];
    uniform float forestTime,darkness;
    void main(){
     float t=forestTime;
     vec2 q=world.xz;
     vec2 p=(q-vec2(26.,17.))*vec2(.85,1.);
     float d=length(p);
     vec2 slope=.026*cos(vec2(q.x*3.+q.y,q.y*3.1+q.x)+t*1.72)+.023*sin(q.yx*6.-t*1.15);
     slope+=.014*sin(q*18.+sin(q.yx*5.+t));
     float ripple=0.;
     for(int i=0;i<2;i++){
       vec2 diff=q-wake[i].xy;
       float r=length(diff);
       float h=sin(r*15.-t*7.)*exp(-r*1.44)*wake[i].z;
       ripple+=h;
       slope+=diff/max(.12,r)*h*.37;
     }
     vec3 V=normalize(cameraPosition-world);
     vec3 n=normalize(vec3(slope.x,1.,slope.y));
     vec3 R=reflect(-V,n);
     vec2 skyUV=R.xz/(max(R.y,.038)+.22)*.13+q*.067;
     float gaps=textureLod(crown,skyUV,1.8).r;
     vec3 light=mix(vec3(1.,.86,.51),vec3(.196,.42,.76),darkness);
     vec3 reflection=mix(vec3(.03,.095,.05),vec3(.46,.79,.92),smoothstep(.06,.91,gaps))*light;
     float fresnel=.14+.86*pow(1.-clamp(dot(n,V),0.,1.),4.);
     float edge=smoothstep(4.5,8.,d);
     vec3 under=mix(vec3(.008,.127,.144),vec3(.139,.32,.138),edge)*(1.-.84*darkness);
     float sun=pow(max(0.,dot(R,normalize(vec3(.88,1.,-.73)))),235.);
     vec3 col=mix(under,reflection,fresnel)+light*(sun*2.+abs(ripple)*.38);
     col+=light*pow(max(0.,dot(R,normalize(vec3(.75,.36,-.79)))),75.)*.21;
     gl_FragColor=vec4(col,1.);
     #include <colorspace_fragment>
   }`,
  })
  const basin = attach(scene, new T.Mesh(new T.CircleGeometry(1, 72), water), 26, -0.32, 17)
  basin.rotation.x = -Math.PI * 0.5
  basin.scale.set(10.24, 8.7, 1)
  const pads = new Model(),
    r = rng(317)
  for (let i = 0; i < 18; i++) {
    const a = i * 2.39,
      d = 3.35 + 3.45 * r(),
      x = 26 + (Math.cos(a) * d) / 0.85,
      z = 17 + Math.sin(a) * d
    const radius = 0.28 + r() * 0.58
    const rim = (t) => [
      x + Math.cos(a + t) * radius,
      -0.279 + 0.021 * Math.sin(t * 5),
      z + Math.sin(a + t) * radius,
    ]
    for (let j = 0; j < 20; j++) {
      const next = rim((j + 1) * 0.297)
      pads.tri([x, -0.3, z], rim(j * 0.297), next, 0x356330, 0x8eab46)
      if (j % 2) pads.rod([x, -0.287, z], next, 0.01, 0.004, 0x96a953, 4)
    }
    if (i % 4 === 0) {
      for (let j = 0; j < 16; j++) {
        const angle = (j * TAU) / 16,
          size = j % 2 ? 0.2 : 0.145
        pads.rod(
          [x, -0.29, z],
          [x + Math.cos(angle) * size, -0.175 + (j % 2 ? 0.057 : 0.19), z + Math.sin(angle) * size],
          0.074,
          0.015,
          j % 2 ? 0xf9b6bd : 0xfff0ce,
          7,
        )
      }
      pads.ball(x, -0.097, z, 0.086, 0.084, 0.085, 0xffac26)
    }
  }
  const raft = attach(scene, pads.mesh(false))
  return (g, t, p) => {
    basin.visible = raft.visible = lake(p.x, p.z) < 43
    if (!basin.visible) return
    raft.position.y = 0.008 * Math.sin(t * 1.72)
    g.players.forEach((v, i) => {
      wakes[i].set(
        v.x,
        v.z,
        (i === 0 || g.duo) && !v.y && lake(v.x, v.z) < 8 ? 0.32 + Math.min(0.95, v.speed * 0.34) : 0,
      )
    })
  }
}
