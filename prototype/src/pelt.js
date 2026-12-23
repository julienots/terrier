import * as T from 'three'
import { clothe } from './matter.js'
import { beast } from './assets.js'
// Fur drawn in thin layers. Each layer keeps only the hairs long enough to reach it.
const peltHead = `
attribute vec4 coat;
attribute vec3 comb;
uniform float layers,longest;
uniform vec3 drag;
varying vec4 vCoat;
varying vec3 vRoot;
varying float vLayer;
`
export function pelt(name, o = {}) {
  const source = beast(name),
    g = new T.InstancedBufferGeometry()
  for (const k in source.attributes) g.setAttribute(k, source.attributes[k])
  g.setIndex(source.index)
  g.instanceCount = o.layers || 10
  const uniforms = {
    layers: { value: o.layers || 10 },
    longest: { value: source.userData.fur * (o.length || 1) },
    drag: { value: new T.Vector3() },
    fine: { value: o.fine || 78 },
  }
  const material = clothe(new T.MeshLambertMaterial(), {
    key: 'pelt' + (o.shine || ''),
    rim: 0.55,
    clean: true,
    gloss: o.shine || 0,
    sharp: o.sharp,
    extra: {
      uniforms,
      vertexHead: peltHead,
      vertex: `
        vCoat=coat;vRoot=position;
        vLayer=float(gl_InstanceID)/max(layers-1.,1.);
        float hair=coat.a*longest*vLayer;
        transformed+=normal*hair*(1.-.32*vLayer)+comb*hair*(.35+.75*vLayer)+drag*hair*vLayer;`,
      head: `
        varying vec4 vCoat;varying vec3 vRoot;varying float vLayer;uniform float fine;
        float peltHash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}`,
      color: `
        vec3 cell=vRoot*fine;
        float seed=peltHash(floor(cell)+7.);
        float seed2=peltHash(floor(cell*.31)+31.);
        if(vLayer>.01){
          vec3 f=fract(cell)-.5;
          if(vCoat.a<.012||seed<vLayer*vLayer*.92+.04||dot(f,f)>.62*(1.12-vLayer))discard;
        }
        vec3 dye=pow(vCoat.rgb,vec3(2.2));
        float furry=smoothstep(.0,.12,vCoat.a);
        diffuseColor.rgb=dye*mix(1.,(.42+.72*vLayer)*(.8+.34*seed)*(.86+.28*seed2),furry);`,
      light: `
        float back=max(0.,dot(-V,L))*.75+.25;
        outgoingLight+=air[1].rgb*shade*(diffuseColor.rgb+.035)*pow(rim,.8)*back*furry*(.35+.75*vLayer);`,
    },
  })
  return { geometry: g, material, uniforms }
}
