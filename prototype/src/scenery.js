import * as T from 'three'
import { height, floor, rocks, blossoms, dew, obstacles, clamp, rng, yard, paved, home } from './world.js'
import { props, bridges, lands, landWeights, hash, trail, waterLevel, landAt } from './lands.js'
import { camps } from './saga.js'
import { scan, scans, texture } from './assets.js'
import { lambert, lightHead, crown } from './matter.js'
import { air, airUniform } from './air.js'

const { sin, cos, PI, hypot, max, min, floor: whole } = Math
const dummy = new T.Object3D(),
  sphere = new T.Sphere(),
  tint = new T.Color()
// One draw call for every kind of object. Only what the camera sees is sent.
class Herd {
  constructor(scene, geometry, material, cap, o = {}) {
    this.mesh = new T.InstancedMesh(geometry, material, cap)
    if (o.colour) this.mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3)
    this.mesh.frustumCulled = false
    this.mesh.castShadow = o.cast ?? true
    this.mesh.receiveShadow = true
    this.mesh.count = 0
    this.cap = cap
    scene.add(this.mesh)
  }
  begin() {
    this.n = 0
  }
  put(matrix, colour, grow = 1) {
    if (this.n >= this.cap) return
    const a = this.mesh.instanceMatrix.array,
      k = this.n * 16
    a.set(matrix, k)
    if (grow < 1) for (let i = 0; i < 11; i++) a[k + i] *= grow
    if (colour && this.mesh.instanceColor) this.mesh.instanceColor.array.set(colour, this.n * 3)
    this.n++
  }
  end() {
    const m = this.mesh
    m.count = this.n
    m.visible = this.n > 0
    if (!this.n) return
    m.instanceMatrix.clearUpdateRanges()
    m.instanceMatrix.addUpdateRange(0, this.n * 16)
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }
}
const shine = { duck: [0.9, 60], apple: [0.7, 45], pears: [0.3, 24], watch: [1.4, 70], tea: [1.1, 60], toolbox: [0.4, 30], lamp: [0.6, 40], boots: [0.5, 30], bucket: [0.12, 16], can: [0.3, 20], watering: [0.6, 30], oil: [0.5, 30], trowel: [0.4, 24], saw: [0.5, 30], hammer: [0.4, 26] }
const skins = new Map()
export function skin(kind, o = {}) {
  const key = kind + (o.key || '')
  if (skins.has(key)) return skins.get(key)
  const e = scans[kind],
    s = shine[kind]
  const p = { map: texture(e.tex) }
  if (e.n) p.normalMap = texture(e.tex + '_n', false)
  if (e.alpha) {
    p.alphaTest = 0.45
    p.side = T.DoubleSide
  }
  const m = lambert(p, { key: 'scan' + (e.alpha ? 'a' : '') + (s ? 'g' + s : '') + (o.key || ''), gloss: s?.[0], sharp: s?.[1], rim: 0.25, veil: !e.big, extra: o.extra })
  skins.set(key, m)
  return m
}
const matrixOf = (x, y, z, turn, s, tilt = 0, roll = 0) => {
  dummy.rotation.order = 'YXZ'
  dummy.position.set(x, y, z)
  dummy.rotation.set(tilt, turn, roll)
  dummy.scale.setScalar(s)
  dummy.updateMatrix()
  return dummy.matrix.toArray()
}

// Tip a fallen object until its weight stops going down: that is how it would lie.
const fallen = { pot: 1, can: 1, hammer: 1, watering: 1, watch: 1 }
function settle(v, g) {
  const at = g.attributes.position,
    step = Math.max(1, Math.floor(at.count / 260)),
    mid = g.boundingSphere.center
  const weight = (t) => {
    const c = cos(t),
      s = sin(t)
    let low = 1e9
    for (let i = 0; i < at.count; i += step) low = Math.min(low, at.getY(i) * c - at.getZ(i) * s)
    return mid.y * c - mid.z * s - low
  }
  let t = v.tilt,
    here = weight(t)
  for (const way of [0.02, -0.02])
    for (let i = 0; i < 40; i++) {
      const next = weight(t + way)
      if (next >= here) break
      t += way
      here = next
    }
  return t
}
// Rest an object on the ground it really touches, whatever its tilt and the slope.
function seat(v, g) {
  const at = g.attributes.position,
    step = Math.max(1, Math.floor(at.count / 420)),
    p = new T.Vector3(),
    gap = []
  dummy.matrix.fromArray(matrixOf(v.x, 0, v.z, v.turn, v.s, v.tilt || 0))
  for (let i = 0; i < at.count; i += step) {
    p.fromBufferAttribute(at, i).applyMatrix4(dummy.matrix)
    gap.push([p.y - height(p.x, p.z), p.y])
  }
  gap.sort((a, b) => a[0] - b[0])
  if (v.tilt) return -gap[Math.floor(gap.length * 0.012)][0] - 0.06 * v.s - (v.sunk || 0)
  // Upright: bury the rim until its high side touches too.
  const low = Math.min(...gap.map((k) => k[1])),
    rim = gap.filter((k) => k[1] < low + 0.18 * v.s)
  return -Math.min(rim[Math.floor(rim.length * 0.8)][0], rim[0][0] + 1.1 * v.s) - 0.05
}

