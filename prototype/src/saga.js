// The long quest: eight lands to free, then the mother of all brambles.
// The host runs this code. Everything it needs to share lives in g.saga.
import {
  lands,
  cistern,
  cisternCamp,
  hash,
  landAt,
} from './lands.js'
import {
  worldRadius,
  dist,
  clamp,
  nearest,
  isNear,
  isNight,
  door,
  dew,
  height,
  floor,
  soak,
  move,
  quest,
  interaction,
  obstacles,
  waterLevel,
} from './world.js'
import { atHome, pieceNear, vigor, blade, gain, nextStep, slain } from './base.js'
import { rare, goods } from './plans.js'
const { sin, cos, hypot, PI, max, min, atan2 } = Math

export const camps = [...lands.map((l) => l.camp), { ...cisternCamp, id: 8, name: 'Fanal · Citerne' }]
export const sluices = [0, 1, 2].map((id) => {
  const a = 0.5 + (id * PI * 2) / 3
  return { id, x: cistern.x + 19 * sin(a), z: cistern.z + 19 * cos(a), name: 'Vanne d’eau claire' }
})
export const rootHealth = 110
export const newSaga = () => ({
  camps: Array(9).fill(false),
  roots: lands.map(() => [rootHealth, rootHealth, rootHealth]),
  woken: lands.map(() => [false, false, false]),
  freed: Array(8).fill(false),
  dew: [],
  fight: null,
  thorn: null,
  dens: {},
  tries: {},
  seen: Array(8).fill(false),
  ended: false,
})
export function mergeSaga(old) {
  const s = { ...newSaga(), ...old, fight: null, thorn: null }
  for (const k of ['camps', 'roots', 'woken', 'freed', 'seen']) if (!Array.isArray(s[k])) s[k] = newSaga()[k]
  s.dens = { ...s.dens }
  s.tries = { ...s.tries }
  return s
}
// Each lost duel softens the next one a little: nobody stays stuck on a heart.
const mercy = (g, land) => 1 - min(0.5, 0.12 * (g.saga.tries[land] || 0))
export const liberated = (g) => g.saga.freed.filter(Boolean).length
export const stamina = (g) => 100 + (g.saga.freed[1] ? 25 : 0) + 5 * Math.floor(g.saga.dew.length / 8) + vigor(g)
export const power = (g) => (g.saga.freed[3] ? 1.5 : 1) * (g.saga.ended ? 1.5 : 1) * blade(g)
// The stump must have grown enough before the next heart accepts the challenge.
export const callLevel = (g) => 3 + liberated(g)
export const canCall = (g) => g.base.heart >= callLevel(g)
export const canRide = (g) => g.saga.freed[0]
export const rootsLeft = (g, id) => g.saga.roots[id].filter((v) => v > 0).length
// Out here the old quests are out of sight. The land around the fox takes over.
export const outside = (p) => hypot(p.x, p.z) > 104

