import * as T from 'three'

// Static scenery shares vertex colours and one geometry per patch of the garden.
const shapes = new Map()
function shape(key, create) {
  if (!shapes.has(key)) shapes.set(key, create())
  return shapes.get(key)
}
export const TAU = Math.PI * 2
export const vec = (...a) => new T.Vector3(...a)
const transform = new T.Matrix4(),
  normal = new T.Matrix3(),
  point = new T.Vector3()
const q = new T.Quaternion(),
  up = vec(0, 1, 0)
const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
export class Model {
  constructor() {
    this.xyz = []
    this.norm = []
    this.rgb = []
    this.idx = []
  }
  add(geo, color, position, scale, rot) {
    const c = new T.Color(color)
    transform.compose(position, rot || new T.Quaternion(), scale)
    normal.getNormalMatrix(transform)
    const { position: p, normal: n } = geo.attributes,
      offset = this.xyz.length / 3
    for (let i = 0; i < p.count; i++) {
      point.fromBufferAttribute(p, i).applyMatrix4(transform)
      this.xyz.push(point.x, point.y, point.z)
      point.fromBufferAttribute(n, i).applyMatrix3(normal).normalize()
      this.norm.push(point.x, point.y, point.z)
      const light = 1 + 0.14 * p.getY(i)
      this.rgb.push(c.r * light, c.g * light, c.b * light)
    }
    if (geo.index) for (const j of geo.index.array) this.idx.push(offset + j)
    else for (let j = 0; j < p.count; j++) this.idx.push(offset + j)
  }
  ball(x, y, z, a, b, c, color, turn = 0, n = 8) {
    this.add(
      shape('s' + n, () => new T.SphereGeometry(1, n, Math.max(4, (n / 1.5) | 0))),
      color,
      vec(x, y, z),
      vec(a, b, c),
      q.setFromAxisAngle(vec(0, 0, 1), turn),
    )
  }
  box(x, y, z, a, b, c, color, angle = 0) {
    this.add(
      shape('box', () => new T.BoxGeometry()),
      color,
      vec(x, y, z),
      vec(a, b, c),
      q.setFromAxisAngle(up, angle),
    )
  }
  rod(start, end, r, R, color, n = 8) {
    const a = vec(...start),
      b = vec(...end),
      delta = b.clone().sub(a),
      len = delta.length()
    const ratio = Math.round((100 * R) / r) / 100
    const geo = shape('r' + n + '-' + ratio, () => new T.CylinderGeometry(ratio, 1, 1, n))
    this.add(geo, color, a.lerp(b, 0.5), vec(r, len, r), q.setFromUnitVectors(up, delta.normalize()))
  }
  post(x, y, z, r, R, h, color, n = 10) {
    this.rod([x, y, z], [x, y + h, z], r, R, color, n)
  }
  ring(x, y, z, r, t, color, axis = 'z', n = 20) {
    const rot = q.setFromEuler(
      new T.Euler(axis === 'y' ? Math.PI / 2 : 0, axis === 'x' ? Math.PI / 2 : 0, 0),
    )
    this.add(
      shape('t' + n + '-' + t / r, () => new T.TorusGeometry(1, t / r, 5, n)),
      color,
      vec(x, y, z),
      vec(r, r, r),
      rot,
    )
  }
  tri(a, b, c, color, tip = color) {
    const offset = this.xyz.length / 3
    const v = vec(...b)
      .sub(vec(...a))
      .cross(vec(...c).sub(vec(...a)))
      .normalize()
    const tint = new T.Color(color),
      high = new T.Color(tip)
    this.xyz.push(...a, ...b, ...c)
    for (let i = 0; i < 3; i++) this.norm.push(v.x, v.y, v.z)
    this.rgb.push(...tint, ...tint, ...high)
    this.idx.push(offset, offset + 1, offset + 2)
  }
  mesh(cast = true) {
    const geo = new T.BufferGeometry()
    for (const [name, data] of [
      ['position', this.xyz],
      ['normal', this.norm],
      ['color', this.rgb],
    ])
      geo.setAttribute(name, new T.Float32BufferAttribute(data, 3))
    geo.setIndex(this.idx)
    const m = new T.Mesh(geo, mat)
    m.receiveShadow = true
    m.castShadow = cast
    return m
  }
}
export function attach(group, mesh, x = 0, y = 0, z = 0) {
  group.add(mesh)
  mesh.position.set(x, y, z)
  return mesh
}
export function fox(gray) {
  const root = new T.Group(),
    body = attach(root, new T.Group()),
    b = new Model(),
    h = new Model(),
    tail = new Model()
  const fur = gray ? 0x9ca5b0 : 0xe67225,
    dark = gray ? 0x41404a : 0x713421,
    cream = 0xffe6b6
  const scarf = gray ? 0xf9aa2f : 0x227963
  b.ball(0, 0.66, 0, 0.32, 0.4, 0.27, fur, 0, 14)
  b.ball(0, 0.71, 0.12, 0.25, 0.32, 0.19, cream)
  b.post(0, 0.52, -0.04, 0.4, 0.25, 0.39, scarf, 12)
  b.ball(0, 0.91, 0, 0.41, 0.13, 0.36, scarf)
  b.rod([-0.27, 0.93, -0.21], [0.3, 0.52, -0.3], 0.052, 0.052, 0x542a1b)
  b.rod([-0.28, 0.93, 0.21], [0.31, 0.53, 0.26], 0.047, 0.047, 0x713720)
  b.box(0.27, 0.53, -0.25, 0.35, 0.29, 0.2, 0x743c21, 0.14)
  b.box(0.27, 0.6, -0.27, 0.36, 0.15, 0.23, 0xa65828, 0.14)
  b.ball(0.26, 0.55, -0.39, 0.047, 0.05, 0.025, 0xffcb50)
  attach(body, b.mesh())
  h.ball(0, 0, 0, 0.47, 0.44, 0.402, fur, 0, 18)
  for (const i of [-1, 1]) {
    h.ball(i * 0.335, 0.35, -0.025, 0.195, 0.417, 0.112, dark, -i * 0.45, 12)
    h.ball(i * 0.335, 0.345, 0.013, 0.18, 0.373, 0.122, fur, -i * 0.45, 12)
    h.ball(i * 0.344, 0.37, 0.075, 0.138, 0.3, 0.085, 0xffb686, -i * 0.45, 10)
    h.ball(i * 0.34, 0.34, 0.1, 0.115, 0.22, 0.07, cream, -i * 0.45, 8)
    h.ball(i * 0.3, -0.13, 0.14, 0.196, 0.137, 0.2, cream, i * 0.4)
    h.ball(i * 0.18, 0.015, 0.349, 0.08, 0.105, 0.055, 0x281a1c, i * 0.13, 12)
    h.ball(i * 0.166, 0.052, 0.396, 0.023, 0.024, 0.016, 0xffffff)
    h.ball(i * 0.19, 0.15, 0.35, 0.081, 0.023, 0.025, dark, -i * 0.2)
    h.ball(i * 0.395, -0.075, -0.15, 0.095, 0.16, 0.12, fur, -i * 0.9)
  }
  h.ball(0, -0.116, 0.342, 0.245, 0.14, 0.19, cream, 0, 12)
  h.ball(0, -0.054, 0.515, 0.084, 0.063, 0.06, 0x2a1818)
  h.ball(0, -0.177, 0.49, 0.065, 0.016, 0.018, dark)
  if (gray) {
    h.ball(0, 0.32, 0, 0.43, 0.2, 0.4, 0x79502c)
    h.ring(0, 0.29, 0, 0.422, 0.045, 0x9c6a37, 'y')
    h.rod([0, 0.45, 0], [0.067, 0.645, 0], 0.06, 0.039, 0x754421)
  }
  const head = attach(body, h.mesh(), 0, 1.27, 0)
  tail.rod([0, 0, 0], [0, 0.12, -0.55], 0.088, 0.202, fur)
  tail.ball(0, 0.17, -0.55, 0.239, 0.23, 0.33, fur)
  tail.rod([0, 0.195, -0.61], [0, 0.42, -0.97], 0.217, 0.028, cream, 12)
  const brush = attach(body, tail.mesh(), 0, 0.47, -0.15)
  const legs = [],
    arms = []
  for (const i of [-1, 1]) {
    const limb = new Model()
    limb.ball(0, -0.14, 0, 0.119, 0.237, 0.125, dark)
    limb.ball(0, -0.335, 0.053, 0.125, 0.11, 0.182, 0x472920)
    legs.push(attach(body, limb.mesh(), i * 0.15, 0.45))
    const arm = new Model()
    arm.ball(0, -0.168, 0, 0.105, 0.236, 0.123, fur, i * 0.225)
    arm.ball(i * 0.05, -0.321, 0.025, 0.102, 0.136, 0.11, dark)
    if (i === 1) {
      arm.rod([0.04, -0.35, -0.14], [0.04, -0.25, 0.68], 0.053, 0.019, 0xf5c576)
      arm.rod([0.04, -0.36, 0.1], [0.04, -0.331, 0.19], 0.111, 0.111, 0x874c26)
    }
    arms.push(attach(body, arm.mesh(), 0.335 * i, 0.84, 0))
  }
  root.userData.animate = (p, clock, held) => {
    const walk = p.speed > 0.2 ? Math.sin(p.steps) : 0
    body.position.y = p.y + Math.abs(walk) * 0.086 + Math.sin(clock * 3) * 0.008
    body.rotation.x = p.dash > 0.63 ? 0.65 : held ? 0.23 : Math.abs(walk) * 0.08
    body.rotation.y = p.hit > 0 ? Math.cos(p.hit * 12) * 0.75 : 0
    head.rotation.y = 0.07 * Math.sin(clock * 2)
    head.rotation.z = walk * 0.053
    brush.rotation.y = 0.35 * Math.sin(clock * 4) + 0.2 * walk
    brush.rotation.x = 0.1 * Math.cos(clock * 5) + 0.28
    legs[0].rotation.x = walk * 0.75
    legs[1].rotation.x = -walk * 0.75
    arms[0].rotation.x = held ? -1 : -walk * 0.54
    arms[1].rotation.x = held ? -1 : p.hit > 0 ? -p.hit * 5 : walk * 0.54
    for (const [i, arm] of arms.entries()) {
      arm.rotation.z = p.glide ? (i ? 1 : -1) * 3.02 : 0
      if (p.glide) {
        arm.rotation.x = 0
        legs[i].rotation.x = 0.64 + 0.17 * Math.sin(clock * 3 + i * 2)
      }
    }
  }
  return root
}
export function critter(spider) {
  const b = new Model()
  if (spider) {
    b.ball(0, 0.62, -0.41, 0.63, 0.61, 0.7, 0x392740, 0, 12)
    b.ball(0, 0.51, 0.28, 0.5, 0.45, 0.42, 0x201c2b)
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const z = -0.81 + i * 0.45,
          x = s * (0.87 + 0.22 * Math.sin(i))
        b.rod([0, 0.4, z * 0.48], [x, 0.79, z], 0.085, 0.062, 0x332139)
        b.rod([x, 0.79, z], [x * 1.3, 0, z * 1.39], 0.062, 0.019, 0x1d1b27)
      }
  } else {
    b.ball(0, 0.365, -0.16, 0.52, 0.39, 0.91, 0x81519a)
    b.ball(0, 0.49, 0.26, 0.54, 0.56, 0.47, 0x532c5b)
    for (const s of [-1, 1]) b.rod([0, 0.65, 0.38], [0.35 * s, 1.16, 0.54], 0.07, 0.04, 0xc189be)
  }
  for (const s of [-1, 1]) {
    b.ball(s * 0.195, 0.61, 0.675, 0.083, 0.115, 0.077, 0xff6640)
    b.ball(s * 0.21, 0.65, 0.736, 0.035, 0.045, 0.02, 0xffce73)
  }
  b.rod([0, 0.7, -0.24], [0.24, 1.53, -0.46], 0.17, 0, 0xd66df8)
  return b.mesh()
}
export function button() {
  const b = new Model()
  b.post(0, 0, 0, 0.76, 0.76, 0.22, 0xbb3726, 26)
  b.ring(0, 0.208, 0, 0.696, 0.067, 0xf65936, 'y')
  for (const x of [-0.175, 0.175])
    for (const z of [-0.175, 0.175]) b.post(x, 0.221, z, 0.082, 0.082, 0.008, 0x521a1b)
  return b.mesh()
}
export function resource(type) {
  const m = new Model()
  if (type === 'wood') {
    for (let i = -1; i <= 1; i++) {
      const y = i ? 0.129 : 0.312,
        a = [-0.61, y, i * 0.179],
        b = [0.62, y, i * 0.179 + 0.04]
      m.rod(a, b, 0.129, 0.124, i ? 0x935027 : 0xbd713b)
      m.rod(b, [0.635, y, i * 0.179 + 0.04], 0.103, 0.103, 0xffd69a)
    }
    for (const x of [-0.28, 0.25]) m.ring(x, 0.203, 0, 0.274, 0.035, 0xfcd082, 'x', 9)
  } else if (type === 'fiber') {
    for (let i = -3; i < 4; i++)
      m.rod(
        [0, 0.01, 0],
        [i * 0.145, 0.84 - 0.07 * Math.abs(i), 0.105 * Math.sin(i)],
        0.045,
        0.085,
        i % 2 ? 0xa9d745 : 0x619537,
        5,
      )
    m.ring(0, 0.23, 0, 0.157, 0.041, 0xffb351, 'y')
  } else {
    for (let i = 0; i < 3; i++) {
      const x = 0.27 * (i - 1),
        y = i === 1 ? 0.44 : 0.235
      m.ball(x, y, 0, 0.213, 0.258, 0.207, 0xeb9c37)
      m.ball(x, y + 0.135, 0, 0.234, 0.129, 0.232, 0x784220)
      m.post(x, y + 0.2, 0, 0.035, 0.025, 0.149, 0x623620)
    }
  }
  return m.mesh()
}