/* ---- small plants ---- */
const petals = [
  [0xf6c93a, 0xffffff, 0xf08a2c],
  [0xffffff, 0xf3b7c0, 0xf6c93a],
  [0xb79be8, 0xffffff, 0x7fb0e8],
  [0xf6c93a, 0xf2f0e0, 0xd9654a],
  [0x9fc3ee, 0xffffff, 0xc7a6ea],
  [0x7fe0e8, 0xa58cf0, 0xc8f5e8],
  [0xf5a63a, 0xf6d86a, 0xe8604a],
  [0xffffff, 0xf0708a, 0xf6d24a],
  [0xffffff, 0xf6d24a, 0xa9c4ee],
]
// Which plants live in which land. The last row fills the woods in between.
const flora = [
  'dandelion empodium bloom bloom bloom pebble',
  'dock sorrel bloom dandelion shroom pebble branch',
  'dock nettle periwinkle bloom fern pebble',
  'nettle dandelion dock bloom branch pebble roots',
  'sorrel fern periwinkle bloom pebble pebble',
  'fern fern shroom shroom shroom roots bloom',
  'gazania bloom pebble pebble branch gazania',
  'periwinkle bloom bloom empodium gazania shroom',
  'fern dock bloom sorrel shroom roots dandelion pebble',
].map((s) => s.split(' '))
const sizes = { dandelion: [0.36, 0.3], empodium: [0.45, 0.3], bloom: [0.9, 1.1], pebble: [0.25, 0.75], dock: [0.4, 0.35], sorrel: [0.55, 0.5], shroom: [0.45, 1.3], branch: [0.12, 0.12], nettle: [0.6, 0.55], periwinkle: [0.45, 0.3], fern: [0.55, 0.6], roots: [1.1, 1.4], gazania: [0.8, 0.6] }
// A lighter twin for the distance: neighbouring points share one corner, thin faces vanish.
function coarse(g, cells = 18) {
  const at = g.attributes.position,
    uv = g.attributes.uv,
    step = (g.boundingSphere.radius * 2) / cells,
    first = new Map(),
    twin = new Uint32Array(at.count),
    idx = []
  for (let i = 0; i < at.count; i++) {
    const key = [at.getX(i) / step, at.getY(i) / step, at.getZ(i) / step, uv.getX(i) * 6, uv.getY(i) * 6].map(Math.floor).join()
    if (!first.has(key)) first.set(key, i)
    twin[i] = first.get(key)
  }
  for (let i = 0; i < g.index.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => twin[g.index.getX(i + k)])
    if (a !== b && b !== c && a !== c) idx.push(a, b, c)
  }
  const light = new T.BufferGeometry()
  for (const k in g.attributes) light.setAttribute(k, g.attributes[k])
  light.setIndex(idx)
  light.boundingSphere = g.boundingSphere
  return light
}
const far = { bloom: 62, shroom: 60, fern: 62, pebble: 44, dock: 46, nettle: 44, roots: 60, sorrel: 44 }

