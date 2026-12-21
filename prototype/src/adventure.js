import { mare } from './mare.js'
import { potager } from './potager.js'
import * as T from 'three'
import { Model, attach, TAU, vec } from './models.js'
import { dist, floor, home, sites, springs, valves, fullyOpen } from './world.js'
import { chargeLength, protectedByShell, windup } from './guardian.js'

const { sin, cos } = Math
const teal = 0x277a6b,
  gold = 0xffbb4b,
  brass = 0xb15b27,
  bark = 0x6a3220
function valve() {
  const foot = new Model(),
    wheel = new Model()
  for (const [y, r, c] of [
    [-0.23, 0.48, brass],
    [0.09, 0.49, gold],
    [0.21, 0.31, teal],
    [0.86, 0.34, gold],
  ]) {
    foot.post(0, y, 0, r, r, y === 0.21 ? 0.68 : 0.17, c, 12)
  }
  foot.rod([0, 0.81, 0], [0.74, 0.81, 0], 0.2, 0.19, teal)
  foot.post(0.74, 0.53, 0, 0.183, 0.194, 0.28, teal)
  foot.post(0.74, 0.52, 0, 0.212, 0.212, 0.099, gold)
  foot.rod([0, 0.98, 0], [0, 1.58, 0], 0.102, 0.1, brass)
  wheel.ring(0, 0, 0, 0.53, 0.077, 0xec5334, 'z', 24)
  for (let i = 0; i < 6; i++) {
    const a = (TAU * i) / 6
    wheel.rod([0, 0, 0], [0.53 * cos(a), 0.53 * sin(a), 0], 0.038, 0.052, 0xe9862b)
    wheel.ball(0.53 * cos(a), 0.53 * sin(a), 0, 0.087, 0.087, 0.087, gold)
  }
  wheel.ball(0, 0, 0, 0.16, 0.16, 0.133, gold)
  const base = foot.mesh()
  attach(base, wheel.mesh(), 0, 1.63, 0.19)
  return base
}
function flower() {
  const m = new Model()
  m.post(0, -0.17, 0, 0.29, 0.26, 0.45, teal)
  for (let j = 0; j < 12; j++) {
    const a = (j * TAU) / 12
    const x = sin(a),
      z = cos(a)
    const leaf = new T.SphereGeometry(1, 8, 5)
    m.add(
      leaf,
      j % 2 ? 0xf27a28 : 0xffae33,
      vec(x * 0.79, 0.39, z * 0.79),
      vec(0.26, 0.12, 0.593),
      new T.Quaternion().setFromEuler(new T.Euler(-0.29, a, 0, 'YXZ')),
    )
    leaf.dispose()
  }
  m.ball(0, 0.334, 0, 0.552, 0.198, 0.552, 0xffcf4d)
  for (let j = 0; j < 9; j++)
    m.ball(0.3 * sin((j * TAU) / 9), 0.48, 0.3 * cos((j * TAU) / 9), 0.063, 0.062, 0.063, 0xa95613)
  return m.mesh()
}
function glider() {
  const b = new Model()
  b.post(0, 0, 0, 0.035, 0.042, 0.62, bark, 6)
  for (const s of [-1, 1]) {
    const c = [0, 0.58, 0],
      tip = [s * 1.7, 0.34, -0.5],
      mid = [s * 0.95, 0.76, -0.07],
      a = [s * 0.93, 0.56, 0.31],
      d = [s * 0.96, 0.56, -0.52]
    b.tri(c, a, mid, 0xd35829, 0xffc239)
    b.tri(c, mid, d, 0xcb4f2c, 0xffaa44)
    b.tri(a, mid, tip, 0xffab42, 0xfa5b28)
    b.tri(d, mid, tip, 0xffbd38, 0xc33626)
    b.rod(c, mid, 0.044, 0.032, 0xf5c267)
    b.rod(mid, tip, 0.032, 0.011, 0xffeb9e)
    b.rod([s * 0.33, -0.28, 0], [s * 1, 0.56, 0.17], 0.016, 0.016, 0xe5b86b, 5)
    b.ball(s * 0.127, 0.59, 0, 0.152, 0.147, 0.187, 0xa65126)
  }
  return b.mesh()
}
function upgrades() {
  const m = new Model()
  for (const [x, y, z, r] of [
    [1.95, 2.17, 2.64, 0.52],
    [-1.85, 2.6, 2.66, 0.56],
    [0, 4.71, 2.87, 0.76],
  ]) {
    for (const side of [-1, 1]) {
      for (let i = -1; i <= 1; i++)
        m.ball(
          x + side * 1.49 * r,
          y + i * 0.52 * r,
          z + 0.18,
          r * 0.44,
          r * 0.67,
          0.121,
          i ? 0xc84338 : 0xec6141,
          -side * i * 0.49,
        )
      m.rod([x + side * r, y, z + 0.27], [x + side * r * 1.7, y, z + 0.27], 0.034, 0.04, gold)
    }
    for (let j = 0; j < 5; j++)
      m.ball(
        x + (j - 2) * r * 0.52,
        y + r * 1.29,
        z + 0.24,
        r * 0.36,
        r * 0.43,
        r * 0.45,
        j % 2 ? 0xf76f49 : 0xea4331,
      )
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU,
      x = sin(a) * 3.56,
      z = cos(a) * 3.56
    m.ball(x, 3.54, z, 0.14, 0.212, 0.14, i % 3 ? 0xffce65 : 0xef6832)
    m.post(x, 3.71, z, 0.056, 0.056, 0.211, bark, 6)
  }
  return m.mesh()
}
function bee() {
  const m = new Model()
  m.ball(0, 0, 0, 0.19, 0.175, 0.28, 0xea9d25, 0, 12)
  m.ring(0, 0, -0.062, 0.172, 0.037, 0x3f261c)
  m.ball(0, 0.04, 0.183, 0.185, 0.172, 0.15, 0x553320)
  for (const s of [-1, 1]) {
    m.ball(0.095 * s, 0.081, 0.303, 0.039, 0.046, 0.041, 0xfff1b1)
  }
  const bee = m.mesh()
  for (const s of [-1, 1]) {
    const wing = new Model()
    wing.ball(0.193 * s, 0, 0, 0.236, 0.037, 0.098, 0xfff3cf)
    attach(bee, wing.mesh(false), 0, 0.15, 0)
  }
  return bee
}

