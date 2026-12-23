import * as T from 'three'
import { lightHead, crown } from './matter.js'
import { airUniform } from './air.js'
import { waterHead, wakes } from './water.js'
import { Model, TAU, attach } from './models.js'
import { lake, rng } from './world.js'

// Ripples propagate out from each pair of feet. Mix sky, canopy and the
// shallows using the slope of the surface and the grazing angle of the eye.
export function pond(scene) {
  const water = new T.ShaderMaterial({
    uniforms: { air: airUniform, crown, wake: { value: wakes } },
    vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `varying vec3 w;
    ${lightHead}
    ${waterHead}
    void main(){
      float away=length(w-cameraPosition),crest;
      vec3 n=waves(w.xz*1.6,away,crest),V=normalize(cameraPosition-w);
      n=normalize(mix(n,waves(w.xz,away,crest),.5));
      float d=length((w.xz-vec2(26.,17.))*vec2(.85,1.));
      float sun=dapple(w),fres=.04+.96*pow(1.-max(dot(n,V),0.),4.5);
      vec3 R=reflect(-V,n);R.y=abs(R.y);
      vec3 sky=skyColor(R);
      sky=mix(sky*vec3(.2,.3,.17),sky,smoothstep(.12,.6,R.y+.3*(textureLod(crown,R.xz*.5+w.xz*.02,1.5).r-.5)));
      vec3 light=air[1].rgb*.32*sun+skyColor(vec3(0.,1.,0.))*.35;
      float edge=smoothstep(4.2,8.2,d);
      vec3 col=mix(mix(vec3(.01,.075,.07),vec3(.12,.20,.07),edge)*light,sky,fres);
      vec3 H=normalize(air[0].xyz+V);
      col+=air[1].rgb*pow(max(dot(n,H),0.),320.)*4.*sun;
      float speck=textureLod(crown,w.xz*.31+n.xz*.6,0.).r;
      col=mix(col,light*.8,smoothstep(8.15,8.6,d+.1*crest)*smoothstep(.8,.2,speck)*.5);
      gl_FragColor=vec4(throughAir(col,w-cameraPosition,cameraPosition),1.);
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
  }
}
