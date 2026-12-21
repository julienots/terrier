import * as T from 'three'
import { Model, attach, vec, TAU } from './models.js'
import { sites, dist, floor, clip, launchFlower, packet, spools } from './world.js'
import { impactRadius } from './guardian.js'

const { sin, cos } = Math
const copper = 0xaa592d,
  brass = 0xffbd56,
  red = 0xd5321d,
  linen = 0xffe6ac,
  steel = 0x9eaeb7
function place(scene, obj, pt) {
  return attach(scene, obj, pt.x, floor(pt.x, pt.z), pt.z)
}

function seedPacket(scene, glow) {
  const pouch = new Model()
  pouch.box(0, 1.24, 0, 1.92, 2.52, 0.22, 0xeac181)
  pouch.box(0, 2.49, 0, 2, 0.29, 0.28, 0xcf9754)
  for (const s of [-1, 1]) {
    pouch.box(0, 1.3, s * 0.12, 1.69, 1.92, 0.023, linen)
    for (const y of [0.45, 2.15]) pouch.box(0, y, s * 0.15, 1.5, 0.07, 0.04, 0x597346)
    for (let i = 0; i < 3; i++) {
      const x = 0.36 * (i - 1),
        y = i === 1 ? 1.17 : 1.04
      pouch.rod([x, y + 0.38, 0.15 * s], [x * 0.77, y - 0.47, 0.15 * s], 0.176, 0.01, 0xf4621b, 10)
      for (const f of [-1, 1])
        pouch.ball(x + f * 0.062, y + 0.49, 0.165 * s, 0.064, 0.23, 0.055, 0x57812b, -0.36 * f)
    }
  }
  for (let i = -6; i <= 6; i++) pouch.box(i * 0.145, 2.46, 0, 0.029, 0.26, 0.29, linen)
  const bag = place(scene, pouch.mesh(), packet)
  bag.rotation.y = -0.92
  bag.rotation.z = 0.13
  const bow = new Model()
  bow.box(0, 0, 0, 2.07, 0.18, 0.34, red)
  for (const s of [-1, 1]) {
    bow.ball(0, 0, 0.28 * s, 0.19, 0.19, 0.11, red)
    for (const side of [-1, 1]) {
      bow.ring(side * 0.31, 0.16, 0.28 * s, 0.26, 0.079, red)
      bow.rod([0, 0, 0.25 * s], [side * 0.55, -0.65, 0.42 * s], 0.077, 0.104, red, 5)
    }
  }
  const ribbon = attach(bag, bow.mesh(), 0, 1.95)
  glow(ribbon, 0, 0.15, 0.46, 1.75)
  const zinc = new Model()
  zinc.post(-2.24, -0.36, 0, 0.125, 0.082, 8.35, steel)
  zinc.box(-2.24, 5.51, 0, 1.17, 0.59, 0.089, 0xb0bec3)
  zinc.ring(-2.24, 7.44, 0, 0.34, 0.112, copper)
  zinc.rod([-2.19, 7.75, 0], [-1.42, 8.28, 0], 0.105, 0.078, steel)
  zinc.rod([-2.19, 7.14, 0], [-1.45, 6.78, 0], 0.105, 0.078, steel)
  const pin = place(scene, zinc.mesh(), clip)
  pin.rotation.y = Math.atan2(launchFlower.x - clip.x, launchFlower.z - clip.z)
  const hoop = new Model()
  hoop.ring(0, 0, 0, 1.81, 0.06, brass, 'z', 36)
  for (let i = 0; i < 16; i++) {
    const a = (TAU * i) / 16
    hoop.ball(1.81 * sin(a), 1.81 * cos(a), 0, 0.12, 0.12, 0.12, i % 2 ? red : linen)
  }
  const loop = attach(pin, hoop.mesh(false), 0, 7.52, 0)
  for (let i = 0; i < 8; i++) glow(loop, 1.81 * sin((TAU * i) / 8), 1.81 * cos((TAU * i) / 8), 0, 1.15)
  return (g, p, t) => {
    bag.visible = dist(p, packet) < 30
    bag.rotation.x = g.plot.ribbon ? 1.43 : 0
    ribbon.visible = !g.plot.ribbon
    ribbon.rotation.x = sin(4 * t) * 0.14
    pin.visible = dist(p, clip) < 32 && !g.boss
    loop.visible = g.plot.ribbon && !g.plot.clip
    loop.rotation.z = t * 0.78
  }
}

