import * as T from 'three'
import { air, setAir } from './air.js'
import { ready, progress } from './assets.js'
import { outdoors } from './surfaces.js'
import { makeGround, field } from './ground.js'
import { makeGrass } from './grass.js'
import { makeTrees } from './trees.js'
import { makeWater, wakes } from './water.js'
import { makeSky } from './sky.js'
import { makePost } from './post.js'
import { makeScenery, launcherMaterial } from './scenery.js'
import { makeSagaView } from './sagaview.js'
import { makeFx } from './fx.js'
import { makeFort } from './fort.js'
import { makePortraits } from './portrait.js'
import { treasure } from './pieces.js'
import { fox } from './fox.js'
import { mount, saddle } from './creatures.js'
import { outerGarden } from './landscape.js'
import { wildlife } from './life.js'
import { adventure } from './adventure.js'
import { garden } from './garden.js'
import { vec, attach, button, resource } from './models.js'
import { cover, make } from './cover.js'
import { lands, landWeights, landAt } from './lands.js'
import {
  loot,
  forage,
  sites,
  nearest,
  outposts,
  dist,
  height,
  floor,
  soak,
  lake,
  available,
  solids,
  obstacles,
  landmarks,
  clamp,
  treasures,
  yard,
} from './world.js'
const { sin, cos, PI, max, min, hypot, exp, abs } = Math
function glowTexture() {
  const el = document.createElement('canvas')
  el.width = el.height = 64
  const c = el.getContext('2d'),
    g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
  for (const [a, b] of [
    [0, 1],
    [0.12, 0.91],
    [0.27, 0.46],
    [0.55, 0.18],
    [1, 0],
  ])
    g.addColorStop(a, 'rgba(255,255,255,' + b + ')')
  c.fillStyle = g
  c.fillRect(0, 0, 64, 64)
  return new T.CanvasTexture(el)
}
// Lift and gain of each land, on top of the hour of the day.
const grades = [
  [[0.012, 0.006, -0.006], [1.05, 1.01, 0.92], 1.12],
  [[0.014, 0.002, -0.002], [1.06, 0.99, 0.92], 1.12],
  [[-0.004, 0.006, 0.012], [0.96, 1.01, 1.04], 1.08],
  [[0.01, 0.006, 0.0], [1.03, 1.0, 0.95], 1.0],
  [[0.0, 0.004, 0.012], [0.98, 1.0, 1.04], 1.0],
  [[0.002, 0.006, 0.02], [0.92, 1.0, 1.1], 1.14],
  [[0.016, 0.008, 0.0], [1.06, 1.01, 0.93], 1.08],
  [[0.012, 0.004, 0.008], [1.05, 0.99, 0.96], 1.05],
]
export async function makeView(canvas, tell = async () => {}) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false })
  const gl = renderer.getContext(),
    info = gl.getExtension('WEBGL_debug_renderer_info')
  const soft = !!(info && /swiftshader|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)))
  const low = soft || matchMedia('(pointer:coarse)').matches
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 1, 0.12, 900),
    map = glowTexture()
  renderer.info.autoReset = true
  renderer.toneMapping = T.NoToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  let quality = soft ? 0 : low ? 1 : 2
  try {
    const saved = localStorage.getItem('terrier.graphics')
    if (['0', '1', '2'].includes(saved)) quality = Number(saved)
  } catch {}
  const sky = makeSky(scene)
  const sun = sky.light
  sun.castShadow = true
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.035
  Object.assign(sun.shadow.camera, { near: 1, far: 150 })
  const halos = new Map()
  const glow = (group, x, y, z, size, colour = 0xffd070) => {
    if (!halos.has(colour)) halos.set(colour, new T.SpriteMaterial({ map, color: colour, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false, opacity: 0.6 }))
    const s = attach(group, new T.Sprite(halos.get(colour)), x, y, z)
    s.scale.setScalar(size)
    s.renderOrder = 6
    return s
  }
  await tell(0.5)
  const post = makePost(renderer, scene, camera),
    ground = makeGround(scene, low),
    grass = makeGrass(scene)
  await tell(0.56)
  const trees = makeTrees(scene, low),
    water = makeWater(scene),
    fx = makeFx(scene, low)
  await tell(0.62)
  let trauma = 0
  const shake = (v) => (trauma = min(1, trauma + v))
  let listen = null
  const scenery = makeScenery(scene, glow, low)
  await tell(0.7)
  const saga = makeSagaView(scene, fx, shake, (...a) => listen?.(...a))
  await tell(0.76)
  saga.setFlowerMaterial(launcherMaterial())

  /* ---- the first clearing, kept in one group that sleeps when it is far ---- */
  const clearing = new T.Group()
  scene.add(clearing)
  const updateGarden = garden(clearing),
    house = clearing.getObjectByName('stump'),
    screens = ['thimble', 'carrot', 'saucer'].map((name) => clearing.getObjectByName(name))
  const updateOutposts = outerGarden(clearing, glow),
    updateWildlife = wildlife(clearing, glow)
  await tell(0.82)
  const fort = makeFort(scene, clearing, glow, fx, shake, (...a) => listen?.(...a))
  const avatars = [fox(false), fox(true)],
    rides = [mount(0xffffff), mount(0xb8a8ff)]
  avatars.forEach((a) => scene.add(a, a.userData.arc))
  rides.forEach((r) => scene.add(r.root))
  const shadowMat = new T.MeshBasicMaterial({ transparent: true, map, color: 0x120a05, opacity: 0.6, depthWrite: false })
  function shadow(r) {
    const disc = new T.Mesh(new T.PlaneGeometry(r, r), shadowMat)
    disc.rotation.x = -PI * 0.5
    clearing.add(disc)
    return disc
  }
  const disk = attach(clearing, button())
  const updateQuest = adventure(clearing, avatars, glow, shadow)
  const windows = [
    [-4.25, 1.97, 3.8],
    [-1.75, 1.97, 3.8],
    [-3, 4.71, 3.24],
    [-1.04, 2.17, 2.84],
    [-4.85, 2.6, 2.84],
  ].map((p) => glow(clearing, ...p, 1.24))
  const lamp = attach(scene, new T.PointLight(0xffbf6a, 0, 9, 1.4))
  /* ---- things to gather ---- */
  const painted = outdoors('prop')
  const piles = Object.fromEntries(
    ['humus', 'wood', 'fiber', 'grain', ...treasures].map((type) => {
      const m = new T.InstancedMesh((treasures.includes(type) ? treasure(type) : resource(type, low)).geometry, painted, 48)
      m.frustumCulled = false
      m.castShadow = m.receiveShadow = true
      scene.add(m)
      return [type, m]
    }),
  )
  const glints = Array.from({ length: 14 }, () => glow(scene, 0, 0, 0, 0.5, 0xffe9a0))
  const gems = sites.map(({ x, z, color }) => {
    const g = attach(clearing, new T.Group(), x, height(x, z) + 1.55, z)
    glow(g, 0, 0, 0, 1.83)
    g.add(new T.Mesh(new T.OctahedronGeometry(0.265), new T.MeshBasicMaterial({ color, fog: false })))
    g.add(new T.Mesh(new T.TorusGeometry(0.44, 0.033, 6, 25), new T.MeshBasicMaterial({ color: 0xffea99, fog: false })))
    return g
  })
  const missiles = Array.from({ length: 26 }, () => glow(scene, 0, 0, 0, 0.61, 0xffb850))
  const boulders = new T.InstancedMesh(new T.SphereGeometry(0.27, 10, 7).scale(1.2, 0.85, 0.85), new T.MeshLambertMaterial({ color: 0x9a5a34 }), 8)
  boulders.frustumCulled = false
  boulders.castShadow = true
  scene.add(boulders)
  const flying = new Map()
  // Seeds fly straight, darts straighter, fruit stones take the long way over the walls.
  function shots(g) {
    let n = 0
    const live = new Set()
    missiles.forEach((m, i) => {
      const a = g.arrows[i]
      m.visible = !!a && a.k !== 2
      if (!a) return
      const full = a.k === 2 ? 0.6 : 0.24,
        w = clamp(a.t / full, 0, 1),
        x = a.x * w + a.tx * (1 - w),
        z = a.z * w + a.tz * (1 - w),
        start = a.k === 2 ? 1.9 : a.k === 1 ? 1.2 : a.high ? 1.1 : 0.1,
        y = floor(x, z) + 0.7 + w * start + (a.k === 2 ? 4.2 : 0.4) * sin(w * PI)
      const key = a.x + ':' + a.z + ':' + a.tx + ':' + a.tz
      live.add(key)
      if (!flying.has(key)) {
        listen?.(a.k === 2 ? 'launch' : a.k ? 'shot' : 'seed', { x: a.x, z: a.z })
        if (a.k === 1) fx.sparks.add(a.x + (a.tx - a.x) * 0.1, floor(a.x, a.z) + 2.2, a.z + (a.tz - a.z) * 0.1, 0, 0, 0, 0.12, 0.8, 0xffd080, { pull: 0 })
      }
      flying.set(key, a.k === 2 ? { x: a.tx, z: a.tz } : null)
      if (a.k === 2) {
        if (n < 8) {
          o3.position.set(x, y, z)
          o3.rotation.set(clock * 9, i, clock * 7)
          o3.scale.setScalar(1)
          o3.updateMatrix()
          boulders.setMatrixAt(n++, o3.matrix)
        }
        return
      }
      m.position.set(x, y, z)
      m.scale.setScalar(a.k === 3 ? 0.3 : 0.55)
      fx.sparks.add(x, y, z, 0, 0.4, 0, 0.3, a.k === 3 ? 0.06 : 0.11, a.k === 3 ? 0xf0e2c0 : 0xffa040, { pull: 0 })
    })
    for (const [key, at] of flying)
      if (!live.has(key)) {
        if (at) {
          fx.dustRing(at.x, at.z, 0.7, 20)
          fx.burst(at.x, floor(at.x, at.z) + 0.3, at.z, 12)
          listen?.('boom', at)
          if (dist(at, g.players[0]) < 40) shake(0.18)
        }
        flying.delete(key)
      }
    boulders.count = n
    boulders.visible = n > 0
    if (n) boulders.instanceMatrix.needsUpdate = true
  }

  /* ---- picture size ---- */
  let scale = 1,
    slow = 0,
    quick = 0,
    frame = 16
  const size = [0, 0]
  function resize() {
    const w = innerWidth,
      h = innerHeight,
      budget = [soft ? 330000 : 520000, 950000, 2300000][quality] * scale * scale
    const ratio = min([1.2, 1.6, 2][quality], devicePixelRatio, Math.sqrt(budget / (w * h)))
    renderer.setPixelRatio(ratio)
    renderer.setSize(w, h, false)
    size[0] = Math.floor(w * ratio)
    size[1] = Math.floor(h * ratio)
    post.resize(size[0], size[1], quality)
    camera.aspect = w / h
    camera.fov = w < h ? 62 : 48
    camera.updateProjectionMatrix()
    fx.resize(size[1], camera.fov)
  }
  function setQuality(index) {
    quality = index
    scale = 1
    try {
      localStorage.setItem('terrier.graphics', String(index))
    } catch {}
    dress()
    resize()
  }
  let half = 26
  function dress() {
    const wide = [1024, 1536, 2048][quality]
    half = [17, 22, 28][quality]
    if (sun.shadow.mapSize.x !== wide) {
      sun.shadow.map?.dispose()
      sun.shadow.map = null
      sun.shadow.mapSize.setScalar(wide)
    }
    Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half })
    sun.shadow.camera.updateProjectionMatrix()
    avatars.forEach((a) => a.userData.setDetail([6, 11, 16][quality]))
  }
  dress()
  resize()
  addEventListener('resize', resize)
  // Hold the frame rate: give up a few pixels before giving up smooth motion.
  function pace(dt) {
    if (soft || dt <= 0 || dt > 0.2) return
    frame += (dt * 1000 - frame) * 0.04
    slow = frame > 20.5 ? slow + dt : 0
    quick = frame < 17.4 ? quick + dt : 0
    if (slow > 1.6 && scale > 0.62) {
      scale = max(0.62, scale - 0.1)
      slow = 0
      resize()
    } else if (quick > 9 && scale < 1) {
      scale = min(1, scale + 0.05)
      quick = 0
      resize()
    }
  }

  await tell(0.88)
  let clock = 0,
    lift = 0,
    flight = 0,
    combat = 0,
    overhead = 0,
    vista = 0,
    fast = 0,
    grounded = 0,
    dip = 0,
    hurt = 0,
    reachNow = 5.6,
    settled = null,
    paving = ''
  const eyeAt = vec(0, 0, 0),
    lead = vec(0, 0, 0),
    frustum = new T.Frustum(),
    pv = new T.Matrix4(),
    look = vec(0, 0, 0),
    near = [],
    o3 = new T.Object3D(),
    w8 = new Float64Array(8),
    tone = make()
  const memory = [{}, {}]
  function surface(x, z) {
    if (soak(x, z) > 0.05) return 'water'
    const h = height(x, z)
    if (floor(x, z) > h + 0.4) return 'wood'
    const c = cover(x, z, h, 0.2, tone)
    if (c.d > 0.45) return 'sand'
    if (c.r > 0.5) return 'stone'
    if (c.l > 0.45) return 'leaves'
    return c.dense > 0.5 ? 'grass' : 'soil'
  }
  avatars.forEach((a, i) => {
    a.userData.onStep = (foot, x, z) => {
      const kind = surface(x, z)
      const m = memory[i]
      fx.step(x, z, floor(x, z), kind, 0.5 + (m.speed || 0) * 0.13)
      listen?.('step', kind, i, m.speed || 0)
    }
  })
  avatars.forEach((m, i) => {
    m.userData.onCue = (name) => {
      const { x, z } = m.position,
        y = floor(x, z),
        kind = surface(x, z)
      if (name === 'skid') for (let k = 0; k < 5; k++) fx.step(x + Math.random() * 0.5 - 0.25, z + Math.random() * 0.5 - 0.25, y, kind, 1.3)
      if (name === 'shake') for (let k = 0; k < 12; k++) fx.step(x + Math.random() - 0.5, z + Math.random() - 0.5, y + 0.3 + Math.random() * 1.2, 'water', 1.4)
      listen?.(name, kind, i, 1)
    }
  })
  // The foxes answer what happens around them.
  const story = { freed: null }
  function react(g) {
    const s = g.saga,
      now = { freed: s.freed.filter(Boolean).length, ended: !!s.ended, camps: s.camps.filter(Boolean).length, lights: Object.values(g.lights).filter(Boolean).length, ping: g.ping ? g.ping.t : 0 }
    // A guest receives a new object for each frame: only a leap in time means another game.
    const was = story.freed === null || abs(g.time - story.time) > 3 ? now : { ...story }
    Object.assign(story, now, { time: g.time })
    avatars.forEach((m, i) => {
      if (!m.visible) return
      const p = g.players[i],
        o = memory[i],
        play = m.userData.play
      const land = Math.hypot(p.x, p.z) > 90 ? landAt(p.x, p.z)?.id : undefined
      const calm = p.speed < 0.6 && !g.enemies.some((v) => dist(v, p) < 9)
      // New horizons wait for the first pause of the walk.
      if (land !== undefined && land !== o.land) o.wonder = !(o.seen ??= {})[land]
      o.land = land
      if (now.freed > was.freed || (now.ended && !was.ended)) play('cheer')
      else if (now.camps > was.camps || now.lights > was.lights) {
        const fire = nearest(p, [...lands.map((l) => l.camp), ...outposts])
        if (fire && dist(fire, p) < 7) play('kindle')
      } else if (now.ping > was.ping && g.ping.id === i) play('hail')
      else if (o.wonder && calm && land !== undefined && !m.userData.acting()) {
        o.wonder = false
        o.seen[land] = true
        play('awe')
      }
    })
  }
  function players(g, id, dt) {
    avatars.forEach((m, i) => {
      const p = g.players[i],
        r = rides[i],
        o = memory[i]
      const present = i === 0 || g.duo
      m.visible = present
      m.userData.arc.visible = present && m.userData.arc.visible
      r.root.visible = present && r.root.visible
      if (!present) return
      const aboard = g.boat.crew.includes(i),
        base = aboard ? -0.12 + 0.026 * sin(clock * 2) : floor(p.x, p.z)
      // Steps and ledges are climbed, not teleported.
      if (o.y === undefined || abs(base - o.y) > 2.5) o.y = base
      o.y += (base - o.y) * (1 - exp(-(base > o.y ? 24 : 18) * dt))
      const ground = p.y > 0.05 ? base : o.y
      r.root.userData.animate(p, clock, dt)
      const sway = r.root.userData.sway
      const seat = p.ride ? saddle - 0.48 + sway.y : 0
      o.seat = (o.seat || 0) + (seat - (o.seat || 0)) * (p.ride ? 1 - exp(-18 * dt) : 1 - exp(-12 * dt))
      m.position.set(p.x, ground + o.seat, p.z)
      m.rotation.x = p.ride ? sway.x * 0.8 : 0
      m.rotation.z = p.ride ? sway.z * 0.9 : 0
      let gaze = null
      const foe = g.enemies.length ? nearest(p, g.enemies) : null
      if (foe && dist(foe, p) < 13) gaze = { x: foe.x, z: foe.z, y: floor(foe.x, foe.z), foe: dist(foe, p) < 9 }
      else if (g.saga.fight && dist(g.saga.fight, p) < 30) gaze = { x: g.saga.fight.x, z: g.saga.fight.z, foe: dist(g.saga.fight, p) < 17 }
      else if (g.boss && dist(g.boss, p) < 20) gaze = { x: g.boss.x, z: g.boss.z, foe: true }
      else if (g.duo && dist(g.players[1 - i], p) < 6) gaze = g.players[1 - i]
      m.userData.animate(p, clock, g.button.held.includes(i), dt, aboard, g.boat.crew[1] === i && g.boat.paddling, gaze)
      const place = soak(p.x, p.z)
      // Landings, dodges, falls and cuts leave a mark on the ground and in the lens.
      if (o.up > 0.3 && p.y <= 0.02) {
        const hard = min(1, abs(o.vy || 0) / 14)
        if (place > 0.1) for (let k = 0; k < 4; k++) fx.step(p.x, p.z, ground, 'water', 1.6)
        else fx.dustRing(p.x, p.z, 0.4, 8 + 8 * hard, surface(p.x, p.z) === 'grass' ? 0x8a9a58 : 0xa08058)
        if (i === id) dip = 0.12 + 0.3 * hard
        listen?.('land', surface(p.x, p.z), i, hard)
      }
      if (p.dash > (o.dash || 0) + 0.1) {
        for (let k = 0; k < 3; k++) fx.step(p.x, p.z, ground, surface(p.x, p.z), 1.5)
        listen?.('dash', '', i, 1)
      }
      if (p.hit > (o.hit || 0) + 0.02) listen?.('swing', '', i, p.combo)
      if (p.hp < (o.hp ?? p.hp) - 0.5) {
        if (i === id) {
          hurt = 1
          shake(0.45)
        }
        listen?.('hurt', '', i, 1)
      }
      if (p.ride && p.speed > 6 && Math.random() < dt * 16) fx.step(p.x + Math.random() - 0.5, p.z + Math.random() - 0.5, ground, surface(p.x, p.z), 1)
      if (p.ride !== o.ride && o.ride !== undefined) {
        fx.dustRing(p.x, p.z, 0.8, 16)
        listen?.(p.ride ? 'mount' : 'dismount', '', i, 1)
      }
      const dewCount = g.saga.dew.length
      if (i === id) {
        if (o.dew !== undefined && dewCount > o.dew) {
          fx.gather(p.x, ground + p.y + 1.6, p.z, () => ({ x: m.position.x, y: m.position.y + 1.1 + p.y, z: m.position.z }), 0xa8e8ff, 16)
          listen?.('dew', '', i, 1)
        }
        o.dew = dewCount
      }
      Object.assign(o, { up: p.y, vy: p.vy, dash: p.dash, hit: p.hit, hp: p.hp, ride: p.ride, speed: p.speed })
      wakes[i].set(p.x, p.z, !p.y && (place > 0.05 || lake(p.x, p.z) < 8) ? 0.25 + min(0.8, p.speed * 0.14) : 0, 0)
    })
    const [a, b] = g.players
    setAir(6, a.y < 0.8 ? a.x : 1e4, a.z, g.duo && b.y < 0.8 ? b.x : 1e4, b.z)
    setAir(10, a.ride ? 2.1 : 1, b.ride ? 2.1 : 1, 0, 0)
  }
  function gatherables(g, p) {
    const n = Object.fromEntries(Object.keys(piles).map((k) => [k, 0]))
    let k = 0
    for (const v of forage.near(p.x, p.z, low ? 26 : 34, near)) {
      if (!available(g, v)) continue
      const m = piles[v.type],
        d = dist(v, p),
        limit = low ? 26 : 34
      if (n[v.type] >= 48) continue
      v.y ??= height(v.x, v.z)
      const s = clamp((limit - d) / 4, 0, 1) * (1.05 + 0.04 * sin(clock * 3 + v.id))
      o3.position.set(v.x, v.y + 0.02, v.z)
      o3.rotation.set(0, v.id * 1.7, 0)
      o3.scale.setScalar(s)
      o3.updateMatrix()
      m.setMatrixAt(n[v.type]++, o3.matrix)
      if (d < 15 && k < glints.length) {
        glints[k].position.set(v.x, v.y + 0.95 + 0.12 * cos(v.id + clock * 3), v.z)
        glints[k++].scale.setScalar(0.42 * (0.7 + 0.3 * sin(clock * 4 + v.id)))
      }
    }
    glints.forEach((s, i) => (s.visible = i < k))
    for (const t in piles) {
      piles[t].count = n[t]
      piles[t].visible = n[t] > 0
      if (n[t]) piles[t].instanceMatrix.needsUpdate = true
    }
  }
  function innerGarden(g, p, night, dt) {
    clearing.visible = hypot(p.x, p.z) < 190
    if (!clearing.visible) return
    gems.forEach((m, i) => {
      m.visible = i > 2 && !g.notes.includes(i)
      m.rotation.y = clock * 1.24
      m.position.y = height(m.position.x, m.position.z) + 1.6 + 0.24 * sin(clock * 2)
    })
    const b = g.button
    disk.visible = !b.home
    disk.position.set(b.x, floor(b.x, b.z) + (b.held.length ? 0.75 : 0.05), b.z)
    disk.rotation.x = b.held.length ? 0.12 : 0.08
    windows.forEach((s) => {
      s.scale.setScalar(0.5 + night * 1.5)
      s.visible = house.visible && dist(p, solids[0]) < 60
    })
    updateOutposts(g, p, clock)
    updateWildlife(g, p, clock, night)
    updateGarden(g, clock, p)
  }
  // The arm of the camera shortens smoothly before a trunk, and grows back slowly.
  function clearance(p, vector, reach, g, huntSite) {
    let distance = reach
    house.visible = true
    for (const o of obstacles.near(p.x, p.z, reach + 1.5, near)) {
      if (o === landmarks[huntSite] && g.boss && dist(p, o) < 8) continue
      const x = o.x - p.x,
        z = o.z - p.z,
        proj = x * vector.x + z * vector.z,
        len = vector.x ** 2 + vector.z ** 2
      const hit = proj * proj - len * (x * x + z * z - (o.r + (o === solids[0] ? 1.43 : 0.35)) ** 2)
      if (proj <= 0 || hit < 0) continue
      const limit = (proj - Math.sqrt(hit)) / len
      if (o === solids[0] && limit < reach + 1.25) {
        house.visible = false
        continue
      }
      distance = min(distance, max(0.15, limit))
    }
    return distance
  }
  const forced = {}
  function render(g, id, yaw, pitch, dt, zoom = 0) {
    clock += dt
    pace(dt)
    const player = g.players[id],
      level = floor(player.x, player.z)
    const first = !settled || hypot(player.x - settled.x, player.z - settled.z) > 40
    if (first) {
      // A journey: build everything around the new place before showing it.
      ground.settle(player.x, player.z)
      scenery.settle(player)
      eyeAt.set(player.x, level, player.z)
      grounded = level
      reachNow = 5.6
    }
    settled = { x: player.x, z: player.z }
    if (yard.key !== paving) {
      paving = yard.key
      field.forget(-3, 0, 36)
    }
    if (!first) {
      ground.update(player.x, player.z, quality ? 3 : 2)
      field.update(player.x, player.z, 2)
    }
    const k = (v) => 1 - exp(-v * dt)
    grounded += (level - grounded) * k(9)
    const spot = { x: player.x, z: player.z, ground: grounded }
    const facing = { x: -sin(yaw), z: -cos(yaw) }
    const hour = sky.update(g, spot, clock, dt, { dir: facing, shadow: half, ...forced }),
      night = hour.night
    Object.assign(api.weather, { rain: hour.rain, night, gust: Math.min(1, air[34] || 0) })
    sun.shadow.normalBias = 0.02 + half * 0.0008
    players(g, id, dt)
    react(g)
    gatherables(g, player)
    innerGarden(g, player, night, dt)
    updateQuest(g, player, clock, house.visible)
    shots(g)
    fort.update(g, player, clock, dt, night, first ? null : frustum, [64, 90, 120][quality])
    const place = saga.update(g, player, clock, dt)
    fx.update(dt, hour.rain)
    lamp.position.set(player.x + 0.5, level + player.y + 1.9, player.z + 0.9)
    lamp.intensity = night * (3.4 + 0.2 * sin(clock * 6)) + (g.saga.fight ? 2 : 0)

    /* ---- camera ---- */
    const fight = g.saga.fight && dist(g.saga.fight, player) < 34 ? g.saga.fight : null
    flight += ((player.glide ? 1 : 0) - flight) * k(5)
    combat += ((g.boss ? 1 : fight ? 1.25 : 0) - combat) * k(3)
    fast += (clamp((player.speed - 6) / 5, 0, 1) - fast) * k(4)
    const suspended = g.boss?.kind === 'weaver' && ['reel', 'web', 'fall'].includes(g.boss.state)
    overhead += ((g.boss?.kind === 'hornet' ? g.boss.y * 0.68 : suspended ? g.boss.y : 0) - overhead) * k(7)
    lift += (player.y - lift) * k(12)
    const fire = nearest(player, outposts),
      close = clamp((24 - dist(player, fire)) / 12, 0, 1),
      front = clamp(((player.x - fire.x) * sin(yaw) + (player.z - fire.z) * cos(yaw)) / 4, 0, 1)
    vista += (close * front * (1 - flight) - vista) * k(3)
    const panorama = zoom ? 0 : vista
    const tall = innerWidth < innerHeight
    const reach = zoom || (tall ? 6.3 : 5.5) + 0.8 * fast + 3 * flight + 2.45 * panorama + 3.6 * combat + (player.ride ? 2.1 : 0) + (g.boat.crew.includes(id) ? 2.4 : 0)
    // Follow with a little give, and look slightly ahead of the run.
    const vx = (player.x - eyeAt.x) / max(dt, 0.001),
      vz = (player.z - eyeAt.z) / max(dt, 0.001)
    const give = k(zoom ? 60 : 13)
    eyeAt.x += (player.x - eyeAt.x) * give
    eyeAt.z += (player.z - eyeAt.z) * give
    if (hypot(player.x - eyeAt.x, player.z - eyeAt.z) > 1.4) {
      const d = hypot(player.x - eyeAt.x, player.z - eyeAt.z)
      eyeAt.x = player.x - ((player.x - eyeAt.x) / d) * 1.4
      eyeAt.z = player.z - ((player.z - eyeAt.z) / d) * 1.4
    }
    const run = clamp(player.speed / 9, 0, 1) * (zoom ? 0 : 0.85)
    lead.x += (sin(player.angle) * run - lead.x) * k(2.4)
    lead.z += (cos(player.angle) * run - lead.z) * k(2.4)
    dip = max(0, dip - dt * 1.3)
    const target = vec(
      eyeAt.x + lead.x,
      grounded + (zoom ? 1.34 + player.y : 1.5 + (player.ride ? 0.75 : 0) + 0.41 * panorama + overhead * 0.89 + lift * (0.36 + 0.6 * flight)) - dip * sin(min(1, dip * 4) * PI * 0.5) * 0.7,
      eyeAt.z + lead.z,
    )
    if (fight && !zoom) {
      // Keep both the fox and the heart in the frame.
      target.x += clamp((fight.x - player.x) * 0.2, -3, 3)
      target.z += clamp((fight.z - player.z) * 0.2, -3, 3)
      target.y += 0.7
    }
    const inclination = clamp(pitch + (zoom ? 0 : 0.13 * flight + 0.16 * combat), -0.21, 1.15)
    const vector = vec(sin(yaw) * cos(inclination), sin(inclination), cos(yaw) * cos(inclination))
    const shoulder = panorama * 0.194
    vector.x += cos(yaw) * shoulder
    vector.z -= sin(yaw) * shoulder
    const huntSite = g.boss?.kind === 'hornet' ? 2 : g.boss?.kind === 'weaver' ? 1 : 0
    const free = clearance(player, vector, reach, g, huntSite)
    reachNow += (free - reachNow) * (free < reachNow ? k(26) : k(3.2))
    if (zoom || first) reachNow = free
    const distance = reachNow
    screens.forEach((prop, i) => {
      const dx = prop.position.x - player.x,
        dz = prop.position.z - player.z
      prop.visible = !(i === huntSite && g.boss && dx * vector.x + dz * vector.z > 0 && abs(dx * vector.z - dz * vector.x) < 1.9 && hypot(dx, dz) < 8)
    })
    avatars[id].visible = distance > 1.5
    camera.position.copy(target).addScaledVector(vector, distance)
    const film = api.film
    if (film) {
      camera.position.copy(film.eye)
      target.copy(film.look)
      avatars[id].visible = true
    }
    // Rise over a bump that would hide the fox.
    let raise = 0
    for (let i = 1; i <= 4; i++) {
      const t = i / 4,
        x = target.x + (camera.position.x - target.x) * t,
        z = target.z + (camera.position.z - target.z) * t
      raise = max(raise, (floor(x, z) + 0.45 - (target.y + (camera.position.y - target.y) * t)) / t)
    }
    camera.position.y += max(0, raise)
    const side = film ? 0 : distance * shoulder
    look.set(target.x + cos(yaw) * side, target.y, target.z - sin(yaw) * side)
    camera.lookAt(look)
    trauma = max(0, trauma - dt * 1.5)
    if (trauma > 0.01) {
      const a = trauma * trauma,
        t = clock * 31
      camera.rotateZ(0.028 * a * sin(t * 1.1))
      camera.rotateX(0.022 * a * sin(t * 1.37 + 1))
      camera.rotateY(0.022 * a * sin(t * 0.93 + 2))
    }
    const fov = film ? film.fov + (tall ? 16 : 0) : (tall ? 62 : 48) + (zoom ? 0 : fast * 5 + flight * 5 + (player.dash > 0.45 ? 3 : 0))
    if (abs(fov - camera.fov) > 0.02) {
      camera.fov += (fov - camera.fov) * k(6)
      camera.updateProjectionMatrix()
    }
    camera.updateMatrixWorld()
    pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(pv)
    const focus = camera.position.distanceTo(target)
    setAir(5, player.x, level + player.y + (player.ride ? 1 : 0), player.z, focus)

    /* ---- the world in view ---- */
    camera.getWorldDirection(look)
    const flat = hypot(look.x, look.z) || 1
    trees.update(player, frustum, camera.position)
    scenery.update(g, player, frustum, camera.position, clock, dt, [0.74, 0.9, 1][quality])
    grass.update(player, { x: look.x / flat, z: look.z / flat }, [
      [0.46, 0.26, 0],
      [0.9, 0.72, 0.55],
      [1, 1, 1],
    ][quality])
    water.update(player)
    const outer = clamp((hypot(player.x, player.z) - 96) / 50, 0, 1)
    landWeights(player.x, player.z, w8)
    // Firefly and pollen swarms, falling leaves and the grade follow the land.
    const glowwood = w8[5] * outer
    fx.mood.value.x += (glowwood - fx.mood.value.x) * k(1.2)
    fx.mood.value.y = 1
    const L = post.look
    let gr = 1,
      lx = 0,
      ly = 0,
      lz = 0,
      gx = 0,
      gy = 0,
      gz = 0,
      sat = 0,
      lr = 0,
      lg = 0,
      lb = 0,
      drop = 0
    for (let i = 0; i < 8; i++) {
      const v = w8[i] * outer,
        [a, b, c] = grades[i]
      gr -= v
      lx += a[0] * v
      ly += a[1] * v
      lz += a[2] * v
      gx += b[0] * v
      gy += b[1] * v
      gz += b[2] * v
      sat += c * v
      tint.set(lands[i].leaf)
      lr += tint.r * v
      lg += tint.g * v
      lb += tint.b * v
      drop += v * [0.12, 0.8, 0.25, 0.3, 0.12, 0.5, 0.05, 0.35][i]
    }
    gr = max(0, gr)
    const n = night * 0.6
    L.lift.value.set(lx + 0.006 * gr - 0.004 * n, ly + 0.004 * gr, lz + 0.022 * n)
    L.gain.value.set(gx + gr * 1.03 - 0.06 * n, gy + gr, gz + gr * 0.95 + 0.1 * n)
    L.colour.value = sat + gr * 1.1 - 0.12 * hour.rain
    L.exposure.value = 0.95 + 0.5 * night + glowwood * 0.25
    L.focus.value = focus
    L.aperture.value = film ? film.blur : zoom ? 1.35 : max(0.12, 0.6 - combat * 0.4 - flight * 0.4 - panorama * 0.4)
    L.bloom.value = 0.075 + 0.05 * night
    hurt = max(0, hurt - dt * 1.7)
    L.hurt.value = max(hurt * 0.75, player.hp > 0 && player.hp < 30 ? 0.22 + 0.12 * sin(clock * 5) : 0, player.down > 0 ? 0.7 : 0)
    const wv = place.wave
    if (wv && wv.t < 1.3) {
      const q = project(wv, 1.5, true)
      if (q) L.aim.value.set(q[0] / innerWidth, 1 - q[1] / innerHeight, 0.05 + wv.t * 0.9, 0.045 * (1 - wv.t / 1.3))
    } else L.aim.value.set(0, 0, 0, 0)
    fx.leaf.value.set(lr + gr * 0.5, lg + gr * 0.42, lb + gr * 0.08, min(1, drop + gr * 0.35))
    api.wave = wv ? wv.t : 0
    post.render()
  }
  const tint = new T.Color()
  function project(o, y = 1.65, wide = false) {
    const v = vec(o.x, floor(o.x, o.z) + y, o.z).project(camera)
    return v.z < 1 && v.z > 0 && abs(v.x) < (wide ? 1.4 : 0.93) && abs(v.y) < (wide ? 1.4 : 0.82) ? [((v.x + 1) * innerWidth) / 2, ((1 - v.y) * innerHeight) / 2] : null
  }
  const api = {
    render,
    project,
    setQuality,
    surface,
    shake,
    ready,
    progress,
    forced,
    post,
    renderer,
    camera,
    scene,
    wave: 0,
    film: null,
    weather: { rain: 0, night: 0, gust: 0.4 },
    set onSound(f) {
      listen = f
    },
    // Compile every shader while the loading screen is up.
    async prepare(g) {
      await ready()
      await tell(0.92)
      await renderer.compileAsync(scene, camera)
      await tell(0.97)
      render(g, 0, 0.5, 0.35, 0)
    },
    veil: (r, g, b, a) => post.look.veil.value.set(r, g, b, a),
    avatars,
    fort,
    picture: makePortraits(renderer),
    get quality() {
      return quality
    },
    get stats() {
      return { calls: post.calls, triangles: post.triangles, frame, scale, size: [...size] }
    },
  }
  return api
}