export const foes = {
  slug: { hp: 54, pace: 2.6, reach: 2.6, wind: 0.75, dash: 7.5, bite: 13, rest: 1.5, sight: 15 },
  spider: { hp: 40, pace: 5.1, reach: 4.6, wind: 0.5, dash: 13, bite: 12, rest: 1.15, sight: 19 },
  imp: { hp: 26, pace: 6.1, reach: 3.4, wind: 0.42, dash: 11, bite: 8, rest: 0.85, sight: 21 },
}
// Seven dens in each land keep the roads alive until the bramble falls.
export const dens = lands.flatMap((l) =>
  Array.from({ length: 7 }, (_, i) => {
    let x,
      z,
      n = 0
    do {
      const a = (i + hash(l.id, i, 90 + n)) * 0.9,
        d = 34 + 74 * hash(i, l.id, 120 + n)
      x = l.x + d * sin(a)
      z = l.z + d * cos(a)
    } while (++n < 25 && (height(x, z) < waterLevel + 0.5 || obstacles.near(x, z, 2).length || dist({ x, z }, l.camp) < 26))
    return { id: l.id * 7 + i, x, z, land: l.id, pack: ['imp imp', 'spider', 'slug imp', 'imp imp imp', 'spider imp', 'slug', 'spider spider'][(i + l.id) % 7] }
  }),
)
function notify(g, msg, tone = 0) {
  g.signal++
  g.last = { msg, tone }
}
export function spawn(g, kind, x, z, more = {}) {
  const f = foes[kind],
    hp = Math.round(f.hp * 1.13 ** liberated(g) * (g.base.heart > 2 ? 1 + 0.05 * (g.base.heart - 2) : 1))
  g.enemies.push({
    id: g.nextEnemy++,
    x,
    z,
    ox: x,
    oz: z,
    angle: 0,
    spider: kind === 'spider',
    kind,
    wild: true,
    hp,
    max: hp,
    cool: 0.5,
    flash: 0,
    s: 'idle',
    t: 0,
    ...more,
  })
}
export function hurt(g, p, v, from) {
  if (p.inv > 0 || p.down > 0 || !p.hp || g.saga.ending) return false
  p.hp = max(0, p.hp - v)
  p.inv = 0.85
  p.calm = 0
  if (from) {
    const d = dist(p, from) || 1
    move(p, ((p.x - from.x) / d) * 0.9, ((p.z - from.z) / d) * 0.9)
  }
  if (!p.hp) {
    p.down = 3.4
    p.ride = false
    g.button.held = g.button.held.filter((id) => g.players[id] !== p)
  }
  return true
}
// Bodies the sword can reach beside ordinary enemies.
export function targets(g) {
  const list = []
  const s = g.saga
  if (s.fight) list.push(s.fight)
  for (const l of lands)
    if (!s.freed[l.id])
      l.roots.forEach((r, i) => {
        if (s.roots[l.id][i] > 0) list.push(rootBody(l, i))
      })
  return list
}
const bodies = new Map()
function rootBody(l, i) {
  const k = l.id * 3 + i
  if (!bodies.has(k)) bodies.set(k, { ...l.roots[i], root: i, girth: 1.5 })
  return bodies.get(k)
}
export function strike(g, target, v) {
  const s = g.saga
  if (target.root !== undefined) {
    const left = (s.roots[target.land][target.root] = max(0, s.roots[target.land][target.root] - v))
    s.shake = { x: target.x, z: target.z, n: (s.shake?.n || 0) + 1 }
    if (!left) {
      const n = 3 - rootsLeft(g, target.land)
      s.thorn = null
      gain(g, 'fiber', 4)
      notify(g, n === 3 ? 'Trois racines tranchées ! Le Cœur est à nu.' : 'Racine tranchée  ·  ' + n + '/3', n === 3 ? 880 : 659)
    }
    return
  }
  if (target.sealed) {
    target.clang = (target.clang || 0) + 1
    return
  }
  target.hp = max(0, target.hp - v * (target.open > 0 ? 1 : 0.2))
  target.flash = 0.18
}

