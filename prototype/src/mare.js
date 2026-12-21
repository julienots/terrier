import * as T from 'three'
import { Model, TAU, attach } from './models.js'
import { dock, cork, lake, sites, floor } from './world.js'
import { warning } from './potager.js'

const { sin, cos } = Math
const gold = 0xffbe56,
  copper = 0xaa5526,
  oak = 0x6a371c,
  teal = 0x298274

export function leafBoat() {
  const m = new Model()
  // Fold a ribbed leaf around its midrib. Curl the tip and the gunwales above the water.
  const point = (k, w) => [1.47 * w * (1 - k * k) ** 0.61, 0.12 + 0.29 * k ** 4 + 0.175 * w * w, 2.1 * k]
  for (let i = 0; i < 20; i++) {
    const a = i / 10 - 1,
      b = (i + 1) / 10 - 1
    m.rod(point(a, 0), point(b, 0), 0.07, 0.06, 0xacc648)
    for (const s of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const c = (j * s) / 4,
          d = ((j + 1) * s) / 4
        const hue = j === 3 ? 0x65a343 : i % 2 ? 0x408947 : 0x438e3e
        if (i > 0) m.tri(point(a, c), point(a, d), point(b, c), hue, 0x77ad41)
        if (i < 19) m.tri(point(b, c), point(a, d), point(b, d), hue, 0x51983e)
      }
      m.rod(point(a, s), point(b, s), 0.034, 0.034, 0xb7d247, 5)
      if (i % 2 && i < 18) m.rod(point(a, 0), point(b, s), 0.046, 0.013, 0xb4ca54)
    }
  }
  for (const s of [-1, 1]) {
    m.rod([s * 0.99, -0.01, -1.47], [s * 0.99, -0.01, 1.45], 0.139, 0.125, 0xaa7932)
    for (const z of [-0.62, 0.62]) {
      m.box(0, 0.15, z, 2.15, 0.11, 0.52, 0xc17a39)
      m.box(s * 0.92, 0.2, z, 0.09, 0.055, 0.56, 0xf2bc59)
    }
  }
  m.rod([0, 0.32, 1.81], [0, 0.87, 2.31], 0.105, 0.068, 0x73a339)
  m.ball(0, 0.93, 2.3, 0.24, 0.18, 0.22, gold)
  return m.mesh()
}

function bumblebee(glow) {
  const body = new Model(),
    ink = 0x291e34,
    black = 0x221b2c
  body.ball(0, 0, -0.52, 0.91, 0.87, 1.13, ink, 0, 20)
  for (const [z, r] of [
    [-1.11, 0.79],
    [-0.41, 0.945],
  ])
    body.ball(0, 0, z, r, r * 0.97, 0.26, 0xd99029, 0, 18)
  body.ball(0, 0.13, 0.22, 1.03, 0.95, 0.79, black, 0, 18)
  body.ball(0, 0.02, 0.93, 0.78, 0.76, 0.64, ink, 0, 18)
  body.rod([0, 0, -1.3], [0, -0.59, -2.14], 0.27, 0.015, 0x85255b)
  for (let i = 0; i < 90; i++) {
    const a = i * 2.39,
      y = 1 - i / 45,
      r = Math.sqrt(1 - y * y)
    body.rod(
      [sin(a) * r * 0.93, y * 0.91 + 0.13, 0.22 + cos(a) * r * 0.75],
      [sin(a) * r * 1.15, y * 1.08 + 0.13, 0.15 + cos(a) * r * 0.88],
      0.107,
      0.007,
      i % 5 ? 0x453044 : 0x86513c,
      4,
    )
  }
  for (const s of [-1, 1]) {
    body.ball(s * 0.41, 0.1, 1.39, 0.29, 0.38, 0.16, 0x100f21, -s * 0.21, 12)
    body.ball(s * 0.385, 0.09, 1.52, 0.16, 0.21, 0.083, 0xfb4424)
    body.ball(s * 0.35, 0.155, 1.58, 0.049, 0.061, 0.045, 0xffeca6)
    body.rod([s * 0.21, 0.54, 1.13], [s * 0.41, 1.03, 1.34], 0.077, 0.06, ink)
    body.rod([s * 0.41, 1.03, 1.34], [s * 0.84, 1.29, 1.55], 0.063, 0.04, ink)
    body.ball(s * 0.84, 1.29, 1.55, 0.11, 0.14, 0.12, gold)
    body.rod([s * 0.21, -0.21, 1.42], [s * 0.14, -0.51, 1.57], 0.13, 0.026, 0xf3cb83)
    for (let i = 0; i < 3; i++) {
      const z = 0.59 - i * 0.52
      body.rod([s * 0.37, -0.22, z], [s * 1.05, -0.54, z], 0.101, 0.071, black)
      body.rod([s * 1.05, -0.54, z], [s * 0.87, -1, z - 0.18], 0.085, 0.04, ink)
      body.ball(s * 1.05, -0.54, z, 0.101, 0.106, 0.11, 0xc67938)
    }
  }
  const bee = body.mesh()
  const wings = []
  for (const s of [-1, 1]) {
    const wing = new Model()
    for (let j = 0; j < 2; j++) {
      const k = j ? 0.68 : 1,
        z = j ? -0.7 : 0.14
      wing.ball(s * k * 1.06, 0, z, k * 1.3, 0.065, k * 0.49, 0xaedce3, 0, 16)
      for (let i = -1; i <= 1; i++)
        wing.rod([0, 0.042, 0], [s * 2 * k, 0.06, z + i * 0.22], 0.034, 0.009, 0x467984)
    }
    const w = attach(bee, wing.mesh(false), s * 0.64, 0.55, -0.14)
    w.material = new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      side: T.DoubleSide,
    })
    wings.push({ w, s })
    glow(bee, s * 0.38, 0.09, 1.6, 0.59)
  }
  bee.userData.animate = (b, t) => {
    for (const { w, s } of wings)
      w.rotation.z = s * (b.state === 'stunned' ? 0.04 : 0.29 + sin(t * 39) * 0.51)
    bee.rotation.x = b.state === 'dive' ? 0.81 : b.state === 'stunned' ? -0.19 : b.flash * 2
    bee.rotation.z = b.state === 'stunned' ? 0.39 : 0.06 * sin(t * 4)
  }
  return bee
}

