import * as T from 'three'
import { outdoors } from './surfaces.js'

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
const mat = outdoors('prop')
// Rounder up close, coarser far away: the same drawing with fewer sides.
let detail = 1
export function coarse(k, draw) {
  detail = k
  try {
    return draw()
  } finally {
    detail = 1
  }
}
const sides = (n, least) => (detail === 1 ? n : Math.max(Math.min(n, least), Math.round(n * detail)))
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
    n = sides(n, 5)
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
    n = sides(n, 4)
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
    n = sides(n, 7)
    const rot = q.setFromEuler(
      new T.Euler(axis === 'y' ? Math.PI / 2 : 0, axis === 'x' ? Math.PI / 2 : 0, 0),
    )
    this.add(
      shape('t' + n + '-' + t / r, () => new T.TorusGeometry(1, t / r, n < 10 ? 3 : 5, n)),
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
export function critter(spider) {
  const b = new Model(),
    joints = []
  if (spider) {
    b.ball(0, 0.62, -0.41, 0.63, 0.61, 0.7, 0x392740, 0, 12)
    b.ball(0, 0.51, 0.28, 0.5, 0.45, 0.42, 0x201c2b)
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const z = -0.81 + i * 0.45,
          x = s * (0.87 + 0.22 * Math.sin(i))
        const leg = new Model()
        const knee = [x, 0.39, z * 0.52]
        leg.rod([0, 0, 0], knee, 0.085, 0.062, 0x332139)
        leg.rod(knee, [x * 1.3, -0.4, z * 0.91], 0.062, 0.019, 0x1d1b27)
        leg.ball(...knee, 0.077, 0.077, 0.077, 0x552f48)
        joints.push([leg.mesh(), 0, 0.4, z * 0.48])
      }
  } else {
    b.ball(0, 0.365, -0.16, 0.52, 0.39, 0.91, 0x81519a)
    b.ball(0, 0.49, 0.26, 0.54, 0.56, 0.47, 0x532c5b)
    for (const s of [-1, 1]) {
      const feeler = new Model()
      const tip = [0.35 * s, 0.51, 0.16]
      feeler.rod([0, 0, 0], tip, 0.07, 0.04, 0xc189be)
      feeler.ball(...tip, 0.075, 0.079, 0.075, 0xe29fd2)
      joints.push([feeler.mesh(), 0, 0.65, 0.38])
    }
  }
  for (const s of [-1, 1]) {
    b.ball(s * 0.195, 0.61, 0.675, 0.083, 0.115, 0.077, 0xff6640)
    b.ball(s * 0.21, 0.65, 0.736, 0.035, 0.045, 0.02, 0xffce73)
  }
  b.rod([0, 0.7, -0.24], [0.24, 1.53, -0.46], 0.17, 0, 0xd66df8)
  const model = b.mesh()
  for (const joint of joints) attach(model, ...joint)
  return model
}
export function poseCritter(model, spider, t, attack) {
  model.position.z = attack * 0.56
  if (spider) {
    model.rotation.x = -attack * 0.14
    model.children.forEach((limb, i) => {
      const side = i < 4 ? -1 : 1,
        phase = t * 12 + i * Math.PI
      limb.rotation.y = 0.25 * Math.sin(phase)
      limb.rotation.z = side * 0.17 * Math.max(0, side * Math.cos(phase))
    })
  } else {
    const ripple = 0.12 * Math.sin(t * 5)
    model.scale.set(1 - ripple * 0.46, 1 - ripple, 1 + ripple + attack * 0.24)
    model.children.forEach((feeler, i) => {
      feeler.rotation.x = 0.26 * Math.sin(t * 4.4 + i) - attack * 0.61
      feeler.rotation.z = 0.25 * Math.cos(t * 3 + i * 2.7)
    })
  }
}
export function button() {
  const b = new Model()
  b.post(0, 0, 0, 0.76, 0.76, 0.22, 0xbb3726, 26)
  b.ring(0, 0.208, 0, 0.696, 0.067, 0xf65936, 'y')
  for (const x of [-0.175, 0.175])
    for (const z of [-0.175, 0.175]) b.post(x, 0.221, z, 0.082, 0.082, 0.008, 0x521a1b)
  return b.mesh()
}
export function resource(type, far = false) {
  const m = new Model()
  if (type === 'humus') {
    m.ball(0, 0.12, 0, 0.64, 0.24, 0.49, 0x522816)
    for (let i = 0; i < 16; i++) {
      const a = i * 2.39,
        r = 0.13 + 0.026 * i
      m.ball(
        Math.sin(a) * r,
        0.4 - r * 0.49,
        Math.cos(a) * r * 0.8,
        0.16,
        0.12,
        0.15,
        i % 3 ? 0x783c23 : 0x9d5532,
      )
    }
    m.post(0, 0.3, 0, 0.035, 0.025, 0.44, 0x88af32)
    for (const side of [-1, 1])
      m.ball(
        0.18 * side,
        0.72 + side * 0.06,
        0,
        0.27,
        0.087,
        0.15,
        side > 0 ? 0xabcd3c : 0x76a631,
        0.5 * side,
      )
  } else if (type === 'wood') {
    for (let i = -1; i <= 1; i++) {
      const y = i ? 0.131 : 0.321,
        z = i * 0.139,
        x = 0.63 + 0.07 * i
      m.rod([-x, y, z], [x, y, z + 0.035], 0.132, 0.12, i ? 0x753820 : 0xa35626, 12)
      for (const side of [-1, 1]) {
        const end = z + (side > 0 ? 0.035 : 0)
        m.rod([side * x, y, end], [side * (x + 0.009), y, end], 0.099, 0.097, 0xe7aa6e)
        if (!far) m.ring(side * (x + 0.011), y, end, 0.06, 0.007, 0x98502a, 'x', 9)
      }
      for (let j = 0; j < (far ? 0 : 7); j++) {
        const a = (j * TAU) / 7
        m.rod(
          [-x + 0.06, y + 0.127 * Math.sin(a), z + 0.127 * Math.cos(a)],
          [x - 0.025, y + 0.116 * Math.sin(a), z + 0.035 + 0.116 * Math.cos(a)],
          0.011,
          0.013,
          j % 2 ? 0x612b1a : 0xbc7741,
          4,
        )
      }
    }
    for (const x of [-0.25, 0.25])
      for (const offset of [-0.022, 0.021])
        m.ring(x + offset, 0.19, 0.015, 0.266, 0.024, offset > 0 ? 0xc1945f : 0xe9bd82, 'x', 15)
    m.rod([-0.06, 0.34, 0], [0.023, 0.566, -0.07], 0.063, 0.031, 0x873a1d, 6)
  } else if (type === 'fiber') {
    for (let i = 0; i < 11; i++) {
      const a = i * 2.39,
        h = 0.94 - 0.034 * i
      const x = Math.sin(a),
        z = Math.cos(a),
        r = 0.067 + i * 0.046
      let l = [-0.028, 0, 0],
        b = [0.028, 0, 0]
      const c = i % 2 ? 0x29612d : 0x427e31
      for (let j = 1; j <= 6; j++) {
        const t = j / 6,
          u = t * t * r,
          w = 0.104 * Math.sin(Math.PI * t)
        const y = h * t + 0.21 * Math.sin(t * t * Math.PI)
        const L = [x * u - z * w, y, z * u + x * w],
          R = [x * u + z * w, y, z * u - x * w]
        m.tri(l, b, R, c, j > 3 ? 0xb7e948 : 0x94cb4b)
        m.tri(l, R, L, c, 0x8dc741)
        l = L
        b = R
      }
    }
    for (let i = 0; i < 2; i++) m.ring(0, 0.229 + 0.045 * i, 0, 0.118, 0.026, 0xffba57, 'y', 12)
  } else {
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.321,
        z = i === 1 ? -0.169 : 0.112,
        y = i === 1 ? 0.342 : 0.26
      m.ball(x, y, z, 0.191, 0.265, 0.19, 0xc67327, (i - 1) * 0.19, far ? 8 : 16)
      m.ball(x, y + 0.158, z, 0.205, 0.117, 0.208, 0x653419, 0, far ? 7 : 12)
      if (!far)
        for (let j = 0; j < 2; j++)
          m.ring(x, y + 0.113 + 0.036 * j, z, 0.194, 0.013, j ? 0x71391c : 0x9f542a, 'y', 12)
      for (let j = 0; j < (far ? 0 : 16); j++) {
        const a = j * 2.39
        m.rod(
          [x + Math.cos(a) * 0.194, y + 0.17, z + Math.sin(a) * 0.194],
          [x + 0.12 * Math.cos(a + 0.13), y + 0.243, z + 0.12 * Math.sin(a + 0.13)],
          0.024,
          0.018,
          j % 2 ? 0x88502b : 0x66371c,
          4,
        )
      }
      m.rod([x, y + 0.19, z], [x - 0.057, y + 0.362, z - 0.036], 0.037, 0.028, 0x50321c, 7)
    }
  }
  return m.mesh()
}
