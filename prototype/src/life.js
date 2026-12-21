import * as T from 'three'
import { Model, TAU, attach } from './models.js'
import { rng, dist, lake, floor, outposts, sites } from './world.js'
const { sin, cos } = Math

function butterfly(color) {
  const b = new Model()
  b.ball(0, 0, 0, 0.038, 0.041, 0.19, 0x331823)
  for (const s of [-1, 1]) b.rod([0, 0, 0.14], [0.067 * s, 0.08, 0.24], 0.009, 0.003, 0x27131a)
  const insect = b.mesh(false)
  for (const s of [-1, 1]) {
    const wing = new Model()
    for (const [x, z, r] of [
      [0.218, 0.105, 0.23],
      [0.166, -0.109, 0.16],
    ]) {
      wing.ball(s * x, 0, z, r, 0.021, r * 0.68, 0x291e28, 0, 12)
      wing.ball(s * x * 0.92, 0.006, z, r * 0.84, 0.026, r * 0.55, color, 0, 10)
      for (let j = 0; j < 4; j++) {
        const a = j * 0.57 - 0.8
        wing.ball(
          (x + r * 0.84 * cos(a)) * s,
          0.016,
          z + r * 0.59 * sin(a),
          0.018,
          0.012,
          0.016,
          0xfff6cd,
        )
      }
    }
    wing.rod([0, 0.018, 0], [0.39 * s, 0.027, 0.18], 0.012, 0.004, 0x5b3125)
    insect.add(wing.mesh(false))
  }
  return insect
}
function carrier() {
  const m = new Model()
  m.ball(0, 0.18, 0, 0.23, 0.19, 0.29, 0x34212c)
  for (const side of [-1, 1]) {
    m.ball(0.104 * side, 0.258, -0.037, 0.139, 0.166, 0.26, 0xdb3c1b)
    for (let i = 0; i < 3; i++)
      m.ball(side * (0.175 - i * 0.027), 0.389, -0.164 + i * 0.117, 0.045, 0.025, 0.038, 0x211825)
    m.ball(side * 0.089, 0.238, 0.244, 0.036, 0.04, 0.04, 0xf5ebca)
  }
  const bug = m.mesh(false)
  for (let i = 0; i < 6; i++) {
    const leg = new Model(),
      s = i < 3 ? -1 : 1
    leg.rod([0, 0, 0], [s * 0.156, -0.066, 0], 0.025, 0.022, 0x32242e)
    leg.rod([s * 0.156, -0.066, 0], [s * 0.214, -0.149, 0], 0.023, 0.015, 0x211622)
    attach(bug, leg.mesh(false), s * 0.13, 0.15, (1 - (i % 3)) * 0.149)
  }
  return bug
}
function particles(scene) {
  // One instanced draw call for the leaves and for both players' footfalls.
  const leaf = new T.InstancedMesh(new T.OctahedronGeometry(1), new T.MeshLambertMaterial(), 66)
  leaf.frustumCulled = false
  scene.add(leaf)
  const rand = rng(6132)
  const pieces = Array.from({ length: 42 }, () => [rand() * 34, rand() * 34, rand() * 14, rand() * 7])
  const temp = new T.Object3D(),
    color = new T.Color()
  const traces = [[], []]
  const last = [-1, -1],
    air = [false, false]
  return (g, p, t) => {
    let n = 0
    const put = (c) => {
      temp.updateMatrix()
      leaf.setMatrixAt(n, temp.matrix)
      leaf.setColorAt(n++, color.setHex(c))
    }
    const wrap = (v) => v - 34 * Math.floor((v + 17) / 34)
    for (const [u, v, h, a] of pieces) {
      const x = p.x + wrap(u + 0.83 * t + sin(t * 0.93 + a) - p.x),
        z = p.z + wrap(v + sin(a + t * 1.6) + t * 0.26 - p.z)
      const y = (h + 14 - ((t * (0.79 + 0.039 * a)) % 14)) % 14
      temp.position.set(x, floor(x, z) + y, z)
      temp.rotation.set(sin(t * 3 + a) * 1.1, t * 1.8 + a, 0.64 * cos(t * 2.7 + a))
      temp.scale.set(0.13, 0.012, 0.067).multiplyScalar(Math.min(y * 2, 1))
      put(a < 2 ? 0xaaba45 : a < 4 ? 0xf9b543 : 0xbb6330)
    }
    g.players.forEach((v, id) => {
      if (id && !g.duo) return
      const step = Math.floor(v.steps / Math.PI)
      const wet = lake(v.x, v.z) < 8
      if (!g.boat.crew.includes(id) && !v.y && (air[id] || (step !== last[id] && v.speed > 1.3))) {
        for (let i = 0; i < (air[id] ? 9 : 3); i++)
          traces[id].push({
            x: v.x,
            y: floor(v.x, v.z) + 0.05,
            z: v.z,
            t,
            wet,
            a: rand() * TAU,
            h: 1.04 + rand() * (wet ? 2.36 : 1.04),
          })
      }
      last[id] = step
      air[id] = v.y > 0.08
      traces[id] = traces[id].filter((e) => t - e.t < 0.44).slice(-12)
      for (const q of traces[id]) {
        const d = t - q.t,
          y = q.y + d * (q.h - 6.2 * d)
        if (y < q.y - 0.04) continue
        temp.position.set(q.x + sin(q.a) * d, y, q.z + cos(q.a) * d)
        temp.rotation.set(d * 14, q.a, d * 3)
        temp.scale.set(0.048, 0.036, 0.071).multiplyScalar(1 - d / 0.46)
        put(q.wet ? 0xadebf3 : 0xde9d56)
      }
    })
    leaf.count = n
    leaf.instanceMatrix.needsUpdate = true
    leaf.instanceColor.needsUpdate = true
  }
}