function fanal(scene, glow) {
  const m = new Model()
  m.post(0, -0.19, 0, 0.112, 0.084, 1.55, 0x57412a)
  m.post(0, 1.17, 0, 0.4, 0.36, 0.13, copper)
  m.post(0, 1.29, 0, 0.28, 0.34, 0.69, 0xff9839, 6)
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6
    m.rod([sin(a) * 0.3, 1.27, cos(a) * 0.3], [sin(a) * 0.36, 2, cos(a) * 0.36], 0.04, 0.04, 0x503932)
  }
  m.post(0, 1.95, 0, 0.46, 0.12, 0.27, copper)
  m.ring(0, 2.28, 0, 0.158, 0.041, brass)
  const lantern = place(scene, m.mesh(), { x: sites[1].x + 0.71, z: sites[1].z - 0.47 })
  const light = glow(lantern, 0, 1.63, 0, 2.35)
  return (g, p, t) => {
    lantern.visible = dist(p, sites[1]) < 32 && !g.boss
    light.visible = g.plot.clip
    light.scale.setScalar(2.6 + 0.28 * sin(t * 4.4))
  }
}

function raisedBed(scene) {
  const box = new Model(),
    plants = new Model()
  box.box(0, 0.23, 0, 2.54, 0.42, 1.17, 0x502e20)
  for (const s of [-1, 1]) {
    for (const h of [0.11, 0.35]) {
      box.box(0, h, s * 0.594, 2.74, 0.21, 0.086, h < 0.2 ? 0x965025 : 0xc57939)
      box.box(s * 1.31, h, 0, 0.081, 0.21, 1.17, copper)
    }
    for (const x of [-1.15, 0, 1.15]) {
      box.box(x, 0.28, s * 0.667, 0.128, 0.61, 0.087, 0x743c1c)
      box.ball(x, 0.37, s * 0.72, 0.043, 0.043, 0.018, steel)
    }
    for (const x of [-0.88, 0, 0.88]) {
      const z = 0.26 * s
      box.ball(x, 0.42, z, 0.38, 0.092, 0.26, 0x603322)
      plants.post(x, 0, z, 0.035, 0.025, 0.98, 0x779936)
      for (let j = 0; j < 5; j++) {
        const d = j % 2 ? 1 : -1
        plants.ball(
          x + d * (0.2 - 0.016 * j),
          0.17 + 0.14 * j,
          z,
          0.269 - 0.018 * j,
          0.086,
          0.119,
          j % 2 ? 0x638d2d : 0x9ab137,
          d * 0.6,
        )
      }
      plants.ball(x, 1, z, 0.119, 0.22, 0.114, 0xf5ab33)
    }
  }
  const bed = attach(scene, box.mesh(), -6.49, 0, 3.54)
  bed.rotation.y = -0.38
  const shoots = attach(bed, plants.mesh(), 0, 0.45)
  return (g, p, t, visible) => {
    bed.visible = visible && !!g.built.garden && dist(p, bed.position) < 26
    shoots.scale.y = 0.16 + g.plot.growth / 70
    shoots.rotation.z = 0.06 * sin(t * 2.7)
  }
}

function spool() {
  const m = new Model()
  m.post(0, -0.15, 0, 0.44, 0.36, 0.39, copper)
  m.post(0, 0.17, 0, 0.27, 0.27, 0.87, linen)
  for (let i = 0; i < 9; i++)
    m.ring(0, 0.24 + 0.091 * i, 0, 0.27, 0.043, i % 3 ? 0xffd06a : 0xf19747, 'y')
  m.post(0, 1, 0, 0.41, 0.38, 0.13, copper)
  m.ring(0, 1.27, 0, 0.24, 0.071, brass)
  return m.mesh()
}

