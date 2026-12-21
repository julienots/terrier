import * as T from 'three'
import { Model, TAU, attach } from './models.js'
import { outposts, dist, floor } from './world.js'

const { sin, cos } = Math
const bark = 0x613524,
  ash = 0xbb7141,
  brass = 0xf8b746,
  jade = 0x2d846d,
  cream = 0xffe6a8
function mill(root) {
  const m = new Model(),
    vanes = new Model()
  m.post(0, -1.7, 0, 2.7, 1.56, 8.7, 0xb46238, 24)
  for (let i = 0; i < 20; i++) {
    const a = (TAU * i) / 20
    m.rod([2.68 * sin(a), -1.6, 2.68 * cos(a)], [1.56 * sin(a), 7, 1.56 * cos(a)], 0.087, 0.07, bark)
    if (i % 4 === 0) {
      const x = sin(a) * 2.02,
        z = cos(a) * 2.02
      m.box(x, 3.8, z, 0.75, 1.15, 0.15, cream, a)
      m.box(x, 3.8, z, 0.09, 1.15, 0.21, bark, a)
      m.box(x, 3.8, z, 0.77, 0.1, 0.21, bark, a)
    }
  }
  for (const [h, r] of [
    [0.35, 2.43],
    [2.5, 2.15],
    [5.3, 1.82],
    [6.79, 1.62],
  ])
    m.ring(0, h, 0, r, 0.13, brass, 'y', 32)
  m.box(0, 1.16, 2.27, 1.46, 2.28, 0.35, bark)
  for (let i = -2; i <= 2; i++) m.box(i * 0.25, 1.12, 2.49, 0.22, 2.08, 0.11, jade)
  for (const h of [0.4, 1.85]) m.box(0, h, 2.56, 1.32, 0.09, 0.073, brass)
  m.ball(0.42, 1.09, 2.64, 0.11, 0.11, 0.1, brass)
  m.post(0, 6.85, 0, 2.44, 0.24, 2.5, jade, 18)
  m.ring(0, 6.86, 0, 2.45, 0.14, 0x88af50, 'y')
  m.post(0, 9.12, 0, 0.09, 0.07, 1.24, ash)
  m.ball(0, 10.36, 0, 0.21, 0.21, 0.21, brass)
  m.rod([0, 5.75, 1.2], [0, 5.75, 2.79], 0.26, 0.23, bark)
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6
    const at = (d, w = 0, z = 0) => [sin(a) * d + cos(a) * w, cos(a) * d - sin(a) * w, z]
    vanes.rod(at(0), at(4.3), 0.103, 0.054, bark)
    const color = i % 2 ? 0xdd562d : 0xf2ab37
    for (let j = 0; j < 10; j++) {
      const side = (k) =>
        at(0.94 + k * 0.34, 0.96 * sin((Math.PI * k) / 10) ** 0.7, 0.13 * sin((Math.PI * k) / 10))
      const inner = (k) => at(0.94 + k * 0.34, -0.13)
      vanes.tri(side(j), side(j + 1), inner(j), color, cream)
      vanes.tri(side(j + 1), inner(j + 1), inner(j), color, brass)
      if (j % 2 === 0) vanes.rod(inner(j), side(j), 0.035, 0.02, cream)
    }
  }
  vanes.ball(0, 0, 0, 0.47, 0.47, 0.39, brass, 0, 16)
  vanes.ball(0, 0, 0.32, 0.25, 0.25, 0.18, jade)
  root.add(m.mesh())
  const rotor = attach(root, vanes.mesh(), 0, 5.75, 2.77)
  return (t) => {
    rotor.rotation.z = t * 0.54 + 0.29 * sin(0.89 * t)
  }
}
function conservatory(root) {
  const m = new Model()
  m.post(0, -1.45, 0, 3.35, 3.28, 1.92, jade, 24)
  m.ring(0, 0.46, 0, 3.3, 0.126, brass, 'y', 32)
  for (let i = 0; i < 14; i++) {
    const a = (i * TAU) / 14
    const pt = (k) => [3.26 * sin(a) * cos(k), 1.2 + 5.4 * sin(k), 3.26 * cos(a) * cos(k)]
    m.rod([pt(0)[0], 0.38, pt(0)[2]], pt(0), 0.09, 0.082, jade)
    for (let j = 0; j < 8; j++)
      m.rod(pt((j * Math.PI) / 16), pt(((j + 1) * Math.PI) / 16), 0.079, 0.07, jade)
    const h = 1.6 + 1.93 * (0.5 + 0.5 * cos(8 * a)),
      x = sin(a) * 1.95,
      z = cos(a) * 1.95
    m.rod([x, 0.38, z], [x, h, z], 0.08, 0.03, 0x609334)
    for (let j = 0; j < 7; j++) {
      const f = (TAU * j) / 7
      m.ball(
        x + 0.36 * sin(f),
        h,
        z + 0.36 * cos(f),
        0.2,
        0.28,
        0.208,
        [0xc7516a, 0xff9457, 0xb594df][i % 3],
      )
    }
    m.ball(x, h + 0.18, z, 0.31, 0.26, 0.296, brass)
  }
  for (const a of [0.05, 0.54, 1.04])
    m.ring(0, 1.2 + 5.4 * sin(a), 0, 3.26 * cos(a), 0.065, brass, 'y', 32)
  m.post(0, 6.5, 0, 0.87, 0.15, 0.94, jade)
  m.ring(0, 7.66, 0, 0.4, 0.073, brass)
  root.add(m.mesh())
  const dome = attach(
    root,
    new T.Mesh(
      new T.SphereGeometry(3.21, 28, 12, 0, TAU, 0, Math.PI / 2),
      new T.MeshPhongMaterial({
        color: 0x9fe5ee,
        transparent: true,
        opacity: 0.19,
        shininess: 80,
        depthWrite: false,
      }),
    ),
    0,
    1.19,
  )
  dome.scale.y = 1.66
  return (t) => {
    dome.material.opacity = 0.17 + 0.034 * sin(1.6 * t)
  }
}
function orchard(root) {
  const m = new Model()
  m.post(0, -1.4, 0, 0.94, 0.68, 8.5, bark)
  const fruit = []
  for (let i = 0; i < 10; i++) {
    const a = (TAU * i) / 10,
      x = sin(a) * 4.1,
      z = cos(a) * 3.11,
      h = 5.81 + 1.44 * cos(a * 3)
    m.rod([0, 2.13 + i * 0.24, 0], [x, h + 0.84, z], 0.37, 0.13, ash)
    for (let j = 0; j < 6; j++) {
      const f = (j * TAU) / 6
      m.ball(
        x + sin(f) * 1.17,
        h + 1.16 + sin(j * 3),
        z + cos(f),
        1.8,
        0.86,
        1.52,
        j % 2 ? 0x487233 : 0x699637,
        0.2 * f,
        9,
      )
    }
    const orange = new Model()
    orange.rod([0, 0, 0], [0, -1.18, 0], 0.065, 0.094, bark)
    orange.ball(0, -1.77, 0, 0.98, 0.94, 1, i % 2 ? 0xf4751f : 0xff9f23, 0, 16)
    orange.ball(0.38, -0.82, 0, 0.61, 0.144, 0.26, 0x92ad3a, 0.27)
    for (let j = 0; j < 32; j++) {
      const y = j / 16 - 1,
        r = Math.sqrt(1 - y * y)
      orange.ball(
        r * sin(2.4 * j) * 0.98,
        -1.77 + y * 0.93,
        r * cos(2.4 * j),
        0.046,
        0.055,
        0.049,
        0xee671e,
        0,
        5,
      )
    }
    fruit.push(attach(root, orange.mesh(), x, h + 0.84, z))
  }
  root.add(m.mesh())
  return (t) =>
    fruit.forEach((f, i) => {
      f.rotation.z = 0.12 * sin(t * 1.72 + i * 0.31) + 0.041 * sin(t * 3.1)
    })
}
function chimes(root) {
  const m = new Model(),
    pipes = []
  for (const x of [-2.64, 2.64]) {
    m.post(x, -1.65, 0, 0.32, 0.24, 9, bark)
    m.ball(x, 7.41, 0, 0.42, 0.43, 0.42, brass)
    for (let j = 0; j < 8; j++)
      m.ball(x + 0.21 * sin(j), j * 0.84, 0.21 * cos(j), 0.44, 0.27, 0.29, 0x689737, j * 0.6)
  }
  m.box(0, 7.17, 0, 6.6, 0.34, 0.45, ash)
  m.box(0, 6.85, 0, 6.18, 0.17, 0.55, jade)
  for (let i = -3; i <= 3; i++) {
    const b = new Model(),
      h = 4.62 - Math.abs(i) * 0.64
    b.post(0, -0.94, 0, 0.032, 0.026, 0.97, cream)
    b.post(0, -h, 0, 0.235, 0.236, h - 0.8, i % 2 ? 0xe5ae58 : 0x7babb1, 12)
    for (const y of [-h, -1.1]) b.ring(0, y, 0, 0.24, 0.041, brass, 'y')
    b.post(0, -h - 0.27, 0, 0.022, 0.021, 0.3, ash)
    b.ball(0, -h - 0.32, 0, 0.11, 0.18, 0.13, 0xe86032)
    pipes.push(attach(root, b.mesh(), i * 0.715, 6.77, 0))
  }
  root.add(m.mesh())
  return (t) =>
    pipes.forEach((pipe, i) => {
      pipe.rotation.z = 0.068 * sin(t * 2.6 + i * 0.48)
      pipe.rotation.x = 0.13 * cos(t * 2.32 + i * 0.87)
    })
}
export function outerGarden(scene, glow) {
  const fixtures = outposts.map((s) => {
    const v = new T.Group()
    const x = (s.x * 81) / 76,
      z = (s.z * 81) / 76
    attach(scene, v, x, floor(x, z), z)
    v.rotation.y = s.angle
    const animate = [mill, conservatory, orchard, chimes][s.id](v)
    const m = new Model()
    m.post(0, -0.26, 0, 0.39, 0.28, 0.63, bark)
    m.post(0, 0.36, 0, 0.19, 0.15, 0.76, ash)
    m.post(0, 1.03, 0, 0.27, 0.57, 0.31, brass)
    m.ring(0, 1.34, 0, 0.59, 0.06, jade, 'y')
    for (let j = 0; j < 8; j++) {
      const a = (j * TAU) / 8
      m.rod([0, 1, 0], [0.59 * sin(a), 1.69, 0.59 * cos(a)], 0.056, 0.023, brass)
    }
    const base = attach(scene, m.mesh(), s.x, floor(s.x, s.z), s.z)
    const lit = new Model()
    lit.ball(0, 0.28, 0, 0.38, 0.6, 0.38, 0xff6c1a)
    lit.ball(0.1, 0.71, 0, 0.23, 0.51, 0.22, 0xffda56, -0.23)
    const fire = attach(base, lit.mesh(false), 0, 1.37)
    fire.material = new T.MeshBasicMaterial({ vertexColors: true })
    const spark = glow(base, 0, 1.97, 0, 1)
    return { s, v, base, fire, spark, animate }
  })
  return (g, p, t) => {
    for (const { s, v, base, fire, spark, animate } of fixtures) {
      base.visible = v.visible = dist(s, p) < 56
      if (!v.visible) continue
      animate(t)
      fire.visible = g.lights[s.id]
      fire.scale.y = 0.95 + 0.14 * sin(16 * t) + 0.09 * cos(23 * t)
      fire.rotation.z = 0.16 * sin(t * 5)
      spark.scale.setScalar((fire.visible ? 3.5 : 1.04) + 0.26 * sin(4 * t))
    }
  }
}