export function wildlife(scene, glow) {
  const templates = [0xff8a1f, 0x67cdf6, 0xffde60].map(butterfly)
  const patches = [{ x: 2, z: 5 }, { x: -6, z: 5 }, ...sites, ...outposts]
  const swarm = patches.flatMap((v, i) =>
    Array.from({ length: i === 10 ? 8 : 3 }, (_, j) => {
      const insect = attach(scene, templates[(j + i) % 3].clone())
      const light = glow(scene, 0, 0, 0, 0.43)
      return { v, insect, light, a: i * 1.32 + j * 2.153 }
    }),
  )
  const courier = carrier()
  const bugs = [-1, 1].map((side) => ({ side, bug: attach(scene, courier.clone()) }))
  const drift = particles(scene)
  return (g, p, t, night) => {
    drift(g, p, t)
    for (const { v, insect, light, a } of swarm) {
      const nearby = dist(v, p) < 21
      light.visible = nearby && night > 0.4
      insect.visible = nearby && !light.visible
      if (!nearby) continue
      const u = t * 0.62 + a,
        r = 2.25 + sin(a + 0.54 * t) * 0.91
      const x = v.x + sin(u) * r,
        z = v.z + cos(u) * r
      const height =
        1.28 + 0.56 * sin(1.58 * t + a) + 0.18 * sin(4 * t + a) + Math.max(0, 1.81 - dist({ x, z }, p))
      insect.position.set(x, floor(x, z) + height, z)
      if (light.visible) {
        light.position.copy(insect.position)
        light.scale.setScalar(0.45 + 0.28 * sin(t * 3.1 + a))
      } else {
        insect.rotation.set(-0.2 * cos(t * 1.58 + a), u + Math.PI / 2, 0.19 * cos(t * 2 + a))
        const flap = 0.36 + 0.86 * sin(t * 20 + a)
        insect.children[0].rotation.z = -flap
        insect.children[1].rotation.z = flap
      }
    }
    for (const { side, bug } of bugs) {
      bug.visible = Math.hypot(p.x, p.z) < 21
      if (!bug.visible) continue
      const a = t * 0.72 + side
      bug.position.set(-3 + side * (2.5 + 1.3 * sin(a)), 0.012 + 0.013 * sin(t * 14), 6 + 2.25 * cos(a))
      bug.position.y += floor(bug.position.x, bug.position.z)
      bug.rotation.y = Math.atan2(side * 1.3 * cos(a), -2.25 * sin(a))
      for (const [j, l] of bug.children.entries()) l.rotation.y = 0.54 * sin(t * 14 + j * Math.PI)
    }
  }
}