// Slug, tendrils, bad seed and shield move independently to telegraph its charge.
function baveuse() {
  const group = new T.Group(),
    slug = new Model(),
    crest = new Model(),
    face = new Model()
  for (let i = 0; i < 7; i++) {
    const r = 1 - i * 0.104
    slug.ball(
      0,
      0.38 * r,
      0.42 - i * 0.34,
      0.93 * r,
      0.43 * r,
      0.8 * r,
      i % 2 ? 0x704081 : 0x603774,
      0,
      14,
    )
    for (const s of [-1, 1])
      slug.ball(s * 0.78 * r, 0.25 * r, 0.42 - i * 0.34, 0.21 * r, 0.174 * r, 0.36 * r, 0xc180c0)
  }
  slug.ball(0, 0.99, -0.42, 0.97, 1.01, 1.19, 0x643b91, 0, 16)
  for (const s of [-1, 1]) {
    slug.ring(s * 0.925, 0.99, -0.5, 0.51, 0.07, 0xdf96e6, 'x')
    slug.ring(s * 0.964, 0.99, -0.5, 0.246, 0.05, 0xeea5f5, 'x')
  }
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.34,
      y = 1.86 - 0.43 * x * x
    crest.rod(
      [x, y - 0.27, -0.55],
      [x * 1.47, y + 0.82 - Math.abs(x) * 0.63, -0.78],
      0.23,
      0.016,
      0xf185ff,
    )
    crest.ball(x, y - 0.07, -0.56, 0.226, 0.139, 0.174, 0x4c285f)
  }
  face.ball(0, 0, 0, 0.84, 0.83, 0.663, 0x87508b, 0, 18)
  face.ball(0, -0.32, 0.42, 0.55, 0.346, 0.223, 0xb780ae, 0, 14)
  face.ball(0, -0.255, 0.653, 0.23, 0.069, 0.037, 0x3a1c38)
  for (const s of [-1, 1]) {
    face.rod([s * 0.33, 0.36, 0.1], [s * 0.515, 0.89, 0.23], 0.122, 0.086, 0xbd79b0)
    face.ball(s * 0.515, 0.89, 0.23, 0.262, 0.248, 0.232, 0x462845, 0, 14)
    face.ball(s * 0.515, 0.89, 0.4, 0.167, 0.172, 0.133, 0xffb42e, 0, 12)
    face.ball(s * 0.515, 0.89, 0.505, 0.084, 0.096, 0.061, 0x281531)
    face.ball(s * 0.515 + 0.025, 0.937, 0.55, 0.031, 0.034, 0.03, 0xffffff)
    face.ball(s * 0.51, 1.073, 0.414, 0.234, 0.073, 0.087, 0x523352, s * 0.36)
    for (let i = 0; i < 3; i++)
      face.ball(
        s * (0.55 + i * 0.067),
        -0.011 + i * 0.09,
        0.5 - i * 0.057,
        0.058,
        0.062,
        0.045,
        0xffbd93,
      )
  }
  const body = attach(group, slug.mesh()),
    head = attach(body, face.mesh(), 0, 0.964, 0.562)
  attach(body, crest.mesh())
  const shield = attach(
    body,
    new T.Mesh(
      new T.IcosahedronGeometry(1.7, 1),
      new T.MeshBasicMaterial({
        wireframe: true,
        color: 0xdfa1ff,
        transparent: true,
        opacity: 0.27,
        depthWrite: false,
      }),
    ),
    0,
    1,
    0,
  )
  const bubbleMat = new T.MeshPhongMaterial({
    color: 0xff9dc9,
    emissive: 0x922646,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  })
  const bubbles = [-1, 1].map((s) => {
    const bubble = attach(
      head,
      new T.Mesh(new T.SphereGeometry(1, 12, 8), bubbleMat),
      s * 0.26,
      0.08,
      0.76,
    )
    attach(
      bubble,
      new T.Mesh(new T.SphereGeometry(0.23, 7, 5), new T.MeshBasicMaterial({ color: 0xfff1de })),
      -0.33,
      0.58,
      0.67,
    )
    return bubble
  })
  const stars = []
  for (let i = 0; i < 4; i++) {
    const star = new Model()
    for (let k = 0; k < 4; k++)
      star.rod(
        [0, 0, 0],
        [sin((k * Math.PI) / 2) * 0.24, cos((k * Math.PI) / 2) * 0.24, 0],
        0.081,
        0.002,
        0xffde55,
        5,
      )
    stars.push(attach(group, star.mesh()))
  }
  group.userData.pose = (b, t) => {
    const stunned = b.state === 'stunned',
      attack = b.state === 'windup'
    bubbles.forEach((sphere, i) => {
      sphere.visible = attack
      if (attack) {
        const progress = 1 - b.left / windup
        sphere.scale.setScalar(0.05 + 0.27 * progress)
        sphere.position.y = 0.12 + progress * 0.55 + 0.08 * sin(t * 12 + i * 3)
      }
    })
    const stretch = attack
      ? 1 - (windup - b.left) * 0.22
      : stunned
        ? 0.65
        : b.state === 'charge'
          ? 1.16
          : 1 + 0.045 * sin(t * 4)
    body.scale.set(1 / stretch ** 0.45, stretch, 1)
    body.rotation.z = b.flash ? 0.145 : stunned ? 0.12 : 0
    head.rotation.x = attack ? -0.245 : Math.sin(t * 5) * 0.069
    shield.visible = protectedByShell(b)
    shield.rotation.y = t * 0.51
    stars.forEach((star, i) => {
      star.visible = stunned
      const a = t * 3 + (i * TAU) / 4
      star.position.set(sin(a), 2.22 + cos(a * 3) * 0.17, cos(a))
      star.rotation.z = t * 4
    })
  }
  return group
}