// Dark, banded orb weaver with two alternating groups of four articulated legs.
export function weaver(glow) {
  const root = new T.Group()
  const plum = 0x392136,
    velvet = 0x291e34,
    amber = 0xff9140,
    rose = 0xd33050
  const body = new Model()
  body.ball(0, 0.22, -0.82, 0.92, 0.94, 1.04, plum, 0, 20)
  body.ball(0, 0, 0.35, 0.72, 0.65, 0.83, velvet, 0, 18)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      const a = 0.49 + j * 0.47,
        y = 0.22 + cos(a) * 0.85,
        x = sin(a) * s * 0.83
      body.ball(x, y, -0.86, 0.114, 0.18, 0.52, j % 2 ? amber : rose, s * a, 10)
    }
    body.ball(s * 0.24, 0.115, 1.095, 0.21, 0.21, 0.147, 0x170e1b, 0, 12)
    body.ball(s * 0.24, 0.12, 1.2, 0.122, 0.136, 0.091, 0xff3d24)
    body.ball(s * 0.215, 0.17, 1.28, 0.045, 0.044, 0.03, 0xffeb9a)
    for (let j = 0; j < 3; j++)
      body.ball(s * (0.53 - 0.086 * j), 0.19 + 0.099 * j, 0.88 + 0.017 * j, 0.082, 0.082, 0.09, 0xff8024)
    body.ball(s * 0.24, -0.22, 1.01, 0.166, 0.206, 0.19, plum)
    body.rod([s * 0.245, -0.28, 1.12], [s * 0.16, -0.6, 1.24], 0.101, 0.007, linen, 9)
    body.rod([s * 0.24, 0.73, -1.08], [s * 0.64, 1.71, -1.49], 0.179, 0.011, 0xaa49ae)
  }
  for (let i = 0; i < 4; i++)
    body.ball(0, 1.15 - 0.035 * i, -0.76 - i * 0.17, 0.245 - i * 0.043, 0.062, 0.106, amber)
  const torso = attach(root, body.mesh())
  const eyes = [-1, 1].map((s) => glow(torso, 0.23 * s, 0.104, 1.34, 0.44))
  const legs = []
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const upper = new Model(),
        lower = new Model()
      const spread = 1.23 + 0.29 * sin(i * 1.047),
        knee = [s * spread, 0.71, 0]
      upper.rod([0, 0, 0], [s * 0.47, 0.28, 0], 0.15, 0.123, plum)
      upper.rod([s * 0.47, 0.28, 0], knee, 0.13, 0.103, velvet)
      upper.ball(...knee, 0.139, 0.161, 0.142, amber)
      for (const j of [0.57, 0.66])
        upper.rod(
          [knee[0] * j, 0.71 * j + 0.034, 0],
          [knee[0] * (j + 0.048), 0.71 * (j + 0.048) + 0.034, 0],
          0.125,
          0.124,
          rose,
        )
      lower.rod([0, 0, 0], [s * 0.31, -1.08, 0], 0.113, 0.082, velvet)
      lower.rod([s * 0.31, -1.08, 0], [s * 0.47, -1.61, 0], 0.082, 0.018, plum)
      lower.rod([s * 0.22, -0.75, 0], [s * 0.26, -0.89, 0], 0.099, 0.094, amber)
      const hip = attach(root, upper.mesh(), s * 0.4, -0.045, -0.47 + i * 0.34)
      const shin = attach(hip, lower.mesh(), ...knee)
      legs.push({ hip, shin, s, i })
    }
  root.userData.pose = (b, t) => {
    const air = b.y / 3,
      crouch = b.state === 'windup' ? 0.38 : b.state === 'stunned' ? 0.5 : 0
    const bob = sin(t * 3) * 0.048
    torso.position.y = bob - crouch + b.flash
    torso.rotation.x = air * 0.19 - b.flash * 1.5
    for (const eye of eyes) eye.scale.setScalar(b.state === 'windup' ? 1.13 : 0.42)
    for (const { hip, shin, s, i } of legs) {
      const step = sin(t * 6.5 + (i + (s === 1 ? 0 : 1)) * Math.PI)
      hip.rotation.y = s * ((1.5 - i) * 0.62 + step * 0.057)
      hip.rotation.z = s * (air * 0.37 + Math.max(0, step) * 0.115 - crouch * 0.31)
      hip.position.y = -0.045 + bob - crouch
      shin.rotation.z = s * (-air * 0.81 + crouch * 1.22 + 0.054 * step)
    }
  }
  return root
}

