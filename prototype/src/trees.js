import * as T from 'three'
import { rng, wilds, trees as grove, height, clip } from './world.js'
import { lands } from './lands.js'
import { texture } from './assets.js'
import { lambert } from './matter.js'

const { sin, cos, PI, max, min, hypot, floor: whole } = Math
const TAU = PI * 2
const X = new T.Vector3(),
  Y = new T.Vector3(),
  Z = new T.Vector3(),
  P = new T.Vector3()
// Bark follows curved limbs. The texture wraps around and climbs with the length.
class Wood {
  constructor() {
    this.p = []
    this.n = []
    this.t = []
    this.i = []
  }
  limb(points, radii, sides, flute = 0) {
    const start = this.p.length / 3
    let run = 0
    points.forEach((c, k) => {
      const a = points[max(0, k - 1)],
        b = points[min(points.length - 1, k + 1)]
      Y.subVectors(b, a).normalize()
      X.set(1, 0, 0).addScaledVector(Y, -Y.x)
      if (X.lengthSq() < 0.05) X.set(0, 0, 1).addScaledVector(Y, -Y.z)
      X.normalize()
      Z.crossVectors(X, Y)
      if (k) run += c.distanceTo(points[k - 1])
      for (let s = 0; s <= sides; s++) {
        const u = (s / sides) * TAU,
          wave = flute ? 1 + flute * max(0, 1 - run / 5) ** 2 * (0.5 + 0.5 * cos(u * 5 + 0.6)) : 1
        const r = radii[k] * wave
        P.copy(X).multiplyScalar(cos(u)).addScaledVector(Z, sin(u))
        this.p.push(c.x + P.x * r, c.y + P.y * r, c.z + P.z * r)
        this.n.push(P.x, P.y, P.z)
        this.t.push((s / sides) * max(1, Math.round(radii[0] * 1.5)), run * 0.13)
        if (k && s) {
          const q = start + k * (sides + 1) + s
          this.i.push(q - sides - 2, q - sides - 1, q, q - sides - 2, q, q - 1)
        }
      }
    })
  }
  build() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.t, 2))
    g.setIndex(this.i)
    return g
  }
}
class Leaves {
  constructor(centre) {
    this.p = []
    this.n = []
    this.t = []
    this.c = []
    this.i = []
    this.centre = centre
  }
  card(at, dir, roll, w, h, cell, deep) {
    Y.copy(dir).normalize()
    X.set(cos(roll), 0, sin(roll)).addScaledVector(Y, -(cos(roll) * Y.x + sin(roll) * Y.z)).normalize()
    const u0 = (cell % 2) * 0.5,
      v0 = whole(cell / 2) * 0.5,
      k = this.p.length / 3
    for (const [s, t] of [
      [-0.5, 0],
      [0.5, 0],
      [-0.5, 1],
      [0.5, 1],
    ]) {
      P.copy(at).addScaledVector(X, s * w).addScaledVector(Y, t * h)
      this.p.push(P.x, P.y, P.z)
      Z.copy(P).sub(this.centre)
      Z.y = Z.y * 1.1 + 1.5
      Z.normalize()
      this.n.push(Z.x, Z.y, Z.z)
      this.t.push(u0 + (s + 0.5) * 0.496 + 0.002, v0 + (1 - t) * 0.496 + 0.002)
      this.c.push(deep)
    }
    this.i.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
  }
  build() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.t, 2))
    g.setAttribute('deep', new T.Float32BufferAttribute(this.c, 1))
    g.setIndex(this.i)
    return g
  }
}
const vec = (x, y, z) => new T.Vector3(x, y, z)
// A tree with a trunk radius of 2 and a height of about 34.
function broad(level) {
  const r = rng(4071),
    wood = new Wood(),
    leaves = new Leaves(vec(0, 22, 0))
  const sides = [16, 9, 5][level]
  const lean = (y) => vec(0.5 * sin(y * 0.13), y, 0.6 * sin(y * 0.1 + 1) - 0.5)
  const ys = level === 0 ? [-2, 0, 0.7, 1.7, 3.4, 6, 10, 15, 21, 27] : level === 1 ? [-2, 0, 1.6, 5, 12, 21, 27] : [-2, 1.2, 14, 26]
  wood.limb(
    ys.map(lean),
    ys.map((y) => 2 * (1 - max(0, y) / 33) ** 0.85 * (1 + 0.85 * Math.exp(-max(0, y) * 0.95))),
    sides,
    level === 2 ? 0 : 0.5,
  )
  const limbs = 11
  for (let i = 0; i < limbs; i++) {
    const a = i * 2.4 + r() * 0.5,
      y = 9.5 + i * 1.55,
      long = 9.5 - i * 0.42 + r() * 2,
      rise = 0.3 + i * 0.055
    const pt = (t) => lean(y).add(vec(sin(a + t * 0.4) * long * t, long * (rise * t + 0.25 * t * t - 0.05 * sin(t * 6)), cos(a + t * 0.4) * long * t))
    const q = 0.85 - i * 0.055
    if (level < 2) wood.limb(level ? [pt(0), pt(0.5), pt(1)] : [0, 0.25, 0.5, 0.75, 1].map(pt), level ? [q * 0.8, q * 0.45, 0.06] : [q, q * 0.72, q * 0.5, q * 0.3, 0.05], level ? 4 : 6)
    const twigs = [7, 3, 1][level]
    for (let j = 0; j < twigs; j++) {
      const t = level === 2 ? 0.55 : 0.3 + (0.72 * (j + 0.5)) / twigs + r() * 0.06,
        base = pt(t)
      const s = a + (j % 2 ? 1 : -1) * (0.4 + r() * 0.8)
      if (level === 0 && j % 2) {
        const tip = base.clone().add(vec(sin(s) * 2.6, 0.9, cos(s) * 2.6))
        wood.limb([base, tip], [q * 0.22, 0.03], 3)
      }
      for (let k = 0; k < (level === 2 ? 3 : 2); k++) {
        const b = s + k * 1.7 + r(),
          size = [5.2, 7.6, 12.5][level] * (0.85 + 0.3 * r())
        const at = base.clone().add(vec(sin(b) * 1.1, r() * 1.4 - 0.5, cos(b) * 1.1))
        const d = vec(sin(b) * 0.9, 0.25 + r() * 0.75 - (k % 2) * 0.55, cos(b) * 0.9)
        leaves.card(at, d, r() * TAU, size, size, (i + j) % 3 === 0 ? 1 : (i + j + k) % 5 === 0 ? 3 : 0, 0.55 + 0.45 * t)
      }
    }
  }
  const crown = [18, 8, 4][level]
  for (let i = 0; i < crown; i++) {
    const b = i * 2.4,
      s = [5.4, 8, 12][level],
      h = 23 + (i / crown) * 8
    leaves.card(lean(h).add(vec(sin(b) * 2, 0, cos(b) * 2)), vec(sin(b), 0.75, cos(b)), r() * TAU, s, s, i % 3 ? 0 : 1, 0.95)
  }
  return [wood.build(), leaves.build()]
}
function pine(level) {
  const r = rng(977),
    wood = new Wood(),
    leaves = new Leaves(vec(0, 15, 0))
  const sides = [14, 8, 5][level]
  const ys = level === 0 ? [-2, 0, 0.8, 2, 5, 12, 22, 40] : level === 1 ? [-2, 0, 2, 12, 40] : [-2, 2, 40]
  wood.limb(
    ys.map((y) => vec(0.2 * sin(y * 0.2), y, 0)),
    ys.map((y) => 1.85 * (1 - max(0, y) / 42) * (1 + 0.6 * Math.exp(-max(0, y) * 1.1))),
    sides,
    level === 2 ? 0 : 0.35,
  )
  const tiers = [12, 8, 5][level]
  for (let i = 0; i < tiers; i++) {
    const f = i / (tiers - 1),
      y = 8.5 + f * 29.5,
      long = 11.5 * (1 - f) ** 0.8 + 1.6
    const n = [8, 6, 4][level]
    for (let j = 0; j < n; j++) {
      const a = (j / n) * TAU + i * 0.7 + r() * 0.3,
        from = vec(sin(a) * 0.5, y + r() * 1.4, cos(a) * 0.5)
      const d = vec(sin(a), -0.32 + f * 0.75 + r() * 0.1, cos(a))
      if (level === 0) wood.limb([from, from.clone().addScaledVector(d, long * 0.75)], [0.24 * (1 - f * 0.6), 0.03], 3)
      const w = long * [0.62, 0.8, 1.15][level]
      leaves.card(from, d, a + PI / 2 + 0.2, w, long * 1.04, 2, 0.7)
      if (level < 2) leaves.card(from.clone().addScaledVector(d, long * 0.24), d.clone().add(vec(0.12, 0.17, -0.1)), a + 0.35, w * 0.9, long * 0.82, 2, 0.95)
    }
  }
  return [wood.build(), leaves.build()]
}
export function makeTrees(scene, low) {
  const wood = lambert(
    { map: texture('bark'), normalMap: texture('bark_n', false), normalScale: new T.Vector2(1.6, 1.6) },
    {
      key: 'bark',
      rim: 0.25,
      extra: {
        color: `
        float foot=smoothstep(3.6,.0,vTree.y);
        diffuseColor.rgb*=2.3*mix(vec3(.72,.62,.52),vec3(.92,.86,.76),smoothstep(0.,18.,vTree.y));
        float damp=smoothstep(.2,.75,textureLod(crown,vec2(vGround.x+vGround.z,vGround.y)*.05,2.).r+.45*foot-.35);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.21,.045)*(.35+diffuseColor.g*3.4),damp*.62*smoothstep(-.5,.6,vTree.w));
        diffuseColor.rgb*=.5+.5*smoothstep(-.3,1.6,vTree.y);`,
        vertexHead: 'varying vec4 vTree;\n',
        vertex: 'vTree=vec4(position,normal.y*.6+normal.z);\n',
        head: 'varying vec4 vTree;\n',
      },
    },
  )
  const leaf = lambert(
    { map: texture('leaves', true, false), alphaTest: 0.42, side: T.DoubleSide },
    {
      kind: 'leaf',
      key: 'foliage',
      through: 0.55,
      extra: {
        sway: true,
        vertexHead: 'attribute float deep;varying float vDeep;\n',
        vertex: `{
        vDeep=deep;
        vec3 q=(instanceMatrix*vec4(position,1.)).xyz;
        float t=air[0].w,k=clamp(position.y*.03,0.,1.2);
        vec2 b=breeze(q*.35,1.);
        transformed.xz+=b*k*1.5;
        transformed+=vec3(sin(t*2.3+q.x*.7+q.y),.7*sin(t*2.9+q.z*.8),cos(t*2.1+q.y*.6+q.z))*.13*air[8].z;
        }`,
        head: 'varying float vDeep;\n',
        color: 'diffuseColor.rgb*=1.75*vDeep*vDeep;\n',
        normal: 'normal=normalize(vNormal);\n',
        light: 'shade=max(shade,.45);\n',
      },
    },
  )
  leaf.shadowSide = T.DoubleSide
  const all = []
  const hue = new T.Color(),
    old = new T.Color(0x86a23a)
  for (const t of wilds) {
    const l = lands[t.land]
    hue.set(l.leaf).lerp(old, 0.35 + 0.3 * sin(t.x * 3.1))
    if (t.pine) hue.lerp(new T.Color(0x6f8f55), 0.6)
    all.push({ ...t, y: height(t.x, t.z), hue: hue.clone() })
  }
  for (const t of grove) {
    const red = min(1, max(0, (t.z - 20) / 24))
    all.push({ ...t, y: height(t.x, t.z), pine: false, turn: t.x * 2.1, hue: new T.Color(0x94ad42).lerp(new T.Color(0xc86a2a), red * 0.8), high: Math.hypot(t.x - clip.x, t.z - clip.z) < 15 ? 1.25 : 1 })
  }
  const dummy = new T.Object3D()
  for (const t of all) {
    const s = t.r / 2,
      tall = max(0.72, s ** 0.62) * (t.high || 1) * (0.92 + 0.16 * sin(t.x * 7.7) ** 2)
    dummy.position.set(t.x, t.y - 0.25, t.z)
    dummy.rotation.set(0.03 * sin(t.z), t.turn, 0.03 * cos(t.x * 2))
    const wide = Math.max(s, tall * 0.62)
    dummy.scale.set(s, tall, s)
    dummy.updateMatrix()
    t.trunk = dummy.matrix.toArray()
    dummy.scale.set(wide, tall, wide)
    dummy.updateMatrix()
    t.crown = dummy.matrix.toArray()
    t.top = 40 * tall
    t.span = 14 * wide
    // Limbs grow with the crown, so slim trunks keep a full head of leaves.
  }
  const kinds = [broad, pine].map((make) =>
    [0, 1, 2].map((level) =>
      make(level).map((g, part) => {
        const cap = [90, 260, 900][level]
        const m = new T.InstancedMesh(g, part ? leaf : wood, cap)
        m.instanceColor = part ? new T.InstancedBufferAttribute(new Float32Array(cap * 3), 3) : null
        m.frustumCulled = false
        m.castShadow = level === 0 && (!part || !low)
        m.receiveShadow = !part && level === 0
        m.count = 0
        scene.add(m)
        return m
      }),
    ),
  )
  const reach = low ? [44, 105] : [62, 150]
  const sphere = new T.Sphere()
  let farLimit = low ? 300 : 430
  return {
    update(p, frustum, eye) {
      for (const k of kinds) for (const l of k) for (const m of l) m.count = 0
      for (const t of all) {
        const d = hypot(t.x - eye.x, t.z - eye.z)
        if (d > farLimit) continue
        const near = hypot(t.x - p.x, t.z - p.z) < 34
        sphere.center.set(t.x, t.y + t.top * 0.45, t.z)
        sphere.radius = t.top * 0.58
        if (!near && !frustum.intersectsSphere(sphere)) continue
        const level = d < reach[0] ? 0 : d < reach[1] ? 1 : 2
        const [w, l] = kinds[t.pine ? 1 : 0][level],
          i = w.count
        if (i >= w.instanceMatrix.count) continue
        w.instanceMatrix.array.set(t.trunk, i * 16)
        l.instanceMatrix.array.set(t.crown, i * 16)
        l.instanceColor.array[i * 3] = t.hue.r
        l.instanceColor.array[i * 3 + 1] = t.hue.g
        l.instanceColor.array[i * 3 + 2] = t.hue.b
        w.count = l.count = i + 1
      }
      for (const k of kinds)
        for (const l of k)
          l.forEach((m, part) => {
            m.visible = m.count > 0
            if (!m.visible) return
            m.instanceMatrix.clearUpdateRanges()
            m.instanceMatrix.addUpdateRange(0, m.count * 16)
            m.instanceMatrix.needsUpdate = true
            if (part) m.instanceColor.needsUpdate = true
          })
    },
  }
}