/* ---------- Heart fights ---------- */
// R ring, S falling spines, L line of thorns, I imps, B sweeping arm, O the heart opens.
const scores = ['RSRO', 'SSRO', 'RLSO', 'LRLO', 'RLRSO', 'ISLO', 'SLBO', 'SIRBO']
const speech = ['Saute par-dessus l’onde !', 'Sors des cercles !', 'Décale-toi de la ligne !', 'Des ronceaux !', 'Saute le bras !', 'Le Cœur s’ouvre. Frappe !']
function awaken(g, l) {
  const n = liberated(g),
    hp = Math.round((700 + 105 * n) * 1.13 ** n * (g.duo ? 1.5 : 1))
  g.saga.fight = {
    kind: 'heart',
    land: l.id,
    name: 'Cœur de ronce',
    x: l.heart.x,
    z: l.heart.z,
    girth: 2.2,
    hp,
    max: hp,
    score: scores[l.id],
    step: 0,
    t: -2.4,
    open: 0,
    flash: 0,
    rage: 0,
    hz: [],
    alone: 0,
    said: 0,
  }
  notify(g, 'Le Cœur s’éveille. ' + speech[0], 196)
}
function awakenMother(g) {
  const hp = Math.round(5200 * (g.duo ? 1.5 : 1))
  g.saga.fight = {
    kind: 'mother',
    land: 8,
    name: 'La Ronce mère',
    x: cistern.x,
    z: cistern.z,
    girth: 2.9,
    hp,
    max: hp,
    score: 'BRSBLI',
    step: 0,
    t: -3.2,
    open: 0,
    flash: 0,
    rage: 0,
    hz: [],
    alone: 0,
    said: 0,
    sealed: true,
    sluice: [false, false, false],
  }
  notify(g, 'Ouvre les trois vannes d’eau claire !', 147)
}
function cast(g, f, key, crowd) {
  const quick = 1 + f.rage * 0.22,
    r = (k) => hash(g.nextEnemy + k, f.step, 17)
  if (key === 'R') f.hz.push({ k: 'ring', x: f.x, z: f.z, t: -0.85, v: 8.6 * quick, end: 24 })
  if (key === 'R' && f.rage > 1) f.hz.push({ k: 'ring', x: f.x, z: f.z, t: -2, v: 8.6 * quick, end: 24 })
  if (key === 'S')
    for (let wave = 0; wave < 2 + f.rage; wave++)
      crowd.forEach((p, i) => {
        f.hz.push({ k: 'spot', x: p.x, z: p.z, r: 2.3, t: -1.1 - wave * 0.62, follow: wave ? g.players.indexOf(p) : -1 })
        for (let j = 0; j < 3; j++) {
          const a = r(i * 9 + j + wave * 5) * PI * 2,
            d = 5 + 5 * r(j + 31 + wave)
          f.hz.push({ k: 'spot', x: p.x + d * sin(a), z: p.z + d * cos(a), r: 2.1, t: -1.1 - wave * 0.62, follow: -1 })
        }
      })
  if (key === 'L')
    crowd.forEach((p) => {
      const a = atan2(p.x - f.x, p.z - f.z)
      for (const o of f.rage ? [-0.8, 0, 0.8] : [0]) f.hz.push({ k: 'line', x: f.x, z: f.z, a: a + o, t: -1, r: 1.2, end: 23 })
    })
  if (key === 'B') {
    const p = crowd[0] || f,
      way = r(3) > 0.5 ? 1 : -1
    f.hz.push({ k: 'arm', x: f.x, z: f.z, a: atan2(p.x - f.x, p.z - f.z) - way * 1.5, v: way * (1.15 + f.rage * 0.25), t: -1.1, end: f.kind === 'mother' ? 5.4 : 3.4, r: 21 })
  }
  if (key === 'I') {
    const n = min(2 + f.rage + (g.duo ? 1 : 0), 9 - g.enemies.length)
    for (let i = 0; i < n; i++) {
      const a = r(i) * PI * 2
      spawn(g, 'imp', f.x + 9 * sin(a), f.z + 9 * cos(a), { brood: true, s: 'rise', t: 0.8 })
    }
  }
  if (key === 'O') {
    f.open = 5.6
    // Its sap spills over the ring: a breath of life for whoever is still standing.
    crowd.forEach((p) => (p.hp = min(max(p.hp, stamina(g)), p.hp + 14)))
  }
}
const beats = { R: 2.5, S: 3, L: 1.9, I: 2.2, B: 3.4, O: 5.7 }
function struck(h, p) {
  const dx = p.x - h.x,
    dz = p.z - h.z,
    d = hypot(dx, dz)
  if (h.k === 'ring') return h.t > 0 && Math.abs(d - h.t * h.v) < 0.6 && p.y < 0.5
  if (h.k === 'spot') return h.t > 0 && h.t < 0.18 && d < h.r && p.y < 1.8
  if (h.k === 'line') {
    const along = dx * sin(h.a) + dz * cos(h.a),
      side = Math.abs(dx * cos(h.a) - dz * sin(h.a))
    return h.t > 0 && h.t < 0.3 && along > 0 && along < h.end && side < h.r && p.y < 1.4
  }
  if (h.k === 'arm') {
    if (h.t < 0 || d > h.r || d < 1.5) return false
    const off = atan2(sin(atan2(dx, dz) - h.a), cos(atan2(dx, dz) - h.a))
    return Math.abs(off) * d < 0.85 && p.y < 0.75
  }
}
const longevity = (h) => (h.k === 'ring' ? h.end / h.v : h.k === 'arm' ? h.end : 0.7)
function advanceFight(g, players, dt) {
  const s = g.saga,
    f = s.fight
  const crowd = players.filter((p) => p.hp > 0 && dist(p, f) < 34)
  f.flash = max(0, f.flash - dt)
  f.alone = crowd.length ? 0 : f.alone + dt
  if (f.alone > 5) {
    s.fight = null
    s.tries[f.land] = (s.tries[f.land] || 0) + 1
    g.enemies = g.enemies.filter((e) => !e.brood)
    notify(g, f.kind === 'mother' ? 'La Ronce se referme. Reviens par la Citerne.' : 'Le Cœur se rendort. Reviens le défier.', 147)
    return
  }
  const share = f.hp / f.max
  f.rage = share < 0.34 ? 2 : share < 0.67 ? 1 : 0
  if (f.open > 0) {
    f.open -= dt
    if (f.open <= 0) {
      f.open = 0
      if (f.kind === 'mother') {
        f.sealed = true
        f.sluice = [false, false, false]
        f.t = -1.4
        notify(g, 'Elle se referme. Rouvre les vannes !', 196)
      }
    }
  }
  f.t += dt
  if (f.t >= 0 && crowd.length && !(f.kind === 'mother' && f.open > 0)) {
    const key = f.score[f.step % f.score.length]
    cast(g, f, key, crowd)
    const lesson = 'RSLIBO'.indexOf(key)
    if (!((f.said >> lesson) & 1)) {
      f.said |= 1 << lesson
      if (f.step) notify(g, speech[lesson], key === 'O' ? 784 : 262)
    }
    f.step++
    f.t = -beats[key] / (1 + f.rage * 0.16)
  }
  for (const h of f.hz) {
    if (h.follow >= 0 && h.t < -0.75) {
      const p = g.players[h.follow]
      h.x = p.x
      h.z = p.z
    }
    h.t += dt
    if (h.k === 'arm' && h.t > 0) h.a += h.v * dt
    for (const p of crowd)
      if (struck(h, p)) hurt(g, p, Math.round((f.kind === 'mother' ? 15 : 9 + liberated(g) * 0.8) * mercy(g, f.land)), h.k === 'spot' || h.k === 'arm' ? null : f)
  }
  f.hz = f.hz.filter((h) => h.t < longevity(h))
  if (f.hp > 0) return
  s.fight = null
  g.enemies = g.enemies.filter((e) => !e.brood && !e.wild)
  g.players.forEach((p) => {
    if (p.hp) p.hp = stamina(g)
  })
  if (f.kind === 'mother') {
    s.ended = true
    gain(g, 'shard', 12)
    g.time = 0
    g.day++
    g.enemies = []
    notify(g, 'L’eau est claire. Le jardin respire.', 880)
    return
  }
  const l = lands[f.land]
  s.freed[f.land] = true
  s.camps[f.land] = true
  s.roots[f.land] = [0, 0, 0]
  gain(g, 'grain', 30)
  gain(g, 'shard', 3)
  gain(g, rare[f.land], 24)
  notify(g, l.gift + '  ·  ' + l.perk, 880)
}