function bloom(fine = true) {
  const p = [],
    c = [],
    n = [],
    idx = []
  const push = (x, y, z, r, g, b, nx = 0, ny = 1, nz = 0) => (p.push(x, y, z), c.push(r, g, b), n.push(nx, ny, nz), p.length / 3 - 1)
  const curve = (t) => [0.12 * t * t, t * 1.5, 0.05 * sin(t * 5)]
  let last = []
  const joints = fine ? 4 : 2
  for (let i = 0; i <= joints; i++) {
    const [x, y, z] = curve(i / joints),
      ring = []
    for (let j = 0; j < 3; j++) {
      const a = (j * 2 * PI) / 3
      ring.push(push(x + 0.022 * cos(a), y, z + 0.022 * sin(a), 0.1, 0.2, 0.04, cos(a), 0.3, sin(a)))
    }
    if (i) for (let j = 0; j < 3; j++) idx.push(last[j], ring[j], last[(j + 1) % 3], last[(j + 1) % 3], ring[j], ring[(j + 1) % 3])
    last = ring
  }
  for (const [h, a] of [
    [0.25, 0.6],
    [0.45, 3.2],
    [0.7, 5],
  ]) {
    const [x, y, z] = curve(h / 1.5),
      s = sin(a),
      k = cos(a)
    const A = push(x, y, z, 0.07, 0.16, 0.03),
      B = push(x + s * 0.17 + k * 0.055, y + 0.12, z + k * 0.17 - s * 0.055, 0.12, 0.26, 0.05),
      C = push(x + s * 0.17 - k * 0.055, y + 0.12, z + k * 0.17 + s * 0.055, 0.12, 0.26, 0.05),
      D = push(x + s * 0.38, y + 0.08, z + k * 0.38, 0.17, 0.34, 0.07)
    idx.push(A, B, C, C, B, D)
  }
  const [tx, ty, tz] = curve(1)
  const count = 9
  for (let i = 0; i < count; i++) {
    const a = (i / count) * PI * 2,
      s = sin(a),
      k = cos(a),
      up = i % 2 ? 0.05 : 0.0
    const at = (r, w, h) => [tx + s * r + k * w, ty + h, tz + k * r - s * w]
    // Rounded petals: narrow foot, wide belly, a soft tip that curls down.
    const base = push(...at(0.04, 0, 0), 0.5, 0.46, 0.42)
    let row = null
    if (!fine) {
      const A = push(...at(0.24, 0.085, 0.078 + up), 0.97, 0.97, 0.97, s * -0.2, 1, k * -0.2),
        B = push(...at(0.24, -0.085, 0.078 + up), 0.97, 0.97, 0.97, s * -0.2, 1, k * -0.2),
        tip = push(...at(0.352, 0, 0.055 + up), 1.1, 1.1, 1.1, s * 0.5, 1, k * 0.5)
      idx.push(base, A, B, B, A, tip)
      continue
    }
    for (const [r, w, h, l] of [
      [0.13, 0.05, 0.045, 0.78],
      [0.22, 0.078, 0.078, 0.95],
      [0.3, 0.066, 0.078, 1.05],
    ]) {
      const mid = push(...at(r, 0, h + up - 0.012), l * 0.9, l * 0.9, l * 0.9, s * -0.2, 1, k * -0.2),
        A = push(...at(r, w, h + up), l, l, l, s * -0.2 + k * 0.3, 1, k * -0.2 - s * 0.3),
        B = push(...at(r, -w, h + up), l, l, l, s * -0.2 - k * 0.3, 1, k * -0.2 + s * 0.3)
      if (row) idx.push(row[0], A, row[1], row[1], A, mid, row[1], mid, row[2], row[2], mid, B)
      else idx.push(base, A, mid, base, mid, B)
      row = [A, mid, B]
    }
    const tip = push(...at(0.352, 0, 0.055 + up), 1.1, 1.1, 1.1, s * 0.5, 1, k * 0.5)
    idx.push(row[0], tip, row[1], row[1], tip, row[2])
  }
  const top = push(tx, ty + 0.09, tz, -1, 0.8, 0.2),
    ring = []
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * PI * 2
    ring.push(push(tx + sin(a) * 0.075, ty + 0.045, tz + cos(a) * 0.075, -1, 0.5, 0.1, sin(a), 0.6, cos(a)))
  }
  for (let i = 0; i < 7; i++) idx.push(top, ring[i], ring[(i + 1) % 7])
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3))
  g.setAttribute('dye', new T.Float32BufferAttribute(c, 3))
  g.setIndex(idx)
  return g
}
function shroom(fine = true) {
  const p = [],
    idx = [],
    side = fine ? 16 : 8
  const profile = [
    [0.17, -0.3, 0],
    [0.1, 0.22, 0.1],
    [0.085, 0.72, 0.2],
    [0.1, 0.8, 0.3],
    [0.44, 0.7, 0.5],
    [0.5, 0.72, 0.6],
    [0.47, 0.84, 0.72],
    [0.33, 1.0, 0.85],
    [0.15, 1.08, 0.95],
    [0.0, 1.1, 1],
  ].filter((_, i) => fine || ![1, 3, 6, 8].includes(i))
  const kind = []
  profile.forEach(([r, y, k], i) => {
    for (let j = 0; j <= side; j++) {
      const a = (j / side) * PI * 2
      // The brim waves a little: no two sides of a cap are alike.
      const brim = r > 0.3 ? 1 + 0.05 * sin(a * 3 + 1) + 0.03 * sin(a * 5) : 1
      p.push(sin(a) * r * brim + 0.05 * y * y, y + (r > 0.4 ? 0.025 * sin(a * 2 + 2) : 0), cos(a) * r * brim)
      kind.push(k, (j / side) * 24)
      if (i && j) {
        const q = i * (side + 1) + j
        idx.push(q - side - 2, q - side - 1, q, q - side - 2, q, q - 1)
      }
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('dye', new T.Float32BufferAttribute(kind, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  // Weld the seam, so that the light turns all the way round.
  const n = g.attributes.normal,
    m = new T.Vector3(),
    o = new T.Vector3()
  profile.forEach((_, i) => {
    const a = i * (side + 1),
      b = a + side
    m.fromBufferAttribute(n, a).add(o.fromBufferAttribute(n, b)).normalize()
    n.setXYZ(a, m.x, m.y, m.z)
    n.setXYZ(b, m.x, m.y, m.z)
  })
  return g
}
const leafy = (kind, sway, through) => {
  const e = scans[kind]
  const m = lambert({ map: texture(e.tex), alphaTest: 0.4, side: T.DoubleSide }, { kind: 'leaf', key: 'flora' + sway.toFixed(1), veil: true, sway, lean: 0.35, through, extra: { color: 'diffuseColor.rgb*=1.25*(.45+.55*smoothstep(0.,2.5,vGround.y-lowest));', vertexHead: 'varying float lowest;\n', head: 'varying float lowest;\n', vertex: 'lowest=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).y;' } })
  return m
}

/* ---- things built by hand ---- */
function ruler() {
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 192
  const x = c.getContext('2d'),
    r = rng(88)
  x.fillStyle = '#c99a57'
  x.fillRect(0, 0, 2048, 192)
  for (let i = 0; i < 900; i++) {
    x.fillStyle = r() > 0.5 ? 'rgba(92,52,20,.10)' : 'rgba(255,226,160,.09)'
    x.fillRect(r() * 2048, r() * 192, 120 + r() * 700, 1 + r() * 2)
  }
  x.fillStyle = 'rgba(60,34,12,.88)'
  x.font = '600 44px Georgia,serif'
  x.textAlign = 'center'
  for (let i = 0; i <= 300; i++) {
    const u = 24 + (i / 300) * 2000,
      l = i % 10 ? (i % 5 ? 26 : 40) : 60
    x.fillRect(u - 1, 0, i % 10 ? 2 : 3, l)
    if (i % 10 === 0) x.fillText(String(i / 10), min(2020, max(26, u)), 104)
  }
  for (let i = 0; i < 160; i++) {
    x.fillStyle = 'rgba(40,24,10,' + 0.12 * r() + ')'
    x.beginPath()
    x.ellipse(r() * 2048, r() * 192, 3 + r() * 26, 2 + r() * 9, r() * 3, 0, 7)
    x.fill()
  }
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  const g = new T.BoxGeometry(5.2, 0.34, 36, 2, 1, 14),
    uv = g.attributes.uv,
    P = g.attributes.position
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, P.getZ(i) / 36 + 0.5, P.getX(i) / 5.2 + 0.5)
    // A slight sag and worn edges.
    P.setY(i, P.getY(i) - 0.1 * cos((P.getZ(i) / 36) * PI) - (Math.abs(P.getX(i)) > 2 ? 0.05 : 0))
  }
  g.computeVertexNormals()
  return new T.Mesh(g, lambert({ map: t }, { key: 'ruler', gloss: 0.35, sharp: 22 }))
}
// The spring flower: wide petals around a coiled heart.
export function launcher() {
  const p = [],
    n = [],
    dye = [],
    idx = []
  const petal = (a, long, wide, rise, curl, shade) => {
    const start = p.length / 3
    for (let i = 0; i <= 7; i++)
      for (let j = 0; j <= 4; j++) {
        const t = i / 7,
          v = j / 2 - 1,
          w = wide * sin(PI * (0.08 + t * 0.86)) ** 0.75
        const r = 0.24 + t * long,
          h = 0.42 + rise * t - curl * t * t * t + 0.09 * v * v * t
        const s = sin(a),
          k = cos(a),
          o = v * w
        p.push(s * r + k * o, h, k * r - s * o)
        n.push(-s * 0.3 - k * v * 0.25, 1, -k * 0.3 + s * v * 0.25)
        dye.push(t, v, shade)
        if (i && j) {
          const q = start + i * 5 + j
          idx.push(q - 6, q - 5, q, q - 6, q, q - 1)
        }
      }
  }
  for (let i = 0; i < 8; i++) petal((i / 8) * PI * 2, 1.55, 0.44, 0.55, 0.52, 0)
  for (let i = 0; i < 8; i++) petal(((i + 0.5) / 8) * PI * 2, 1.05, 0.36, 0.75, 0.25, 0.35)
  for (let i = 0; i < 7; i++) petal(((i + 0.2) / 7) * PI * 2, 1.9, 0.3, -0.28, 0.12, -1)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3))
  g.setAttribute('dye', new T.Float32BufferAttribute(dye, 3))
  g.setIndex(idx)
  return g
}
export const launcherMaterial = () =>
  lambert(
    { side: T.DoubleSide },
    {
      kind: 'leaf',
      key: 'launcher',
      through: 0.9,
      extra: {
        sway: true,
        vertexHead: 'attribute vec3 dye;varying vec3 vDye;\n',
        vertex: `vDye=dye;
        vec3 seat=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
        float near=max(0.,1.-length(seat.xz-air[6].xy)/2.2);
        float beat=sin(air[0].w*2.2+seat.x)*.05-near*.3;
        transformed.y+=beat*dye.x*step(-.5,dye.z);`,
        head: 'varying vec3 vDye;\n',
        color: `
        vec3 rose=mix(vec3(1.,.80,.30),vec3(.93,.16,.10),smoothstep(.0,.75,vDye.x+.12*abs(vDye.y)));
        float vein=.82+.18*sin(vDye.y*14.+vDye.x*3.);
        diffuseColor.rgb=vDye.z<-.5?vec3(.07,.17,.03)*(.6+.8*vDye.x):rose*vein*(.75+vDye.z);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.62,.12),(1.-smoothstep(.0,.13,vDye.x))*step(-.5,vDye.z));`,
        light: 'outgoingLight+=diffuseColor.rgb*step(-.5,vDye.z)*(.16+.4*air[1].w)*(1.-vDye.x*.5);\n',
      },
    },
  )
// Dew bends the garden upside down, like a small lens.
export function dewMaterial() {
  return new T.ShaderMaterial({
    uniforms: { air: airUniform, crown },
    transparent: true,
    vertexShader: `varying vec3 n,w;uniform vec4 air[11];
    void main(){vec4 q=vec4(position,1.);
    #ifdef USE_INSTANCING
    q=instanceMatrix*q;
    #endif
    q=modelMatrix*q;
    float t=air[0].w;q.xyz+=normal*.035*sin(t*2.6+position.y*5.+q.x);
    w=q.xyz;n=normal;gl_Position=projectionMatrix*viewMatrix*q;}`,
    fragmentShader: `varying vec3 n,w;
    ${lightHead}
    void main(){
      vec3 N=normalize(n),V=normalize(cameraPosition-w);
      float f=.05+.95*pow(1.-max(dot(N,V),0.),3.);
      vec3 r=refract(-V,N,.75);r.y=-r.y;
      vec3 through=r.y>0.?skyColor(r):mix(vec3(.10,.16,.04),skyColor(vec3(r.x,.05,r.z)),smoothstep(-.6,0.,r.y));
      through=mix(through,through*vec3(.7,1.05,1.1),.6);
      vec3 c=mix(through*.85,skyColor(reflect(-V,N)),f);
      vec3 H=normalize(air[0].xyz+V);
      c+=air[1].rgb*(pow(max(dot(N,H),0.),260.)*6.+pow(max(dot(-N,air[0].xyz),0.),9.)*.45);
      c+=vec3(.35,.75,.9)*(.10+.35*air[1].w)*(.4+f);
      gl_FragColor=vec4(throughAir(c,w-cameraPosition,cameraPosition),.72+.28*f);
    }`,
  })
}
const flameMaterial = (map) =>
  new T.ShaderMaterial({
    uniforms: { air: airUniform },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    vertexShader: `varying vec2 u;varying float k;
    void main(){u=uv;vec3 o=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;k=o.x;
      float s=length(modelMatrix[1].xyz);
      vec3 side=normalize(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]));
      gl_Position=projectionMatrix*viewMatrix*vec4(o+side*position.x*s+vec3(0.,position.y*s,0.),1.);}`,
    fragmentShader: `uniform vec4 air[11];varying vec2 u;varying float k;
    float h(vec2 p){p=fract(p*vec2(123.3,456.2));p+=dot(p,p+45.3);return fract(p.x*p.y);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){float t=air[0].w+k;vec2 p=u*2.-1.;p.y=u.y;
      p.x+=(n(vec2(p.x*1.5,p.y*2.6-t*2.4))-.5)*.75*p.y+(n(vec2(3.,p.y*6.-t*5.))-.5)*.25*p.y;
      float body=1.-length(vec2(p.x*(1.5+p.y*1.7),(p.y-.24)*(p.y<.24?3.6:1.32)));
      body+=(n(vec2(p.x*4.,p.y*5.-t*4.))-.5)*.42*p.y;
      float f=smoothstep(.0,.55,body);
      vec3 c=mix(vec3(1.9,.28,.02),vec3(3.6,2.1,.62),smoothstep(.1,.75,body));
      gl_FragColor=vec4(c*f,1.);}`,
  })
export const flame = (() => {
  let g, m
  return (size) => {
    g ??= new T.PlaneGeometry(1, 1.6).translate(0, 0.62, 0)
    m ??= flameMaterial()
    const f = new T.Mesh(g, m)
    f.scale.setScalar(size)
    f.renderOrder = 6
    return f
  }
})()

export function makeScenery(scene, glow, low) {
  const herds = {}
  /* ---- giant objects ---- */
  const list = props
    .filter((v) => scans[v.kind])
    .map((o) => {
      const g = scan(o.kind),
        v = o.tilt && fallen[o.kind] ? { ...o, tilt: settle(o, g) } : o,
        R = g.boundingSphere.radius * v.s
      const lie = v.kind === 'ship' ? PI / 2 : 0
      const base = v.float ? waterLevel + 2.7 * v.s : v.lift < 0 || v.kind === 'ship' || v.kind === 'pier' ? height(v.x, v.z) - 0.12 + (v.lift || 0) : seat(v, g)
      dummy.rotation.order = 'YXZ'
      const m = matrixOf(v.x, base, v.z, v.turn + lie, v.s, v.kind === 'ship' ? 0 : v.tilt || 0, v.kind === 'ship' ? v.tilt || 0 : 0)
      return { ...v, m, base, R, top: g.boundingSphere.center.y * v.s, reach: min(430, 70 + R * 13) }
    })
  const count = {}
  for (const v of list) count[v.kind] = (count[v.kind] || 0) + 1
  for (const k in count) {
    herds[k] = new Herd(scene, scan(k), skin(k), count[k])
    herds[k + '~'] = new Herd(scene, coarse(scan(k)), skin(k), count[k])
  }
  /* ---- boulders ---- */
  const stones = rocks.map((v, i) => {
    const kind = 'rock' + v.kind,
      e = scans[kind].size
    const s = (v.r * 2.3) / Math.max(e[0], e[2])
    return { ...v, kind, m: matrixOf(v.x, height(v.x, v.z) - v.r * 0.22, v.z, v.turn, s * 1.05, 0.12 * sin(i), 0.12 * cos(i * 2)) }
  })
  for (let i = 0; i < 3; i++) {
    herds['rock' + i] = new Herd(scene, scan('rock' + i), skin('rock' + i), 170)
    herds['rock' + i + '~'] = new Herd(scene, coarse(scan('rock' + i)), skin('rock' + i), 170)
  }
  /* ---- plants ---- */
  const bloomMat = lambert(
    { side: T.DoubleSide },
    {
      kind: 'leaf',
      key: 'bloom',
      veil: true,
      sway: 1.6,
      lean: 0.3,
      through: 0.8,
      extra: { vertexHead: 'attribute vec3 dye;varying vec3 vDye;\n', vertex: 'vDye=dye;\n', head: 'varying vec3 vDye;\n', color: 'float leafy=step(vDye.r,.3)*step(0.,vDye.r);diffuseColor.rgb=vDye.r<0.?vec3(1.,vDye.g*.85,vDye.b*.3):leafy>.5?vDye:vDye*diffuseColor.rgb;\n', light: 'outgoingLight+=(1.-leafy)*diffuseColor.rgb*.06;\n' },
    },
  )
  const shroomMat = lambert(
    { side: T.DoubleSide },
    {
      key: 'shroom',
      veil: true,
      gloss: 0.35,
      sharp: 24,
      extra: {
        vertexHead: 'attribute vec2 dye;varying vec2 vDye;\n',
        vertex: 'vDye=dye;\n',
        head: 'varying vec2 vDye;\n',
        color: `float cap=smoothstep(.55,.62,vDye.x),gill=smoothstep(.3,.36,vDye.x)*(1.-cap);
        vec3 lamp=diffuseColor.rgb;
        float dots=smoothstep(.62,.5,length(fract(vec2(vDye.y*.42,vDye.x*7.))-.5)*1.6)*step(.63,vDye.x);
        diffuseColor.rgb=mix(vec3(.62,.54,.42),mix(lamp*.62,vec3(.85,.8,.7),dots*.8),cap);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.7,.6,.45)*(.6+.4*sin(vDye.y*6.28)),gill);`,
        light: `float cold=smoothstep(.0,.3,lamp.b-lamp.r);
        float rimmed=1.-abs(dot(normal,normalize(vViewPosition)));
        outgoingLight+=lamp*(gill*1.7+cap*(.16+.75*rimmed*rimmed+.3*dots)+(1.-cap)*(.1+.35*smoothstep(.0,.3,vDye.x)))*cold*(.9+air[1].w*.35)*(.85+.15*sin(air[0].w*1.3+vGround.x));`,
      },
    },
  )
  herds.bloom = new Herd(scene, bloom(), bloomMat, low ? 260 : 700, { colour: true, cast: false })
  herds.shroom = new Herd(scene, shroom(), shroomMat, 200, { colour: true })
  herds['bloom~'] = new Herd(scene, bloom(false), bloomMat, low ? 260 : 700, { colour: true, cast: false })
  herds['shroom~'] = new Herd(scene, shroom(false), shroomMat, 200, { colour: true, cast: false })
  for (const [k, sway, through] of [
    ['dandelion', 8, 0.7],
    ['empodium', 7, 0.7],
    ['dock', 5, 0.6],
    ['sorrel', 3.6, 0.6],
    ['nettle', 5, 0.6],
    ['periwinkle', 8, 0.6],
    ['fern', 6, 0.7],
    ['gazania', 3, 0.6],
  ])
    herds[k] = new Herd(scene, scan(k), leafy(k, sway, through), low ? 14 : 34, { cast: !low })
  for (const k of ['pebble', 'branch', 'roots']) herds[k] = new Herd(scene, scan(k), skin(k), 60, { cast: k !== 'pebble' })

  const cell = 12,
    cells = new Map(),
    w8 = new Float64Array(8),
    around = []
  function sow(u, v) {
    const out = []
    for (let i = 0; i < 9; i++) {
      const x = (u + hash(u, v, 200 + i)) * cell,
        z = (v + hash(u, v, 230 + i)) * cell,
        d = hypot(x, z)
      if (d > 548) continue
      const inner = d < 96
      const yardward = hypot(x - home.x, z - home.z)
      if (inner && (yardward < 5.5 || hash(u, v, 250 + i) > (yardward < 32 ? 0.24 : 0.45))) continue
      const y = height(x, z)
      if (y < waterLevel + 0.35 || (inner && hypot((x - 26) * 0.85, z - 17) < 9.4)) continue
      let land = 8
      if (d > 104) {
        landWeights(x, z, w8)
        const k = hash(u, v, 260 + i)
        let sum = 0
        for (let j = 0; j < 8; j++) {
          sum += w8[j]
          if (k < sum) {
            land = j
            break
          }
        }
      }
      const row = flora[land]
      let kind = row[whole(hash(u, v, 270 + i) * row.length)]
      // Only small things grow where the camp will spread.
      if (yardward < 32 && !['bloom', 'shroom', 'pebble'].includes(kind)) kind = i % 2 ? 'bloom' : 'shroom'
      if (trail(x, z) < (kind === 'pebble' ? 1.5 : 2.6) || (inner && (Math.abs(x) < 2.6 || Math.abs(z) < 2.6 || Math.abs(d - 76) < 2.6))) continue
      if (obstacles.near(x, z, kind === 'pebble' ? 0.3 : 1.2, around).length) continue
      if (lands.some((l) => hypot(l.heart.x - x, l.heart.z - z) < 16 || hypot(l.camp.x - x, l.camp.z - z) < 4 || l.roots.some((r) => hypot(r.x - x, r.z - z) < 5)) || hypot(x - 120, z + 462) < 24) continue
      const slope = Math.abs(height(x + 1, z) - y) + Math.abs(height(x, z + 1) - y)
      if (slope > 1.1) continue
      const [a, b] = sizes[kind],
        // Flowers and mushrooms grow in families.
        n = kind === 'bloom' ? 6 : kind === 'shroom' ? 4 : 1
      for (let j = 0; j < n; j++) {
        const q = hash(i * 31 + j, u * 7 + v, 290),
          t = hash(i * 17 + j, v * 5 - u, 291),
          X = x + (j ? (q - 0.5) * 4.6 : 0),
          Z = z + (j ? (t - 0.5) * 4.6 : 0)
        const s = a + b * hash(j + i * 13, u + v * 3, 292)
        let colour = null
        if (kind === 'bloom') tint.set(petals[land][whole(hash(u, v, 300 + i) * 3)])
        if (kind === 'shroom') tint.set(land === 5 ? [0x4fe0f0, 0x6f8cff, 0x7dffd0][whole(q * 3)] : [0xd8452a, 0xc98a4a, 0xe8c27a][whole(hash(u, v, 300 + i) * 3)])
        if (n > 1) {
          tint.offsetHSL((q - 0.5) * 0.03, 0, (t - 0.5) * 0.08)
          colour = [tint.r, tint.g, tint.b]
        }
        out.push({ kind, camp: yardward < 36, x: X, y: height(X, Z), z: Z, s, colour, m: matrixOf(X, height(X, Z) - 0.05, Z, q * 6.28, s, (q - 0.5) * 0.3, (t - 0.5) * 0.3) })
      }
    }
    return out
  }
  /* ---- launching flowers and dew ---- */
  herds.launcher = new Herd(scene, launcher(), launcherMaterial(), 40)
  const flowers = blossoms.map((v) => ({ ...v, y: height(v.x, v.z), m: matrixOf(v.x, height(v.x, v.z) - 0.1, v.z, v.x, 1.12) }))
  const drop = new T.SphereGeometry(0.4, 22, 16)
  {
    const P = drop.attributes.position
    for (let i = 0; i < P.count; i++) {
      const y = P.getY(i)
      if (y > 0) {
        const k = 1 - (y / 0.4) ** 2 * 0.42
        P.setXYZ(i, P.getX(i) * k, y * 1.45, P.getZ(i) * k)
      }
    }
    drop.computeVertexNormals()
  }
  herds.dew = new Herd(scene, drop, dewMaterial(), 24, { cast: false })
  herds.dew.mesh.renderOrder = 4
  const halos = Array.from({ length: 6 }, () => glow(scene, 0, -99, 0, 2.6, 0xaee8ff))
  /* ---- bridges ---- */
  const spans = bridges.map((b) => {
    const m = ruler()
    m.position.set(b.x, b.y - 0.1, b.z)
    m.rotation.y = b.angle
    m.castShadow = m.receiveShadow = true
    scene.add(m)
    return m
  })
  /* ---- lanterns of the camps ---- */
  const glass = skin('lamp')
  const fires = camps.map((c) => {
    const g = new T.Group(),
      y = height(c.x, c.z)
    g.position.set(c.x, y, c.z)
    g.rotation.y = c.x
    const lamp = new T.Mesh(scan('lamp'), glass)
    lamp.scale.setScalar(0.42)
    lamp.castShadow = lamp.receiveShadow = true
    g.add(lamp)
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * PI * 2 + 0.2,
        s = new T.Mesh(scan('pebble'), skin('pebble'))
      s.position.set(sin(a) * 2.2, height(c.x + sin(a + g.rotation.y) * 2.2, c.z + cos(a + g.rotation.y) * 2.2) - y, cos(a) * 2.2)
      s.rotation.y = i * 2.3
      s.scale.setScalar(0.44 + 0.13 * sin(i * 5))
      s.castShadow = s.receiveShadow = true
      g.add(s)
    }
    const f = flame(1.15)
    f.position.y = 1.5
    g.add(f)
    const halo = glow(g, 0, 2.2, 0, 6, 0xffb04a)
    scene.add(g)
    return { c, g, f, halo, lit: 0 }
  })
  const light = new T.PointLight(0xffa040, 0, 26, 1.6)
  scene.add(light)

  let budget = 0
  return {
    herds,
    fires,
    settle(p) {
      budget = 1e9
    },
    update(g, p, frustum, eye, clock, dt, low2 = 1) {
      for (const k in herds) herds[k].begin()
      const seen = (x, y, z, r) => {
        sphere.center.set(x, y, z)
        sphere.radius = r
        return frustum.intersectsSphere(sphere)
      }
      for (const v of list) {
        const d = hypot(v.x - eye.x, v.z - eye.z)
        if (d - v.R > v.reach) continue
        if (d < v.R + 40 || seen(v.x, v.base + v.top, v.z, v.R * 1.15)) {
          if (v.float) {
            const t = clock + v.x
            v.m = matrixOf(v.x + 0.5 * sin(t * 0.31), v.base + 0.14 * sin(t * 1.1), v.z + 0.5 * cos(t * 0.27), v.turn + 0.2 * sin(t * 0.17), v.s, 0.05 * sin(t * 0.9), 0.06 * sin(t * 0.73))
          }
          herds[d > 12 + v.R * 7 ? v.kind + '~' : v.kind].put(v.m)
        }
      }
      const stone = low ? 150 : 230
      for (const v of stones) {
        const d = hypot(v.x - eye.x, v.z - eye.z)
        if (d < 26 || (d < stone * (0.5 + v.r * 0.25) && seen(v.x, height(v.x, v.z) + v.r * 0.4, v.z, v.r * 1.6))) herds[d > 12 + v.r * 7 ? v.kind + '~' : v.kind].put(v.m)
      }
      const range = (low ? 46 : 64) * low2,
        u0 = whole((p.x - range) / cell),
        u1 = whole((p.x + range) / cell),
        v0 = whole((p.z - range) / cell),
        v1 = whole((p.z + range) / cell)
      let sown = 0
      const allow = budget || 3
      budget = 0
      for (let u = u0; u <= u1; u++)
        for (let v = v0; v <= v1; v++) {
          const cx = (u + 0.5) * cell,
            cz = (v + 0.5) * cell,
            d = hypot(cx - p.x, cz - p.z)
          if (d > range + 8) continue
          const key = u * 4096 + v
          let c = cells.get(key)
          if (!c) {
            if (sown++ >= allow) continue
            cells.set(key, (c = sow(u, v)))
          }
          if (!c.length || !seen(cx, c[0].y + 2, cz, 12)) continue
          for (const o of c) {
            if (o.camp && o.key !== yard.key) {
              o.key = yard.key
              o.hid = paved(o.x, o.z, 0.5)
            }
            if (o.hid) continue
            const D = hypot(o.x - p.x, o.z - p.z),
              lim = min(range, (far[o.kind] || 38) * (0.7 + o.s * 0.3) * low2)
            if (D < lim) (D > 10 + o.s * 7 ? herds[o.kind + '~'] || herds[o.kind] : herds[o.kind]).put(o.m, o.colour, clamp((lim - D) / 7, 0, 1))
          }
        }
      if (cells.size > 900) for (const k of [...cells.keys()].slice(0, 300)) cells.delete(k)
      for (const v of flowers) if (hypot(v.x - eye.x, v.z - eye.z) < 90 && seen(v.x, v.y + 1, v.z, 3)) herds.launcher.put(v.m)
      let h = 0
      for (const v of dew) {
        if (g.saga.dew.includes(v.id)) continue
        const d = hypot(v.x - p.x, v.z - p.z)
        if (d > 80) continue
        v.ground ??= floor(v.x, v.z)
        const y = v.ground + v.y + 0.16 * sin(clock * 1.9 + v.id)
        if (!seen(v.x, y, v.z, 1)) continue
        herds.dew.put(matrixOf(v.x, y, v.z, clock * 0.4, 1))
        if (h < halos.length) {
          halos[h].position.set(v.x, y, v.z)
          halos[h++].scale.setScalar(2.1 + 0.4 * sin(clock * 2.3 + v.id))
        }
      }
      for (let i = 0; i < halos.length; i++) halos[i].visible = i < h
      for (const k in herds) herds[k].end()
      spans.forEach((m) => (m.visible = hypot(m.position.x - p.x, m.position.z - p.z) < 260))
      let best = null,
        bd = 60
      for (const f of fires) {
        const d = hypot(f.c.x - p.x, f.c.z - p.z)
        f.g.visible = d < 170
        f.lit += ((g.saga.camps[f.c.id] ? 1 : 0) - f.lit) * (1 - Math.exp(-dt * 3))
        f.f.visible = f.lit > 0.03
        f.f.scale.setScalar(1.15 * f.lit * (1 + 0.05 * sin(clock * 13)))
        f.halo.visible = f.lit > 0.03
        f.halo.scale.setScalar(f.lit * (4.6 + air[7] * 3.4 + 0.3 * sin(clock * 9)))
        if (d < bd && f.lit > 0.05) ((bd = d), (best = f))
      }
      light.intensity = 0
      const porch = hypot(p.x + 3, p.z - 4.25)
      if (porch < bd) {
        light.position.set(-3, 2.65, 4.6)
        light.intensity = 5 + 40 * air[7]
      } else if (best) {
        light.position.set(best.c.x, best.g.position.y + 2.6, best.c.z)
        light.intensity = best.lit * (18 + 70 * air[7]) * (1 + 0.07 * sin(clock * 11) + 0.05 * sin(clock * 23))
      }
    },
  }
}
export { landAt }
