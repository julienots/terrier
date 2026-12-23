import * as T from 'three'
import { rng } from './world.js'
import { lambert } from './matter.js'
import { field } from './ground.js'

function tuft(blades, spread, thick, segments, r) {
  const pt = [],
    blade = [],
    idx = []
  for (let b = 0; b < blades; b++) {
    const a = r() * 6.283,
      d = Math.sqrt(r()) * spread,
      start = pt.length / 3,
      h = 0.55 + 0.6 * r(),
      turn = r() * 6.283
    const put = (side, t) => {
      pt.push(side * thick * (1 - t * t * 0.8) * (0.75 + h * 0.4), t, r())
      blade.push(Math.sin(a) * d, Math.cos(a) * d, turn, h)
    }
    for (let i = 0; i < segments; i++) {
      put(-1, i / segments)
      put(1, i / segments)
    }
    put(0, 1)
    for (let i = 0; i < segments - 1; i++) {
      const k = start + i * 2
      idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
    }
    const k = start + segments * 2 - 2
    idx.push(k, k + 1, k + 2)
  }
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pt, 3))
  g.setAttribute('blade', new T.Float32BufferAttribute(blade, 4))
  g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(pt.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
  g.setIndex(idx)
  return g
}
/* Three rings of tufts slide with the player. A seat keeps the same place in the
   world for as long as it is in range, so nothing ever swims over the ground. */
export function makeGrass(scene) {
  const rings = []
  function ring({ span, gap, blades, spread, thick, segments, inner = 0, outer, grow = 1, seed }) {
    const r = rng(seed),
      n = Math.round(span / gap),
      seat = new Float32Array(n * n * 2)
    // Shuffle the seats, so that a shorter draw thins the field evenly.
    const order = Array.from({ length: n * n }, (_, i) => i)
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1))
      ;[order[i], order[j]] = [order[j], order[i]]
    }
    order.forEach((k, i) => {
      seat[i * 2] = ((k % n) + 0.1 + 0.8 * r()) * (span / n)
      seat[i * 2 + 1] = (Math.floor(k / n) + 0.1 + 0.8 * r()) * (span / n)
    })
    const g = tuft(blades, spread, thick, segments, r)
    g.setAttribute('seat', new T.InstancedBufferAttribute(seat, 2))
    g.instanceCount = n * n
    const uniforms = {
      centre: { value: new T.Vector4(0, 0, span, grow) },
      range: { value: new T.Vector4(inner, outer, 0, 0) },
      fieldMap: { value: field.map },
      fieldTint: { value: field.tint },
      eyeLine: { value: new T.Vector4() },
    }
    const m = lambert(
      { side: T.DoubleSide },
      {
        kind: 'leaf',
        key: 'grass',
        through: 0.5,
        extra: {
          sway: true,
          uniforms,
          vertexHead: `
          attribute vec2 seat;attribute vec4 blade;
          uniform vec4 centre,range;
          uniform sampler2D fieldMap,fieldTint;
          varying vec4 vBlade;
          float seedOf(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.31);}`,
          vertex: `
          vec2 c=centre.xy;
          vec2 w=seat+floor((c-seat)/centre.z+.5)*centre.z;
          vec4 f=texture2D(fieldMap,(w+.5)/128.);
          vec4 hue=texture2D(fieldTint,(w+.5)/128.);
          float s=seedOf(floor(w*7.)),s2=fract(s*17.3);
          float away=length(w-air[5].xz);
          float edge=(1.-smoothstep(range.y*.72,range.y,away))*(range.x>0.?smoothstep(range.x*.72,range.x,away):1.);
          float alive=step(s,f.y*1.05)*edge;
          float t=position.y;
          float ear=step(.93,s2)*step(1.3,f.z);
          float h=f.z*(.62+.62*s2)*blade.w*alive*centre.w;
          // Keep the view open between the lens and the fox.
          vec2 e=w-cameraPosition.xz,v=air[5].xz-cameraPosition.xz;
          float l=max(length(v),.01),k=clamp(dot(e,v)/(l*l),0.,1.);
          float off=length(e-v*k);
          h*=mix(1.,.16+.84*smoothstep(.25,1.9,off+k*k*.9),step(k,.93));
          h*=smoothstep(.35,2.6,length(e));
          float a=blade.z+s*6.283;
          vec2 face=vec2(cos(a),sin(a));
          vec2 root=blade.xy*(.7+.6*s2);
          root=mat2(cos(s*9.),sin(s*9.),-sin(s*9.),cos(s*9.))*root;
          vec3 g=vec3(w.x+root.x,0.,w.y+root.y);
          g.y=texture2D(fieldMap,(g.xz+.5)/128.).x;
          vec2 bow=vec2(-face.y,face.x)*(.16+.34*s2)+breeze(vec3(g.x,g.y,g.z),.62+.3*s);
          vec2 da=g.xz-air[6].xy,db=g.xz-air[6].zw;
          float pa=max(0.,1.-length(da)/air[10].x),pb=max(0.,1.-length(db)/air[10].y);
          bow+=normalize(da+.001)*pa*1.5+normalize(db+.001)*pb*1.5;
          h*=1.-.45*max(pa,pb);
          float lean=min(length(bow),1.25);
          bow*=lean/max(length(bow),.001);
          float grow=min(1.,h*3.);
          vec3 q=g;
          q.xz+=face*position.x*grow*(1.+away*.028)+bow*h*t*t*.8;
          q.y+=h*t*(1.-.3*lean*lean*t)-.05;
          transformed=q;
          vBlade=vec4(pow(hue.rgb,vec3(2.2))*(.8+.45*s)*mix(vec3(1.),vec3(1.32,1.02,.62),step(.8,fract(s*41.))*.8),t);
          vBlade.rgb=mix(vBlade.rgb,vBlade.rgb*vec3(1.5,1.2,.8)+vec3(.09,.05,.0),ear*smoothstep(.55,.9,t));
          vBlade.rgb*=.62+.38*hue.a;
          vNormal=normalize(normalMatrix*vec3(bow.x*.5+face.y*.25,1.,bow.y*.5-face.x*.25));`,
          head: 'varying vec4 vBlade;\n',
          color: 'diffuseColor.rgb=vBlade.rgb*(.2+.95*vBlade.w*vBlade.w+.12*vBlade.w);\n',
          normal: 'normal=normalize(vNormal);\n',
        },
      },
    )
    const mesh = new T.Mesh(g, m)
    mesh.frustumCulled = false
    mesh.receiveShadow = true
    scene.add(mesh)
    rings.push({ mesh, uniforms, full: n * n, outer, span })
  }
  ring({ span: 27, gap: 0.5, blades: 7, spread: 0.34, thick: 0.034, segments: 3, outer: 15, seed: 91 })
  ring({ span: 56, gap: 0.92, blades: 6, spread: 0.62, thick: 0.05, segments: 2, inner: 13, outer: 33, seed: 92 })
  ring({ span: 104, gap: 1.75, blades: 6, spread: 1.25, thick: 0.075, segments: 1, inner: 30, outer: 58, grow: 1.05, seed: 93 })
  return {
    rings,
    update(p, dir, amount) {
      rings.forEach((r, i) => {
        // Lean the ring towards the view: half as many tufts for the same depth.
        const push = Math.max(0, r.outer - r.span / 2 + 0.5)
        r.uniforms.centre.value.x = p.x + dir.x * push
        r.uniforms.centre.value.y = p.z + dir.z * push
        r.mesh.geometry.instanceCount = Math.round(r.full * amount[i])
        r.mesh.visible = amount[i] > 0
      })
    },
  }
}