/* ---------- Life on the roads ---------- */
function face(e, target, dt, rate = 9) {
  const want = atan2(target.x - e.x, target.z - e.z),
    d = atan2(sin(want - e.angle), cos(want - e.angle))
  e.angle += clamp(d, -rate * dt, rate * dt)
}
function advanceWild(g, players, dt) {
  const s = g.saga,
    alive = players.filter((p) => p.hp > 0)
  const slow = s.freed[5] ? 0.72 : 1
  if (!isNight(g) && g.enemies.some((e) => e.stray)) g.enemies = g.enemies.filter((e) => !e.stray)
  for (const e of g.enemies) {
    if (!e.wild) continue
    const f = foes[e.kind],
      target = nearest(e, alive, (p) => !(p.y > 5))
    const d = target ? dist(e, target) : 99
    e.flash = max(0, e.flash - dt)
    e.t -= dt
    const step = (v) => {
      const from = { x: e.x, z: e.z }
      move(e, sin(e.angle) * v * dt, cos(e.angle) * v * dt)
      if (soak(e.x, e.z) > 0.9) Object.assign(e, from)
    }
    if (e.s === 'stun' || e.s === 'rise') {
      if (e.t <= 0) e.s = 'chase'
      continue
    }
    if (e.s === 'idle') {
      if (d < f.sight && !target.ride) {
        e.s = 'chase'
        e.t = 0
      } else {
        // Wander in small arcs around the den, with halts to scratch, dance or look about.
        const a = g.time * 0.24 + e.id * 2.1
        const goal = { x: e.ox + 4.5 * sin(a), z: e.oz + 4.5 * cos(a * 1.3) }
        if ((g.time * 0.09 + e.id * 0.37) % 1 > 0.45 && dist(e, goal) > 0.8) {
          face(e, goal, dt, 3)
          step(f.pace * 0.36)
        }
      }
    } else if (e.s === 'chase') {
      if (!target || d > f.sight + 12 || (!e.brood && hypot(e.x - e.ox, e.z - e.oz) > 42)) {
        e.s = 'idle'
        continue
      }
      face(e, target, dt)
      if (d > f.reach) step(f.pace * slow)
      else if (e.t <= 0) {
        e.s = 'wind'
        e.t = f.wind
      }
    } else if (e.s === 'wind') {
      if (target && e.t > 0.16) face(e, target, dt, 5)
      if (e.t <= 0) {
        e.s = 'lunge'
        e.t = 0.34
        e.bit = false
      }
    } else if (e.s === 'lunge') {
      step(f.dash)
      if (!e.bit && target && d < 1.45 && target.y < 1.3) e.bit = hurt(g, target, e.brood && s.fight ? Math.round((f.bite - 1) * mercy(g, s.fight.land)) : f.bite + liberated(g), e)
      if (e.t <= 0) {
        e.s = 'chase'
        e.t = f.rest * (0.8 + 0.4 * hash(e.id, Math.round(g.time), 5))
      }
    }
  }
  // Enemies keep a little distance from each other.
  for (let i = 0; i < g.enemies.length; i++)
    for (let j = i + 1; j < g.enemies.length; j++) {
      const a = g.enemies[i],
        b = g.enemies[j]
      if (!a.wild || !b.wild) continue
      const d = dist(a, b)
      if (d < 1.4 && d > 0.001) {
        const k = ((1.4 - d) / d) * 0.25
        a.x += (a.x - b.x) * k
        a.z += (a.z - b.z) * k
        b.x += (b.x - a.x) * k
        b.z += (b.z - a.z) * k
      }
    }
  if (s.fight) return
  for (const den of dens) {
    if (s.freed[den.land] || s.dens[den.id] === g.day || players.every((p) => dist(p, den) > 52)) continue
    if (g.enemies.some((e) => e.den === den.id) || g.enemies.length > 10) continue
    den.pack.split(' ').forEach((kind, i) => spawn(g, kind, den.x + i * 1.7, den.z + (i % 2) * 1.7, { den: den.id }))
  }
  g.enemies = g.enemies.filter((e) => !e.wild || players.some((p) => dist(p, e) < 88))
}
export function fell(g, e) {
  // Called when an enemy falls. An empty den stays quiet until the next day.
  slain(g, e)
  if (!e.wild) return
  gain(g, ['wood', 'fiber', 'grain'][e.id % 3], 2)
  if (e.den !== undefined && !g.enemies.some((o) => o.den === e.den)) g.saga.dens[e.den] = g.day
}
function advanceRoots(g, players, dt) {
  const s = g.saga
  let active = null
  for (const l of lands) {
    if (s.freed[l.id]) continue
    for (const r of l.roots) {
      if (!s.roots[l.id][r.id]) continue
      const p = nearest(r, players, (v) => v.hp > 0)
      if (!p || dist(p, r) > 13) continue
      active = { l, r, d: dist(p, r) }
      if (!s.woken[l.id][r.id]) {
        s.woken[l.id][r.id] = true
        const pack = [['imp', 'imp'], ['spider', 'imp'], ['slug', 'imp', 'imp']][r.id]
        pack.forEach((kind, i) => {
          const a = 2.2 * i + l.id
          spawn(g, kind, r.x + 6 * sin(a), r.z + 6 * cos(a), { s: 'rise', t: 0.7 + i * 0.25 })
        })
        notify(g, 'La racine est gardée !', 196)
      }
    }
  }
  if (!active) {
    s.thorn = null
    return
  }
  const { l, r } = active
  if (!s.thorn || s.thorn.land !== l.id || s.thorn.i !== r.id) s.thorn = { land: l.id, i: r.id, t: -2.4, x: r.x, z: r.z }
  s.thorn.t += dt
  // The root lashes out in a ring. The last second is drawn on the ground.
  if (s.thorn.t > 0) {
    for (const p of players) if (dist(p, r) < 4.7 && p.y < 0.7) hurt(g, p, 10 + liberated(g), r)
    s.thorn.t = -3.3
  }
}
// Far from the stump, the dark sends small packs after the travellers.
function roam(g, players, dt) {
  if (!isNight(g) || g.saga.fight || g.boss) return
  const s = g.saga
  s.roam = (s.roam ?? 9) - dt
  if (s.roam > 0) return
  s.roam = 21
  for (const p of players) {
    if (!outside(p) || p.hp <= 0 || g.enemies.length > 9 || camps.some((c) => s.camps[c.id] && dist(c, p) < 18)) continue
    const a = hash(g.nextEnemy, g.day, 41) * PI * 2
    ;[['imp', 'imp'], ['spider'], ['imp', 'slug'], ['spider', 'imp']][g.nextEnemy % 4].forEach((kind, i) => {
      const x = p.x + 17 * sin(a + i * 0.2),
        z = p.z + 17 * cos(a + i * 0.2)
      if (soak(x, z) < 0.4) spawn(g, kind, x, z, { s: 'rise', t: 0.7, stray: true })
    })
  }
}
export function advanceSaga(g, players, dt) {
  const s = g.saga
  for (const p of players) {
    p.calm = (p.calm || 0) + dt
    if (p.hp > 0 && p.calm > 5) p.hp = min(max(p.hp, stamina(g)), p.hp + dt * (s.freed[7] ? 5.5 : 2.6))
    if (!outside(p)) continue
    const under = landAt(p.x, p.z)
    if (under) s.seen[under.id] = true
    for (const d of dew)
      if (Math.abs(d.x - p.x) < 1.7 && Math.abs(d.z - p.z) < 1.7 && Math.abs(p.y + 0.9 - d.y) < 1.9 && !s.dew.includes(d.id)) {
        s.dew.push(d.id)
        const n = s.dew.length
        p.hp = min(stamina(g), p.hp + 20)
        notify(g, n % 8 ? 'Rosée  ·  ' + n + '/64' : 'Rosée  ·  ' + n + '/64  ·  +5 points de vie', 1047)
      }
  }
  roam(g, players, dt)
  if (s.fight) advanceFight(g, players, dt)
  else advanceRoots(g, players, dt)
  advanceWild(g, players, dt)
}