export function adventure(scene, avatars, glow, shadow) {
  const updateMare = mare(scene, glow, shadow)
  const updatePotager = potager(scene, glow, shadow)
  const flowers = springs.map((pt) => {
    const m = attach(scene, flower(), pt.x, floor(pt.x, pt.z), pt.z)
    const sparks = Array.from({ length: 6 }, () => glow(m, 0, 0, 0, 0.38))
    return { m, sparks }
  })
  const wings = avatars.map((a) => attach(a, glider()))
  const windows = attach(scene, upgrades(), home.x, 0, home.z)
  const taps = valves.map((v) => {
    const m = attach(scene, valve(), v.x, floor(v.x, v.z), v.z)
    const gleam = glow(m, 0, 1.66, 0.34, 1.36)
    const water = attach(
      m,
      new T.Mesh(
        new T.CylinderGeometry(0.085, 0.116, 0.71, 8),
        new T.MeshBasicMaterial({ color: 0x8cdfeb, transparent: true, opacity: 0.87 }),
      ),
      0.74,
      0.24,
      0,
    )
    return { m, water, gleam }
  })
  const insect = attach(scene, bee())
  const boss = attach(scene, baveuse()),
    pad = shadow(5.2)
  const danger = attach(
    scene,
    new T.Mesh(
      new T.PlaneGeometry(2.8, chargeLength, 1, 14),
      new T.MeshBasicMaterial({
        color: 0xff301e,
        side: T.DoubleSide,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      }),
    ),
  )
  danger.geometry.rotateX(-Math.PI / 2)
  const marks = new Model()
  for (let j = 1; j <= 3; j++)
    for (const s of [-1, 1])
      marks.rod([s * 0.69, 0.09, j * 1.37], [0, 0.09, j * 1.37 + 0.53], 0.063, 0.069, 0xffcc66, 5)
  const arrows = attach(scene, marks.mesh(false))
  const bell = attach(scene, new T.Group(), -10, floor(-10, 6) + 3.6, 6)
  for (let i = 0; i < 7; i++) glow(bell, sin((i * TAU) / 7) * 1.5, 0.12, cos((i * TAU) / 7) * 1.5, 0.67)
  return function update(g, p, t, houseVisible) {
    windows.visible = !!g.built.heart && houseVisible
    for (const [i, tap] of taps.entries()) {
      tap.m.children[0].rotation.z = g.valves[i] ? t * 1.73 : 0.36 * sin(t)
      tap.water.visible = g.valves[i]
      tap.gleam.visible = !g.valves[i]
      tap.m.visible = dist(valves[i], p) < 39
    }
    insect.visible = g.valves.some(Boolean) && !g.boss
    const v = fullyOpen(g) ? sites[0] : valves[g.valves[0] ? 0 : 1]
    insect.position.set(
      v.x + sin(t) * 1.23,
      floor(v.x, v.z) + 1.97 + sin(t * 3) * 0.17,
      v.z + cos(t) * 1.23,
    )
    insect.rotation.y = t + Math.PI / 2
    insect.children.forEach((wing, i) => (wing.rotation.z = (i ? 1 : -1) * (0.35 + 0.86 * sin(t * 33))))
    bell.visible = fullyOpen(g) && !g.boss
    bell.rotation.y = t * 0.72
    wings.forEach((m, i) => {
      const player = g.players[i]
      m.visible = !!player.glide
      m.position.set(0, player.y + 1.79, 0)
      m.rotation.z = sin(t * 3) * 0.105
    })
    flowers.forEach(({ m, sparks }, i) => {
      m.visible = !!g.built.heart && dist(p, springs[i]) < 30
      if (!m.visible) return
      sparks.forEach((s, j) => {
        const a = t * 2 + j * 1.9
        s.position.set(sin(a) * 0.67, 0.63 + ((j * 0.36 + t) % 2.18), cos(a) * 0.67)
      })
    })
    updateMare(g, p, t)
    updatePotager(g, p, t, houseVisible)
    const b = g.boss?.kind ? null : g.boss
    boss.visible = pad.visible = !!b
    arrows.visible = danger.visible = b?.state === 'windup'
    if (!b) return
    const y = floor(b.x, b.z)
    boss.position.set(b.x, y, b.z)
    boss.rotation.y = b.angle
    boss.userData.pose(b, t)
    pad.position.set(b.x, y + 0.056, b.z)
    if (!danger.visible) return
    const x = sin(b.angle),
      z = cos(b.angle)
    arrows.position.set(b.x, y + 0.08, b.z)
    arrows.rotation.y = b.angle
    danger.rotation.y = b.angle
    danger.position.set(b.x + (x * chargeLength) / 2, 0, b.z + (z * chargeLength) / 2)
    danger.material.opacity = 0.57 + 0.12 * sin(t * 15)
    const pos = danger.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const a = pos.getX(i),
        r = pos.getZ(i) + chargeLength / 2
      pos.setY(i, floor(b.x + z * a + x * r, b.z + z * r - x * a) + 0.1)
    }
    pos.needsUpdate = true
  }
}