export function warning(scene) {
  const ring = attach(
    scene,
    new T.Mesh(
      new T.RingGeometry(impactRadius - 0.18, impactRadius, 48).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ color: 0xff3218, side: T.DoubleSide }),
    ),
  )
  const fill = attach(
    scene,
    new T.Mesh(
      new T.CircleGeometry(impactRadius, 48).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({
        color: 0xff3f19,
        transparent: true,
        opacity: 0.4,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    ),
  )
  return (b, t) => {
    ring.visible = fill.visible = b?.state === 'windup' || b?.state === 'leap' || b?.state === 'dive'
    if (!ring.visible) return
    const { x, z } = b.landing
    for (const obj of [ring, fill]) {
      obj.position.set(x, 0, z)
      const pos = obj.geometry.attributes.position
      for (let i = 0; i < pos.count; i++)
        pos.setY(i, floor(x + pos.getX(i), z + pos.getZ(i)) + (obj === ring ? 0.121 : 0.09))
      pos.needsUpdate = true
    }
    fill.material.opacity = 0.36 + 0.12 * sin(16 * t)
  }
}
function silk(scene, glow) {
  const origin = vec(0, 1, 0),
    delta = vec(),
    top = vec()
  const silkMat = new T.MeshBasicMaterial({ color: 0xffedb5 })
  const strand = new T.CylinderGeometry(0.026, 0.043, 1, 7)
  const threads = spools.map((point) => {
    const coil = place(scene, spool(), point)
    const thread = attach(scene, new T.Mesh(strand, silkMat))
    glow(coil, 0, 1.36, 0, 2.38)
    const sparks = [0, 1, 2].map(() => glow(scene, 0, 0, 0, 0.63))
    return { coil, thread, sparks }
  })
  return (b, t) => {
    for (const [i, { coil, thread, sparks }] of threads.entries()) {
      const shown = (b?.state === 'web' || b?.state === 'reel') && !b.cut[i]
      coil.visible = thread.visible = shown
      for (const spark of sparks) spark.visible = shown
      if (!shown) continue
      coil.rotation.y = t * 1.6
      top.copy(coil.position)
      top.y += 1.25
      delta.set(b.x, floor(b.x, b.z) + b.y + 0.95, b.z).sub(top)
      for (const [j, spark] of sparks.entries())
        spark.position.copy(top).addScaledVector(delta, (j / 3 + t * 0.68) % 1)
      thread.position.copy(top).addScaledVector(delta, 0.5)
      thread.scale.y = delta.length()
      thread.quaternion.setFromUnitVectors(origin, delta.normalize())
    }
  }
}

export function potager(scene, glow, shadow) {
  const showPacket = seedPacket(scene, glow),
    showLantern = fanal(scene, glow),
    showBed = raisedBed(scene)
  const showWarning = warning(scene),
    showSilk = silk(scene, glow)
  const highlight = attach(scene, new T.PointLight(0xff9f6b, 11, 6))
  const spider = attach(scene, weaver(glow)),
    pad = shadow(5.3)
  return (g, p, t, visible) => {
    showPacket(g, p, t)
    showLantern(g, p, t)
    showBed(g, p, t, visible)
    const b = g.boss?.kind === 'weaver' ? g.boss : null
    showSilk(b, t)
    showWarning(b, t)
    highlight.visible = spider.visible = pad.visible = !!b
    if (!b) return
    const y = floor(b.x, b.z)
    spider.position.set(b.x, y + b.y + 0.965, b.z)
    highlight.position.set(b.x + sin(b.angle) * 1.95, y + b.y + 2.55, b.z + cos(b.angle) * 1.95)
    spider.rotation.y = b.angle
    spider.userData.pose(b, t)
    pad.position.set(b.x, y + 0.063, b.z)
    pad.scale.setScalar(1 - b.y * 0.115)
  }
}