/* ---------- What the fox can do here ---------- */
export function invite(g, id) {
  const p = g.players[id],
    s = g.saga
  if (!outside(p)) {
    const first = interaction(g, id)
    // Close to a piece of the camp, its sheet comes before a plain jump.
    if (!p.y && !g.boss && first[0] === 'jump' && first[1] === 'Sauter' && atHome(g, p, 2)) {
      const v = pieceNear(g, p)
      if (v) return ['piece', 'Ouvrir', v.i]
    }
    return first
  }
  if (p.y > 0) return ['jump', g.built.heart ? (p.glide ? 'Replier' : 'Planer') : 'Sauter']
  if (g.button.held.includes(id)) return ['drop', 'Poser']
  const f = s.fight
  if (f?.kind === 'mother' && f.sealed) {
    const v = nearest(p, sluices, (o) => !f.sluice[o.id])
    if (v && isNear(p, v, 3)) return ['sluice', 'Ouvrir', v.id]
  }
  if (!f) {
    const c = nearest(p, camps)
    if (isNear(p, c, 3.1)) return s.camps[c.id] ? ['camp', 'Voyager', c.id] : ['kindle', 'Allumer', c.id]
    const l = nearest(
      p,
      lands.map((o) => o.heart),
    )
    if (isNear(p, l, 6.5) && !s.freed[l.id]) return rootsLeft(g, l.id) ? ['bound', 'Racines ' + (3 - rootsLeft(g, l.id)) + '/3', l.id] : canCall(g) ? ['awaken', 'Défier', l.id] : ['bound', 'Souche ' + callLevel(g), 9]
    if (isNear(p, cistern, 7.5) && !s.ended) return liberated(g) < 8 ? ['bound', 'Terres ' + liberated(g) + '/8', 8] : g.base.heart >= 12 ? ['descend', 'Défier'] : ['bound', 'Souche 12', 9]
  }
  return interaction(g, id)
}
export function useSaga(g, id, key, k) {
  const p = g.players[id],
    s = g.saga
  if (key === 'kindle') {
    s.camps[k] = true
    p.hp = max(p.hp, stamina(g))
    if (rare[k]) gain(g, rare[k], 10)
    notify(g, camps[k].name + ' allumé  ·  voyage ouvert' + (rare[k] ? '  ·  +10 ' + goods[rare[k]].toLowerCase() : ''), 784)
  }
  if (key === 'camp') p.hp = max(p.hp, stamina(g))
  if (key === 'bound')
    notify(g, k === 9 ? 'Le Cœur de ta souche doit atteindre le palier ' + (liberated(g) < 8 ? callLevel(g) : 12) + '.' : k === 8 ? 'Libère les huit terres pour percer le sceau.' : 'Tranche les trois racines qui nourrissent le Cœur.', 196)
  if (key === 'awaken') awaken(g, lands[k])
  if (key === 'descend') awakenMother(g)
  if (key === 'sluice') {
    const f = s.fight
    f.sluice[k] = true
    const n = f.sluice.filter(Boolean).length
    f.hz.push({ k: 'ring', x: sluices[k].x, z: sluices[k].z, t: 0, v: 9, end: 0.1 })
    if (n === 3) {
      f.sealed = false
      f.open = 10
      f.hz = []
      notify(g, 'Le Cœur est à nu ! Frappe !', 880)
    } else notify(g, 'Eau claire  ·  ' + n + '/3', 659)
  }
}
export function travel(g, id, k) {
  const p = g.players[id],
    s = g.saga
  if (s.fight || g.boss || p.y || g.button.held.includes(id)) return
  // Once the Mother has fallen, the way home is open from anywhere.
  const here = (s.ended && k === -1) || [...camps.filter((c) => s.camps[c.id]), door].some((c) => isNear(p, c, 4))
  const goal = k === -1 ? door : s.camps[k] && camps[k]
  if (!here || !goal) return
  Object.assign(p, { x: goal.x + (id ? 1.7 : -1.7), z: goal.z + 1.4, y: 0, vy: 0, speed: 0, vx: 0, vz: 0, dash: 0, hustle: 0, ride: false, glide: false })
  notify(g, (id ? 'Brume' : 'Sureau') + '  ·  ' + (k === -1 ? 'La souche' : camps[k].name), 587)
}
export function refuge(g, p) {
  // Wake up beside the closest lit lantern after a fall far from home.
  const c = outside(p) && nearest(p, camps, (v) => g.saga.camps[v.id])
  return c ? { x: c.x + 1.8, z: c.z + 1.4 } : null
}
export function goal(g, p) {
  const s = g.saga
  if (g.boss) return quest(g, p)
  if (s.fight) {
    if (s.fight.sealed) return ['Ouvre les vannes · ' + s.fight.sluice.filter(Boolean).length + '/3', nearest(p, sluices, (v) => !s.fight.sluice[v.id])]
    return [s.fight.open > 0 ? 'Frappe le Cœur !' : s.fight.name, s.fight]
  }
  const here = outside(p) && landAt(p.x, p.z)
  // A dark lantern close by comes first: it opens the road back.
  if (here && !s.camps[here.id]) return chapter(g, p, here)
  if (here && !s.freed[here.id] && canCall(g)) return chapter(g, p, here)
  if (liberated(g) === 8 && !s.ended && g.base.heart >= 12) return s.camps[8] ? ['Descends à la Citerne', cistern] : ['Allume le dernier fanal', camps[8]]
  return nextStep(g, p)
}
function chapter(g, p, l) {
  const s = g.saga
  if (!s.camps[l.id]) return ['Allume le fanal', camps[l.id]]
  const left = rootsLeft(g, l.id)
  if (left) return ['Racines · ' + (3 - left) + '/3', nearest(p, l.roots, (r) => s.roots[l.id][r.id] > 0)]
  return ['Défie le Cœur de ronce', l.heart]
}
export { worldRadius, isNight, floor }
