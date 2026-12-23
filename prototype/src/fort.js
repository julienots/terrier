import * as T from 'three'
import { home, door, dist, clamp, floor, height, lake, move, yard } from './world.js'
import { hash } from './lands.js'
import { kinds, effect, redNight } from './plans.js'
import { ready, solidity, reachOf, lanes, best } from './base.js'
import { shape, heights, headAt, drawn, crown, ribbon, treasure } from './pieces.js'
import { Model, attach, resource } from './models.js'
import { outdoors } from './surfaces.js'
import { mouse } from './creatures.js'
import { bars } from './sagaview.js'
import { ease, sat, mix } from './rig.js'

const { sin, cos, PI, max, min, hypot, exp, abs, atan2, ceil } = Math
const TAU = PI * 2
const treasures = ['petal', 'pit', 'reed', 'metal', 'stone', 'glow', 'glass', 'sugar']
const pickup = (k) => (treasures.includes(k) ? treasure(k) : resource(['wood', 'fiber', 'grain', 'humus'].includes(k) ? k : 'wood', true))

export function makeFort(scene, clearing, glow, fx, shake, sound) {
  const skin = outdoors('camp'),
    o3 = new T.Object3D(),
    ball = new T.Sphere(),
    bar = bars(scene),
    group = new T.Group()
  scene.add(group)
  /* ---- one batch per drawing ---- */
  const batches = new Map()
  function batch(name, l, far) {
    const key = name + ':' + drawn(l) + (far ? ':far' : '')
    let b = batches.get(key)
    if (!b) batches.set(key, (b = { name, l, n: 0, size: 0, m: null }))
    return b
  }
  function put(name, l, far = false) {
    const b = batch(name, l, far)
    if (b.n >= b.size) {
      const size = max(4, b.size * 2),
        m = new T.InstancedMesh(shape(name, l, far), skin, size)
      m.frustumCulled = false
      m.castShadow = m.receiveShadow = true
      if (b.m) {
        m.instanceMatrix.array.set(b.m.instanceMatrix.array)
        group.remove(b.m)
        b.m.dispose()
      }
      group.add(m)
      b.m = m
      b.size = size
    }
    o3.updateMatrix()
    b.m.setMatrixAt(b.n++, o3.matrix)
  }
  const place = (x, y, z, a, s = 1, sy = s, tilt = 0, rx = 0) => {
    o3.position.set(x, y, z)
    o3.rotation.set(rx, a, tilt, 'YXZ')
    o3.scale.set(s, sy, s)
  }
  /* ---- lights ---- */
  const lights = Array.from({ length: 22 }, () => glow(group, 0, 0, 0, 1, 0xffc060))
  let lit = 0
  const light = (x, y, z, size) => {
    if (lit >= lights.length || size < 0.05) return
    lights[lit].position.set(x, y, z)
    lights[lit++].scale.setScalar(size)
  }
  const fires = [0, 1].map(() => attach(group, new T.PointLight(0xff9a40, 0, 11, 1.5)))
  /* ---- ghost of the piece being placed ---- */
  const wax = new T.MeshLambertMaterial({ color: 0x8fe07a, transparent: true, opacity: 0.62, emissive: 0x2c5a20 }),
    ghost = attach(group, new T.Mesh(shape('bench'), wax)),
    ghostHead = attach(ghost, new T.Mesh(shape('turretHead'), wax)),
    halo = attach(group, new T.Mesh(new T.RingGeometry(0.93, 1, 48).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: 0xc8ff9a, transparent: true, opacity: 0.8, depthWrite: false, depthTest: false })))
  halo.renderOrder = 7
  ghost.visible = halo.visible = false
  /* ---- the house that grows ---- */
  const house = clearing.getObjectByName('stump'),
    pennant = ribbon(1.15, 0.42)
  let tower = null,
    tier = 0,
    growing = 0
  function build(h) {
    if (tower) {
      house.remove(tower)
      tower.geometry.dispose()
    }
    tower = attach(house, crown(min(h, 24)))
    tower.material = house.material
    tower.add(pennant)
    pennant.position.set(...tower.userData.mast)
    tier = h
  }
  /* ---- bees, beams, bundles, flags ---- */
  const beeShape = new Model()
  beeShape.ball(0, 0, 0, 0.05, 0.05, 0.085, 0xe0a030, 0, 8)
  beeShape.ball(0, 0, -0.03, 0.053, 0.053, 0.02, 0x2a1810, 0, 8)
  beeShape.ball(0, 0, 0.07, 0.04, 0.04, 0.04, 0x2a1810, 0, 7)
  for (const s of [-1, 1]) beeShape.ball(s * 0.07, 0.05, 0, 0.075, 0.006, 0.035, 0xf4f0e0, s * 0.3, 7)
  const bees = attach(group, new T.InstancedMesh(beeShape.mesh().geometry, outdoors('prop'), 24))
  bees.frustumCulled = false
  const beams = Array.from({ length: 5 }, () => {
    const m = attach(group, new T.Mesh(new T.CylinderGeometry(0.09, 0.05, 1, 8, 1, true).rotateX(PI / 2).translate(0, 0, 0.5), new T.MeshBasicMaterial({ color: new T.Color(3.2, 2.5, 1.1), transparent: true, opacity: 0.75, blending: T.AdditiveBlending, depthWrite: false, fog: false })))
    m.frustumCulled = false
    m.visible = false
    return m
  })
  const bundleShape = new Model()
  bundleShape.ball(0, 0.34, 0, 0.42, 0.36, 0.38, 0xc4452a, 0, 14)
  bundleShape.ball(0, 0.68, 0, 0.13, 0.1, 0.13, 0xd9b06c, 0, 9)
  for (const s of [-1, 1]) bundleShape.ball(s * 0.2, 0.8, 0, 0.2, 0.09, 0.12, 0xd96a3c, s * 0.5, 9)
  for (let i = 0; i < 9; i++) bundleShape.ball(0.38 * sin(i * 2.4) * 0.92, 0.2 + 0.05 * (i % 5), 0.36 * cos(i * 2.4) * 0.92, 0.05, 0.05, 0.05, 0xf4e4c0, 0, 6)
  const bundles = Array.from({ length: 4 }, () => {
    const g = attach(group, new T.Group())
    g.add(bundleShape.mesh())
    glow(g, 0, 1.1, 0, 1.1)
    return g
  })
  const pole = new T.Group()
  pole.add(new T.Mesh(shape('flag'), skin))
  const colours = attach(pole, ribbon(1.0, 0.5, 0xe0a93c), 0.03, 1.75, 0)
  group.add(pole)
  const ribbons = Array.from({ length: 6 }, (_, i) => attach(group, ribbon(0.95, 0.4, [0xc4452a, 0x4d8790, 0xe0b04e][i % 3])))
  /* ---- mice ---- */
  const shed = { lancer: [], archer: [], shield: [], porter: [] },
    army = new Map(),
    crew = []
  const hire = (kind) => {
    const m = shed[kind].pop() || mouse(kind)
    scene.add(m)
    m.visible = true
    return m
  }
  const retire = (m) => {
    scene.remove(m)
    shed[m.userData.kind].push(m)
  }
  for (const k of ['lancer', 'archer', 'shield', 'porter', 'porter', 'porter']) {
    // Built during the loading screen, so that the first recruit does not stutter.
    const m = mouse(k)
    m.position.set(0, -60, 0)
    scene.add(m)
    shed[k].push(m)
  }
  const seen = new Map()
  let first = true,
    thud = null,
    beat = 0,
    clockWas = 0,
    horn = 0
  const known = { rev: -1, day: 0 }

  function pieces(g, p, clock, dt, night, frustum, max2) {
    for (const b of batches.values()) b.n = 0
    lit = 0
    let bee = 0,
      beam = 0,
      ribbonAt = 0,
      k = 0,
      flame = 0
    const items = g.base.items,
      reach = max2,
      sharp = max2 < 80 ? 8 : max2 < 110 ? 12 : 18
    const alive = new Set()
    for (const v of items) {
      alive.add(v.i)
      let s = seen.get(v.i)
      if (!s) {
        seen.set(v.i, (s = { yaw: v.a, kick: 0, w: v.w || 0, f: v.f || 0, b: v.b, l: v.l, h: v.h, show: 0, jolt: 0, x: v.x, z: v.z, y: height(v.x, v.z), pop: 0 }))
        if (!first) {
          sound('place', v)
          fx.dustRing(v.x, v.z, kinds[v.k].r, 14)
        }
      }
      if (s.x !== v.x || s.z !== v.z) {
        Object.assign(s, { x: v.x, z: v.z, y: height(v.x, v.z) })
        sound('place', v)
        fx.dustRing(v.x, v.z, kinds[v.k].r, 14)
      }
      const full = solidity(g, v),
        hurt = 1 - sat(v.h / full),
        far = dist(v, p)
      // What changed since the last picture tells what to play.
      if (s.b > 0 && !(v.b > 0)) {
        s.pop = 1
        sound('done', v)
        fx.gather(v.x, s.y + 1, v.z, null, 0xffd870, 14)
        fx.dustRing(v.x, v.z, kinds[v.k].r * 0.8, 16)
      }
      if ((v.f || 0) !== s.f) {
        s.jolt = 1
        s.show = 4
        if (far < 60) {
          for (let i = 0; i < 5; i++) fx.step(v.x, v.z, s.y + 0.5, 'soil', 1.4)
          sound('crack', v)
        }
      }
      if (v.h <= 0 && s.h > 0) {
        fx.burst(v.x, s.y + 0.8, v.z, 30)
        sound('ruin', v)
        if (far < 20) shake(0.35)
      }
      if (v.h > s.h + 1 && s.h > 0 && !(v.b > 0) && far < 60) s.show = 2
      s.f = v.f || 0
      s.b = v.b
      s.h = v.h
      s.jolt = max(0, s.jolt - dt * 4)
      s.pop = max(0, s.pop - dt * 2)
      s.show = max(0, s.show - dt)
      const total = v.b > 0 ? sat(1 - v.b / (3 + (v.k === 'wall' ? 1.6 : 5) * v.l)) : 1
      ball.center.set(v.x, s.y + 1.2, v.z)
      ball.radius = 3.4
      const inView = far < reach && (!frustum || frustum.intersectsSphere(ball))
      if (v.b > 0 && far < 40) {
        // The work site: poles, dust, taps.
        s.tap = (s.tap || 0) + dt
        if (s.tap > 0.55) {
          s.tap = 0
          s.jolt = 0.5
          sound('hammer', v)
          fx.step(v.x + (Math.random() - 0.5) * kinds[v.k].r, v.z + (Math.random() - 0.5) * kinds[v.k].r, s.y + 0.5, 'soil', 1.2)
        }
      }
      const H = heights[v.k]
      if (inView) {
        const ruin = v.h <= 0,
          fresh = v.l === 1 ? ease(total) : 0.75 + 0.25 * ease(total),
          bounce = 1 + 0.12 * sin(s.pop * PI) * s.pop,
          tilt = (hurt * 0.1 + s.jolt * 0.05 * sin(clock * 40)) * sin(v.i * 2.7) + (ruin ? 0.12 : 0),
          lean = (hurt * 0.1 + (ruin ? 0.1 : 0)) * cos(v.i * 4.1)
        const y = s.y - (v.b > 0 && v.l === 1 ? (1 - fresh) * H * 0.8 : 0)
        place(v.x, y - (ruin ? 0.12 : 0.02), v.z, v.a, bounce, (ruin ? 0.38 : 1) * (v.b > 0 && v.l > 1 ? fresh : 1) * bounce, tilt, lean)
        // A little slack around the limit, so that a piece never flickers between its two drawings.
        s.far = far > (s.far ? 0.92 : 1.05) * sharp
        put(v.k, v.l, s.far)
        if (v.b > 0) {
          const r = v.k === 'wall' ? 0.9 : kinds[v.k].r
          place(v.x, s.y, v.z, v.a, r * 1.08, (H * 0.85) / 1.25)
          if (v.k === 'wall') o3.scale.set(1.6, (H * 0.9) / 1.25, 0.5)
          put('scaffold', 1)
        }
        if (headAt[v.k] && !ruin && total > 0.6) {
          const top = y + headAt[v.k](v.l)
          let aim = v.a + 0.5 * sin(clock * 0.5 + v.i),
            pitch = 0
          const wait = effect[v.k](v.l).wait
          if ((v.w || 0) > s.w + 0.05) s.kick = 1
          s.w = v.w || 0
          if (night > 0.3 && v.t !== undefined && g.enemies.length) aim = v.t
          if (v.k === 'sling') {
            const back = sat((v.w || 0) / (wait || 1))
            pitch = s.kick > 0 ? mix(-0.72, 2.05, ease(sat((1 - s.kick) * 5))) : mix(-0.72, 2.05, back ** 0.7)
            s.kick = max(0, s.kick - dt * 3)
          } else s.kick = max(0, s.kick - dt * 5)
          if (v.k === 'lens') {
            const e = v.e && night > 0.2 && g.enemies.find((q) => q.id === v.e)
            if (e) {
              aim = atan2(e.x - v.x, e.z - v.z)
              const b = beams[beam++]
              if (b) {
                b.visible = true
                b.position.set(v.x, top + 0.85, v.z)
                const X = e.x,
                  Y = floor(e.x, e.z) + 0.7 * (e.big || 1),
                  Z = e.z
                b.lookAt(X, Y, Z)
                b.scale.set(1 + 0.3 * sin(clock * 37), 1 + 0.3 * sin(clock * 37), hypot(X - v.x, Y - top - 0.85, Z - v.z))
                light(X, Y, Z, 1.6 + 0.3 * sin(clock * 50))
                if (Math.random() < dt * 30) fx.embers(X, Y, Z)
              }
            }
          }
          const da = atan2(sin(aim - s.yaw), cos(aim - s.yaw))
          s.yaw += da * (1 - exp(-9 * dt))
          const back = v.k === 'turret' ? s.kick * 0.2 : 0
          place(v.x - sin(s.yaw) * back, top + (v.k === 'turret' ? 0 : 0), v.z - cos(s.yaw) * back, s.yaw, bounce, bounce, 0, v.k === 'sling' ? pitch : v.k === 'turret' ? -s.kick * 0.2 : 0)
          put(v.k + (v.k === 'sling' ? 'Arm' : 'Head'), v.l, s.far)
        }
        if (v.k === 'flag' && ribbonAt < ribbons.length) {
          const r = ribbons[ribbonAt++]
          r.visible = true
          r.position.set(v.x, y + 1.85, v.z)
          r.rotation.y = 0.9 + 0.25 * sin(clock * 0.4)
          r.userData.wave(clock + v.i)
        }
        if (ready(v) && far < 45) {
          if (v.k === 'lamp') {
            const L = min(v.l, 12),
              h = 1.75 + 0.05 * L - 0.48
            light(v.x + cos(v.a) * 0.56, y + h, v.z - sin(v.a) * 0.56, (0.7 + night * (2.4 + 0.1 * L)) * (0.9 + 0.1 * sin(clock * 5 + v.i)))
            if (night > 0.3 && Math.random() < dt * 5) fx.sparks.add(v.x + (Math.random() - 0.5) * 5, s.y + 0.4 + Math.random() * 2.4, v.z + (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 0.8, 0.2, (Math.random() - 0.5) * 0.8, 1.8, 0.09, 0xd8ff7a, { pull: 0 })
          }
          if (v.k === 'bulb') light(v.x + cos(v.a) * 0.32, y + 0.86, v.z - sin(v.a) * 0.32, 0.3 + night * 1.5)
          if (v.k === 'hearth' || (v.k === 'forge' && !v.o)) {
            const c = cos(v.a),
              q = sin(v.a),
              u = v.k === 'forge' ? -0.35 : 0,
              w = v.k === 'forge' ? 0.4 : 0,
              X = v.x + c * u + q * w,
              Z = v.z - q * u + c * w,
              Y = y + (v.k === 'forge' ? 0.35 : 0.3)
            if (far < 30) for (let i = Math.random() < dt * 34 ? 1 : 0; i > 0; i--) fx.sparks.add(X + (Math.random() - 0.5) * 0.5, Y, Z + (Math.random() - 0.5) * 0.5, 0, 1.1 + Math.random(), 0, 0.55, 0.34, [0xff8a28, 0xffc050, 0xff6418][(Math.random() * 3) | 0], { pull: -0.6, drag: 0.6, a: 0.5, grow: 0.25 })
            if (far < 30 && Math.random() < dt * 4) fx.dust.add(v.x + (v.k === 'forge' ? c * -0.3 - q * 0.22 : 0), y + (v.k === 'forge' ? 2.6 + 0.12 * min(12, v.l) : 1.3), v.z + (v.k === 'forge' ? q * 0.3 - c * 0.22 : 0), 0.15, 0.8, 0.1, 2.4, 0.4, 0x8a8480, { pull: -0.15, drag: 0.4, a: 0.22, grow: 2.6 })
            light(X, Y + 0.3, Z, (1.1 + night * 1.6) * (0.92 + 0.08 * sin(clock * 11 + v.i)))
            if (flame < fires.length) {
              const f = fires[flame++]
              f.position.set(X, Y + 0.8, Z + 0.2)
              f.intensity = (1 + night * 5) * (0.9 + 0.1 * sin(clock * 13) + 0.05 * sin(clock * 31))
            }
          }
          if (v.k === 'hive' && night < 0.4)
            for (let i = 0; i < 4 && bee < 24; i++) {
              const t = clock * (0.9 + 0.17 * i) + i * 1.7 + v.i,
                r = 0.95 + 0.5 * sin(t * 0.7 + i)
              place(v.x + sin(t * 1.6) * r, s.y + 1 + 0.45 * sin(t * 2.1 + i), v.z + cos(t * 1.6) * r, t * 1.6 + 1.57, 1.25)
              o3.updateMatrix()
              bees.setMatrixAt(bee++, o3.matrix)
            }
          if (v.k === 'barrack' || v.k === 'nest' || v.k === 'store') light(v.x + sin(v.a) * 1.2, y + 0.8, v.z + cos(v.a) * 1.2, night * 1.0)
        }
        // A wounded piece smokes.
        if (hurt > 0.5 && far < 40 && Math.random() < dt * (ruin ? 5 : 2)) fx.dust.add(v.x + (Math.random() - 0.5), s.y + (ruin ? 0.5 : H * 0.6), v.z + (Math.random() - 0.5), 0.1, 0.9, 0.1, 2.2, 0.35, 0x4a4240, { pull: -0.15, drag: 0.5, a: 0.32, grow: 2.4 })
      }
      const share = v.b > 0 ? total : v.h / full
      if ((s.show > 0 || v.b > 0) && far < 26 && k < 12) bar(v.x, s.y + H + 0.35, v.z, v.k === 'wall' ? 1 : 1.4, max(0, share), k++)
    }
    for (const id of seen.keys())
      if (!alive.has(id)) {
        const s = seen.get(id)
        fx.dustRing(s.x, s.z, 0.8, 16)
        sound('ruin', s)
        seen.delete(id)
      }
    for (; k < 12; k++) bar(0, 0, 0, 1, null, k)
    bees.count = bee
    bees.visible = bee > 0
    if (bee) bees.instanceMatrix.needsUpdate = true
    for (; beam < beams.length; beam++) beams[beam].visible = false
    for (; ribbonAt < ribbons.length; ribbonAt++) ribbons[ribbonAt].visible = false
    for (; flame < fires.length; flame++) fires[flame].intensity = 0
    // The edge of the camp.
    const R = reachOf(g),
      n = Math.round((R * TAU) / 3.1)
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n,
        x = home.x + sin(a) * R,
        z = home.z + cos(a) * R
      if (lake(x, z) < 8.6 || hypot(x - p.x, z - p.z) > 34) continue
      place(x, height(x, z), z, a + i, 1)
      put('peg', 1)
    }
    lights.forEach((s, i) => (s.visible = i < lit))
    for (const b of batches.values()) {
      if (!b.m) continue
      b.m.count = b.n
      b.m.visible = b.n > 0
      if (b.n) b.m.instanceMatrix.needsUpdate = true
    }
  }
  function soldiers(g, p, clock, dt) {
    const live = new Set()
    for (const t of g.base.guards) {
      live.add(t.i)
      let m = army.get(t.i)
      if (!m || m.userData.kind !== t.k) {
        if (m) retire(m)
        army.set(t.i, (m = hire(t.k)))
      }
      m.visible = dist(t, p) < 60
      if (!m.visible) continue
      m.position.set(t.x, floor(t.x, t.z), t.z)
      m.userData.animate(t, clock, dt)
    }
    for (const [id, m] of army)
      if (!live.has(id)) {
        retire(m)
        army.delete(id)
      }
  }
  /* Porters live on each phone: they only show what the numbers already say. */
  function porters(g, p, clock, dt, night) {
    const list = [],
      den = g.base.items.find((v) => v.k === 'nest' && ready(v))
    if (den && dist(p, home) < 75)
      for (const [k, n] of Object.entries(g.base.jobs)) for (let i = 0; i < n && list.length < 8; i++) list.push(k)
    while (crew.length > list.length) retire(crew.pop().m)
    while (crew.length < list.length) crew.push({ m: hire('porter'), x: NaN, z: 0, a: 0, step: 0, wait: Math.random() * 3, stuck: 0, side: 1, i: crew.length * 7, bag: null, load: null })
    crew.forEach((c, i) => {
      const job = list[i]
      if (Number.isNaN(c.x)) {
        c.x = den.x + sin(den.a) * 1.9
        c.z = den.z + cos(den.a) * 1.9
      }
      if (c.job !== job) {
        c.job = job
        c.step = 0
        if (c.bag) c.m.userData.pack.remove(c.bag)
        c.bag = null
        if (job !== 'mend') {
          c.bag = pickup(job)
          c.bag.scale.setScalar(0.46)
          c.bag.position.set(0, 0.42, -0.26)
          c.bag.rotation.set(0.35, 0, 0)
          c.m.userData.pack.add(c.bag)
        }
        c.goal = null
      }
      const inside = night > 0.55 || g.time > 640
      c.m.visible = !(inside && c.home)
      let speed = 0
      const drop = g.base.items.find((v) => v.k === 'store' && ready(v)) || den
      if (!c.goal) {
        const a = hash(i, c.i, 17) * TAU,
          r = reachOf(g) + 4 + 4 * hash(c.i, i, 5)
        const worst = job === 'mend' && g.base.items.filter((v) => v.b > 0 || v.h < solidity(g, v) * 0.98)
        const any = worst && (worst[i % max(1, worst.length)] || g.base.items[(c.i * 5 + i) % max(1, g.base.items.length)])
        c.i++
        if (inside) c.goal = { x: den.x, z: den.z, r: kinds.nest.r + 0.7, den: true }
        else if (job === 'mend') c.goal = { x: any.x, z: any.z, r: kinds[any.k].r + 0.75, act: 'hammer' }
        else if (c.step === 0) c.goal = { x: home.x + sin(a) * r, z: home.z + cos(a) * r, r: 0.7, act: 'pick' }
        else c.goal = { x: drop.x, z: drop.z, r: kinds[drop.k].r + 0.7, act: 'drop' }
        c.time = 0
      }
      if (inside && !c.goal.den) c.goal = null
      if (!inside && c.home) {
        c.home = false
        c.goal = null
      }
      const q = c.goal
      let hit = 0
      if (q) {
        const d = hypot(q.x - c.x, q.z - c.z)
        c.time += dt
        if (d < q.r || c.time > 32) {
          if (q.den) c.home = true
          c.wait += dt
          c.a = atan2(q.x - c.x, q.z - c.z)
          if (q.act === 'hammer' || q.act === 'pick') hit = 0.9 - (c.wait % 0.9)
          if (c.wait > (q.act === 'drop' ? 0.8 : 3.4) && !q.den) {
            c.wait = 0
            c.step = q.act === 'pick' ? 1 : 0
            c.goal = null
          }
        } else {
          speed = c.step ? 2.7 : 3.5
          let a = atan2(q.x - c.x, q.z - c.z)
          if (c.stuck > 0) {
            c.stuck -= dt
            a += c.side * 1.35
          }
          c.a = a
          const x = c.x,
            z = c.z
          move(c, sin(a) * speed * dt, cos(a) * speed * dt)
          if (hypot(c.x - x, c.z - z) < speed * dt * 0.45 && c.stuck <= 0) {
            c.stuck = 0.7 + Math.random() * 0.6
            c.side = Math.random() < 0.25 ? -c.side : c.side
          }
        }
      }
      if (c.bag) c.bag.visible = c.step === 1
      if (!c.m.visible || dist(c, p) > 50) {
        c.m.visible = false
        return
      }
      c.m.position.set(c.x, floor(c.x, c.z), c.z)
      c.m.userData.animate({ i: c.i * 0 + i * 3.1, x: c.x, z: c.z, a: c.a, s: speed ? 'run' : 'idle', c: hit, full: c.step === 1 }, clock, dt)
    })
  }
  const api = {
    // Set by the menu while a piece is being placed: { k, l, x, z, a, ok }
    plan: null,
    // The piece whose sheet can be opened.
    near: null,
    update(g, p, clock, dt, night, frustum, reach) {
      const away = dist(p, home)
      group.visible = away < 130
      if (g.base.heart !== tier) {
        const grew = tier && g.base.heart === tier + 1 && !first
        build(g.base.heart)
        if (grew) {
          growing = 1
          sound('grow', home)
          shake(0.7)
          for (let i = 0; i < 4; i++) fx.dustRing(home.x, home.z, 3 + i * 1.4, 26)
        }
      }
      if (growing > 0) {
        growing = max(0, growing - dt / 2.6)
        const u = 1 - growing
        house.scale.y = 1 - 0.1 * (1 - ease(sat(u * 1.6))) + 0.03 * sin(u * 20) * growing
        if (Math.random() < dt * 60) {
          const a = Math.random() * TAU
          fx.sparks.add(home.x + sin(a) * 3.4, Math.random() * 9, home.z + cos(a) * 3.4, 0, 2.4, 0, 1.5, 0.2, 0xffd870, { pull: -0.3 })
        }
      } else house.scale.y = 1
      pennant.userData.wave(clock, 1)
      const [cx, cy, cz] = tower.userData.chimney
      if (away < 60 && house.visible && Math.random() < dt * 5) fx.dust.add(house.position.x + cx, cy, cz, 0.2, 0.9, 0.12, 3.2, 0.4, 0xa09890, { pull: -0.12, drag: 0.3, a: 0.2, grow: 3 })
      if (group.visible) {
        pieces(g, p, clock, dt, night, frustum, reach)
        soldiers(g, p, clock, dt)
      } else for (const m of army.values()) m.visible = false
      porters(g, p, clock, dt, night)
      first = false
      // Blows on the bark shake the whole house.
      const n = g.base.thud || 0
      if (thud !== null && n !== thud && away < 60) {
        shake(0.3)
        sound('thud', home)
        for (let i = 0; i < 6; i++) fx.step(home.x + (Math.random() - 0.5) * 6, home.z + 3.2, 1 + Math.random() * 2, 'soil', 1.5)
      }
      thud = n
      // Red breath on the side from which the night will come.
      if (g.time > 600 && !g.base.rest && away < 80)
        for (const a of lanes(g)) {
          if (Math.random() > dt * 26) continue
          const r = reachOf(g) + 9 + Math.random() * 3,
            o = a + (Math.random() - 0.5) * 0.36,
            x = home.x + sin(o) * r,
            z = home.z + cos(o) * r
          fx.sparks.add(x, floor(x, z) + 0.2, z, 0, 1.3 + Math.random(), 0, 2.2, 0.16, redNight(g.day) ? 0xff3018 : 0xff7a30, { pull: -0.25 })
        }
      bundles.forEach((m, i) => {
        const d = g.base.drops[i]
        m.visible = !!d && dist(d, p) < 90
        if (!m.visible) return
        m.position.set(d.x, floor(d.x, d.z) + 0.06 * abs(sin(clock * 2)), d.z)
        m.rotation.y = clock * 0.6
      })
      pole.visible = g.base.guards.length > 0 && g.base.follow < 0 && group.visible
      if (pole.visible) {
        pole.position.set(g.base.flag.x, floor(g.base.flag.x, g.base.flag.z), g.base.flag.z)
        colours.rotation.y = 0.8 + 0.25 * sin(clock * 0.4)
        colours.userData.wave(clock)
      }
      /* ---- the drawing under the paw ---- */
      const s = api.plan
      ghost.visible = !!s
      const mark = s || api.near
      halo.visible = !!mark
      if (mark) {
        const r = kinds[mark.k].r + 0.15,
          y = height(mark.x, mark.z)
        halo.position.set(mark.x, y + 0.14, mark.z)
        halo.scale.set(mark.k === 'wall' ? 1.75 : r, 1, mark.k === 'wall' ? 0.5 : r)
        halo.rotation.y = mark.a
        halo.material.color.setHex(s ? (s.ok ? 0xb8ff8a : 0xff5a38) : 0xffe6a0)
        halo.material.opacity = s ? 0.85 : 0.4 + 0.2 * sin(clock * 4)
      }
      if (s) {
        ghost.geometry = shape(s.k, s.l)
        ghost.position.set(s.x, height(s.x, s.z) + 0.03 * sin(clock * 5), s.z)
        ghost.rotation.y = s.a
        const head = headAt[s.k]
        ghostHead.visible = !!head
        if (head) {
          ghostHead.geometry = shape(s.k + (s.k === 'sling' ? 'Arm' : 'Head'), s.l)
          ghostHead.position.y = head(s.l)
          ghostHead.rotation.x = s.k === 'sling' ? -0.72 : 0
        }
        wax.color.setHex(s.ok ? 0x9be884 : 0xf0583a)
        wax.emissive.setHex(s.ok ? 0x2c5a20 : 0x6a1408)
      }
      if (g.time >= 600 && horn < 600 && g.time - horn < 5 && !g.base.rest) sound('horn', { red: redNight(g.day) })
      horn = g.time
    },
    get tier() {
      return tier
    },
  }
  return api
}