export function mare(scene, glow, shadow) {
  const group = attach(scene, new T.Group())
  const hull = attach(group, leafBoat())
  const oar = new Model()
  oar.rod([0, 0.2, 0], [1.16, -0.96, 0], 0.054, 0.045, oak)
  oar.ball(1.19, -1, 0, 0.15, 0.43, 0.09, 0xeeb856, 0.75)
  const paddle = attach(hull, oar.mesh(), 0.74, 0.94, -0.6)
  const pier = new Model()
  for (let i = 0; i < 7; i++) {
    pier.box(-1.85 + 0.34 * i, 0.02, 0, 0.31, 0.16, 2.38, i % 2 ? 0xad672c : 0xc58339)
    for (const s of [-1, 1]) pier.post(-1.85 + 0.34 * i, 0.1, s * 1, 0.039, 0.039, 0.02, oak)
  }
  for (const s of [-1, 1]) {
    pier.post(0, -0.8, s * 1.05, 0.13, 0.117, 1.47, oak)
    for (let j = 0; j < 3; j++) pier.ring(0, 0.36 + j * 0.076, s * 1.05, 0.142, 0.04, gold, 'y')
  }
  const landing = attach(group, pier.mesh(), dock.x, -0.28, dock.z)
  const ring = new Model()
  ring.ring(0, 0.54, 0, 0.55, 0.116, teal, 'x')
  ring.ring(0, 0.54, 0, 0.48, 0.039, gold, 'x')
  const handle = attach(landing, ring.mesh(), 0, 0.59, -1.05)
  const glint = glow(handle, 0, 0.97, 0, 1.56)
  const float = new Model()
  float.post(0, -0.24, 0, 0.64, 0.75, 0.82, 0xb56731, 16)
  for (const y of [0.09, 0.42, 0.53]) float.ring(0, y, 0, 0.735, 0.042, y > 0.5 ? gold : oak, 'y')
  float.post(0, 0.57, 0, 0.71, 0.69, 0.036, 0xe8a354, 16)
  const buoy = attach(group, float.mesh(), cork.x, -0.31, cork.z)
  const frame = new Model()
  frame.post(0, 0, 0, 0.066, 0.07, 0.52, copper)
  frame.ball(0, 0.88, 0, 0.5, 0.5, 0.084, 0x70defb, 0, 20)
  frame.ring(0, 0.88, 0, 0.51, 0.082, gold)
  for (let j = 0; j < 8; j++) {
    const a = (j * TAU) / 8
    frame.ball(sin(a) * 0.59, 0.88 + cos(a) * 0.59, 0, 0.063, 0.067, 0.074, copper)
  }
  const mirror = attach(group, frame.mesh())
  const beam = glow(mirror, 0, 0.88, 0.12, 2.1)
  const boss = attach(scene, bumblebee(glow)),
    pad = shadow(4.5)
  const warn = warning(scene)
  return (g, p, t) => {
    group.visible = lake(p.x, p.z) < 34
    const boat = g.boat,
      b = g.boss?.kind === 'hornet' ? g.boss : null
    if (group.visible) {
      hull.position.set(boat.x, -0.32 + 0.026 * sin(t * 2), boat.z)
      hull.rotation.y = boat.angle
      hull.rotation.z = 0.026 * sin(t * 2.8)
      paddle.visible = boat.crew.length > 1
      paddle.rotation.x = boat.paddling ? sin(t * 7) * 0.67 : 0.94
      handle.rotation.x = boat.released ? 0 : -1.22
      glint.visible = !boat.released
      buoy.position.y = -0.31 + sin(2.64 * t) * 0.073
      if (boat.mirror) mirror.position.set(sites[2].x, floor(sites[2].x, sites[2].z) + 0.1, sites[2].z)
      else mirror.position.set(cork.x, buoy.position.y + 0.58, cork.z)
      mirror.rotation.y = b?.state === 'stunned' ? t * 5 : -1.3 + sin(t * 1.75) * 0.58
      beam.scale.setScalar(b?.state === 'mirror' ? 3.5 : 1.75)
      mirror.visible = !b || b.state === 'mirror' || b.state === 'stunned'
    }
    warn(b, t)
    boss.visible = pad.visible = !!b
    if (!b) return
    const y = floor(b.x, b.z)
    boss.position.set(b.x, y + b.y + 1 + 0.07 * sin(8 * t), b.z)
    boss.rotation.y = b.angle
    boss.userData.animate(b, t)
    pad.position.set(b.x, y + 0.065, b.z)
  }
}
