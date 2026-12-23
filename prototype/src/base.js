// The stump as a living camp: stock, pieces, crew, night sieges. The host runs this code.
// Everything shared with the guest lives in g.base, g.bag and g.enemies as plain numbers.
import { home, door, dist, clamp, nearest, isNear, isNight, obstacles, height, lake, move, loot, available, yard, stock, floor as ground } from './world.js'
import { hash, landAt } from './lands.js'
import { stamina } from './saga.js'
import {
  goods,
  common,
  rare,
  kinds,
  steps,
  price,
  buildTime,
  health,
  effect,
  crafts,
  pace,
  heartPrice,
  heartNights,
  heartHealth,
  heartGift,
  radius,
  gear,
  gearPrice,
  might,
  coat,
  packSize,
  reap,
  stride,
  perks,
  perkPrice,
  perkMax,
  troops,
  troopPrice,
  drill,
  beasts,
  chiefs,
  toughness,
  ferocity,
  budget,
  waves,
  lanesFor,
  ceiling,
  shelf,
  redNight,
} from './plans.js'
const { sin, cos, hypot, atan2, PI, max, min, round, floor, abs, ceil } = Math
const TAU = PI * 2
// Orders also come from the other phone: only the names of the tables are accepted.
const own = Object.hasOwn
const tenth = (v) => round(v * 10) / 10

export const newBase = () => ({
  heart: 1,
  threat: 1,
  rev: 1,
  seed: 1 + floor(Math.random() * 1e9),
  next: 1,
  items: [],
  gear: { needle: 1, sling: 1, coat: 1, pack: 1, sickle: 1, boots: 1 },
  perks: {},
  jobs: {},
  guards: [],
  flag: { x: door.x, z: door.z + 5 },
  follow: -1,
  drops: [],
  tasks: [],
  done: 0,
  tally: {},
  queue: '',
  spawnAt: 0,
  waves: 0,
  lost: 0,
  best: 0,
  rest: false,
  alone: false,
  beat: 0,
  acc: {},
})
export function mergeBase(old, g) {
  const b = { ...newBase(), ...old }
  if (!Array.isArray(b.items)) b.items = []
  b.items = b.items.filter((v) => kinds[v?.k] && Number.isFinite(v.x) && Number.isFinite(v.z))
  for (const k of ['guards', 'drops', 'tasks']) if (!Array.isArray(b[k])) b[k] = []
  b.gear = { ...newBase().gear, ...b.gear }
  for (const k of ['perks', 'jobs', 'tally', 'acc']) b[k] = { ...b[k] }
  b.queue = ''
  if (!old) adopt(g, b)
  return b
}
// A garden from the earlier versions keeps everything it had built, as real pieces.
function adopt(g, b) {
  const built = g.built || {}
  const put = (k, x, z, a, l = 1) => b.items.push({ i: b.next++, k, x, z, a, l, h: health(k, l), b: 0 })
  if (built.bench) put('bench', -7.4, 4.2, 0.5)
  if (built.turret) put('turret', 1.6, 5.2, 0)
  if (built.wall) for (const [x, a] of [[-6.1, 0.22], [-3, 0], [0.1, -0.22]]) put('wall', x, 8.2, a)
  if (built.garden) put('plot', -8.2, -2.2, 1.2)
  if (built.heart) b.heart = 2
  b.threat = clamp(1 + floor((g.wins || 0) * 0.6), 1, ceiling(b.heart))
}
function notify(g, msg, tone = 0) {
  g.signal++
  g.last = { msg, tone }
}

/* ---------- Numbers read everywhere ---------- */
export const perk = (g, k) => 1 + (g.base.perks[k] || 0) * perks[k].per
export const vigor = (g) => (g.base.perks.vigor || 0) * perks.vigor.per + coat(g.base.gear.coat) + (best(g, 'hearth') ? effect.hearth(best(g, 'hearth')) : 0)
export const blade = (g) => might('needle', g.base.gear.needle) * perk(g, 'blade')
export const shot = (g) => might('sling', g.base.gear.sling) * perk(g, 'aim')
export const swift = (g) => stride(g.base.gear.boots)
export const comfort = (g) => min(25, g.base.items.filter((v) => kinds[v.k].group === 'decor' && ready(v)).length)
export const harvest = (g) => reap(g.base.gear.sickle) * perk(g, 'harvest') * (1 + comfort(g) / 100)
export const packRoom = (g) => round(packSize(g.base.gear.pack) * perk(g, 'haul'))
export const load = (p) => Object.values(p.pack || {}).reduce((a, b) => a + b, 0)
export const ready = (v) => v.h > 0 && !(v.b > 0)
export const reachOf = (g) => radius(g.base.heart)
export const atHome = (g, p, more = 0) => dist(p, home) < reachOf(g) + more
export const count = (g, k) => g.base.items.filter((v) => v.k === k).length
export const best = (g, k) => g.base.items.reduce((m, v) => (v.k === k && ready(v) && v.l > m ? v.l : m), 0)
export function cap(g) {
  let n = 70
  for (const v of g.base.items) if (v.k === 'store' && v.h > 0 && (!v.b || v.l > 1)) n += effect.store(v.b ? v.l - 1 : v.l)
  return n
}
export const heartMax = (g) => heartHealth(g.base.heart)
export const solidity = (g, v) => round(health(v.k, v.l) * perk(g, 'bark'))
export const room = (g, k) => g.base.items.reduce((n, v) => (v.k === k && ready(v) ? n + effect[k](v.l) : n), 0)
export const hands = (g) => min(12, room(g, 'nest'))
export const busy = (g) => Object.values(g.base.jobs).reduce((a, b) => a + b, 0)
export const barracks = (g) => min(8, room(g, 'barrack'))
export const jobs = (g) => [...common, ...rare.filter((_, i) => g.saga.camps[i]), 'mend']
export function lanes(g) {
  const b = g.base,
    n = lanesFor(b.threat),
    first = hash(g.day, b.seed % 997, 3) * TAU
  return Array.from({ length: n }, (_, i) => first + (i * TAU) / n + (hash(g.day, i, 4) - 0.5) * 0.7)
}
const winds = ['le sud', 'le sud-est', 'l’est', 'le nord-est', 'le nord', 'le nord-ouest', 'l’ouest', 'le sud-ouest']
export const windOf = (a) => winds[round((((a % TAU) + TAU) % TAU) / (PI / 4)) % 8]
export const fromWhere = (g) => [...new Set(lanes(g).map(windOf))].join(', ')

/* ---------- Stock ---------- */
// The stock never goes above its ceiling, but what was already there is kept.
export function gain(g, k, n) {
  const had = g.bag[k] || 0,
    top = k === 'shard' ? 1e6 : max(had, cap(g))
  g.bag[k] = min(top, had + n)
  return g.bag[k] - had
}
export const lack = (g, cost) => Object.entries(cost).filter(([k, n]) => (g.bag[k] || 0) < n)
function pay(g, cost) {
  if (lack(g, cost).length) return false
  for (const [k, n] of Object.entries(cost)) g.bag[k] -= n
  return true
}
export function tally(g, key, n = 1) {
  const b = g.base
  b.tally[key] = (b.tally[key] || 0) + n
  for (const t of b.tasks) {
    if (t.k !== key || t.d >= t.n) continue
    t.d = min(t.n, t.d + n)
    if (t.d >= t.n) reward(g, t)
  }
}
export function pick(g, id, type, n) {
  const p = g.players[id]
  n = max(1, round(n * harvest(g)))
  tally(g, type, n)
  if (atHome(g, p)) {
    const got = gain(g, type, n)
    notify(g, got ? '+ ' + got + '  ' + goods[type] : 'Réserve pleine  ·  ' + goods[type], got ? 550 : 147)
    return got
  }
  const free = packRoom(g) - load(p)
  if (free <= 0) return 0
  n = min(n, free)
  p.pack = { ...p.pack, [type]: ((p.pack || {})[type] || 0) + n }
  notify(g, '+ ' + n + '  ' + goods[type] + (n === free ? '  ·  Sac plein, rentre à la souche' : ''), 550)
  return n
}
function unload(g, id) {
  const p = g.players[id],
    list = []
  let lost = 0
  for (const [k, n] of Object.entries(p.pack)) {
    if (!(n > 0)) continue
    const got = gain(g, k, n)
    lost += n - got
    if (got) list.push(got + ' ' + goods[k].toLowerCase())
  }
  p.pack = {}
  p.stow = 1
  if (list.length || lost) notify(g, (list.length ? 'Déposé : ' + list.slice(0, 3).join(', ') + (list.length > 3 ? '…' : '') : 'Réserve pleine') + (list.length && lost ? '  ·  réserve pleine' : ''), 698)
}
// A fallen fox leaves half of its load behind, in a bundle anyone can take back.
export function spill(g, p) {
  if (!load(p)) return
  const left = {},
    kept = {}
  for (const [k, n] of Object.entries(p.pack)) {
    if (ceil(n / 2)) left[k] = ceil(n / 2)
    if (floor(n / 2)) kept[k] = floor(n / 2)
  }
  p.pack = kept
  g.base.drops.push({ x: tenth(p.x), z: tenth(p.z), b: left })
  if (g.base.drops.length > 4) g.base.drops.shift()
}

/* ---------- Where pieces stand ---------- */
// A wall is long: it is made of five small posts, the others are one disc.
const posts = [-1.3, -0.65, 0, 0.65, 1.3]
export const wallHalf = 1.55
export const discs = (v) => {
  const r = kinds[v.k].r
  return v.k === 'wall' ? posts.map((d) => ({ x: v.x + cos(v.a) * d, z: v.z - sin(v.a) * d, r })) : [{ x: v.x, z: v.z, r }]
}
const flat = (k) => k === 'trap'
let rootsNear = null
// Shared by both phones: solid bodies for the steps, and the pickups hidden under a floor.
export function syncYard(g) {
  const key = g.base.seed + ':' + g.base.rev
  if (yard.key === key) return
  yard.key = key
  yard.list.length = yard.floor.length = 0
  yard.covered.clear()
  for (const v of g.base.items) {
    yard.floor.push(...discs(v))
    if (!flat(v.k) && v.h > 0) for (const d of discs(v)) yard.list.push({ ...d, r: d.r * (v.k === 'wall' ? 0.72 : 0.9), i: v.i, wall: v.k === 'wall' })
  }
  if (!rootsNear) rootsNear = loot.filter((o) => dist(o, home) < 34)
  for (const o of rootsNear)
    if (g.base.items.some((v) => discs(v).some((d) => dist(d, o) < d.r + 0.35))) yard.covered.add(o.id)
}
// '' when the place is good, otherwise the reason shown on the button.
export function refusal(g, k, x, z, a, moving = 0) {
  const spot = { k, x, z, a },
    mine = discs(spot)
  if (dist(spot, home) > reachOf(g) - kinds[k].r * 0.5) return 'Hors du périmètre'
  for (const d of mine) {
    if (dist(d, home) < 3.35 + d.r) return 'Trop près du tronc'
    if (dist(d, door) < 1.5 + d.r) return 'Laisse la porte libre'
    if (lake(d.x, d.z) < 9.2 + d.r) return 'Trop près de l’eau'
    if (obstacles.near(d.x, d.z, d.r * 0.85).length) return 'Place occupée'
  }
  for (const v of g.base.items) {
    if (v.i === moving || dist(v, spot) > 5) continue
    const chain = k === 'wall' && v.k === 'wall'
    for (const d of mine) for (const o of discs(v)) if (dist(d, o) < (chain ? 0.42 : (d.r + o.r) * 0.94)) return 'Place occupée'
  }
  const slope = max(...[0, 1, 2, 3].map((i) => abs(height(x + kinds[k].r * sin(i * 1.571), z + kinds[k].r * cos(i * 1.571)) - height(x, z))))
  if (slope > 0.85) return 'Terrain trop pentu'
  return ''
}
export function canPlace(g, k) {
  const o = kinds[k],
    b = g.base
  if (!o) return 'Plan inconnu'
  if (b.heart < o.at) return 'Cœur ' + roman(o.at)
  if (isNight(g)) return 'À l’aube'
  if (k !== 'bench' && !g.base.items.some((v) => v.k === 'bench')) return 'Établi d’abord'
  if (count(g, k) >= o.max(b.heart)) return 'Maximum atteint'
  return lack(g, price(k, 1)).length ? 'Il manque' : ''
}
export function roman(n) {
  let out = ''
  for (const [v, s] of [[50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (n >= v) ((out += s), (n -= v))
  return out
}
export function canRaise(g, v) {
  if (v.b > 0) return 'En chantier'
  if (v.h <= 0) return 'Répare d’abord'
  if (v.l >= steps(v.k)) return 'Complet'
  if (v.l >= g.base.heart) return 'Cœur ' + roman(v.l + 1)
  if (isNight(g)) return 'À l’aube'
  return lack(g, price(v.k, v.l + 1)).length ? 'Il manque' : ''
}
export function canGrow(g) {
  const h = g.base.heart + 1
  if (isNight(g)) return 'À l’aube'
  if (g.wins < heartNights(h)) return heartNights(h) - g.wins + (heartNights(h) - g.wins > 1 ? ' nuits à tenir' : ' nuit à tenir')
  return lack(g, heartPrice(h)).length ? 'Il manque' : ''
}
export function canForge(g, k) {
  const l = g.base.gear[k] + 1
  if (l > g.base.heart + 1) return 'Cœur ' + roman(l - 1)
  if (!best(g, 'bench')) return 'Établi requis'
  if (l > best(g, 'bench') + 1) return 'Établi niveau ' + (l - 1)
  return lack(g, gearPrice(k, l)).length ? 'Il manque' : ''
}
export const mendCost = (g, v) => ({ wood: max(1, ceil((1 - v.h / solidity(g, v)) * 0.2 * (price(v.k, v.l).wood || 6))) })
export const heartMend = (g) => ({ wood: max(1, ceil((1 - g.hp / heartMax(g)) * 9 * g.base.heart)) })

/* ---------- Orders from either fox ---------- */
export function order(g, id, what) {
  const [verb, ...a] = what.split(':'),
    b = g.base,
    p = g.players[id]
  if (p.hp <= 0) return
  const near = atHome(g, p, 3)
  const item = () => b.items.find((v) => v.i === +a[0])
  if (verb === 'recall') {
    if (!canRecall(g, id)) return
    Object.assign(p, { x: door.x + (id ? 1.3 : -0.3), z: door.z + 1.4, angle: 0, y: 0, vy: 0, speed: 0, vx: 0, vz: 0, dash: 0, hustle: 0, ride: false, glide: false, riding: false })
    notify(g, (id ? 'Brume' : 'Sureau') + ' rentre à la souche', 587)
    return
  }
  if (!near && verb !== 'eat') return
  if (verb === 'put' || verb === 'shift') {
    const moving = verb === 'shift' ? item() : null
    if (verb === 'shift' && !moving) return
    const k = moving ? moving.k : a[0],
      [x, z, t] = a.slice(1).map(Number)
    if (!own(kinds, k) || ![x, z, t].every(Number.isFinite)) return
    const X = tenth(x / 10),
      Z = tenth(z / 10),
      A = t / 100
    const no = moving ? (isNight(g) ? 'À l’aube' : '') : canPlace(g, k)
    const why = no || refusal(g, k, X, Z, A, moving?.i)
    if (why) return notify(g, why, 147)
    if (moving) Object.assign(moving, { x: X, z: Z, a: A })
    else {
      pay(g, price(k, 1))
      const v = { i: b.next++, k, x: X, z: Z, a: A, l: 1, h: 1, b: buildTime(k, 1) }
      v.h = solidity(g, v)
      b.items.push(v)
      tally(g, 'build')
    }
    b.rev++
    notify(g, moving ? kinds[k].name + '  ·  déplacé' : kinds[k].name + '  ·  chantier ouvert', 523)
  } else if (verb === 'raise') {
    const v = item()
    if (!v || canRaise(g, v)) return
    pay(g, price(v.k, v.l + 1))
    v.l++
    v.b = buildTime(v.k, v.l)
    b.rev++
    tally(g, 'build')
    notify(g, kinds[v.k].name + '  ·  vers le niveau ' + v.l, 523)
  } else if (verb === 'mend') {
    const v = item()
    if (v ? v.h >= solidity(g, v) : g.hp >= heartMax(g)) return
    if (!pay(g, v ? mendCost(g, v) : heartMend(g))) return notify(g, 'Il manque du bois', 147)
    if (v) {
      if (v.h <= 0) b.rev++
      v.h = solidity(g, v)
    } else g.hp = heartMax(g)
    tally(g, 'mend')
    notify(g, 'Réparation terminée', 659)
  } else if (verb === 'mendall') {
    let n = 0
    for (const v of [...b.items].sort((x, y) => x.h / solidity(g, x) - y.h / solidity(g, y))) {
      if (v.h >= solidity(g, v) || !pay(g, mendCost(g, v))) continue
      if (v.h <= 0) b.rev++
      v.h = solidity(g, v)
      n++
    }
    if (g.hp < heartMax(g) && pay(g, heartMend(g))) {
      g.hp = heartMax(g)
      n++
    }
    if (n) tally(g, 'mend', n)
    notify(g, n ? 'Tout est réparé  ·  ' + n : 'Il manque du bois', n ? 659 : 147)
  } else if (verb === 'scrap') {
    const v = item()
    if (!v || isNight(g)) return
    let back = {}
    for (let l = 1; l <= v.l; l++) for (const [k, n] of Object.entries(price(v.k, l))) back[k] = (back[k] || 0) + n
    for (const k in back) gain(g, k, floor(back[k] * 0.75))
    b.items.splice(b.items.indexOf(v), 1)
    b.rev++
    settleCrew(g)
    notify(g, kinds[v.k].name + '  ·  démonté, 75 % récupéré', 330)
  } else if (verb === 'power') {
    const v = item()
    if (v && crafts[v.k]) v.o = v.o ? 0 : 1
  } else if (verb === 'heart') {
    if (canGrow(g)) return
    pay(g, heartPrice(b.heart + 1))
    b.heart++
    if (b.heart >= 2) g.built.heart = true
    g.hp = heartMax(g)
    b.rev++
    b.grown = g.day
    notify(g, 'Cœur ' + roman(b.heart) + '  ·  ' + heartGift(b.heart)[0], 880)
  } else if (verb === 'forge') {
    if (!own(gear, a[0]) || canForge(g, a[0])) return
    pay(g, gearPrice(a[0], b.gear[a[0]] + 1))
    b.gear[a[0]]++
    tally(g, 'forge')
    notify(g, gear[a[0]].name + '  ·  niveau ' + b.gear[a[0]], 784)
  } else if (verb === 'learn') {
    const rank = b.perks[a[0]] || 0
    if (!own(perks, a[0]) || rank >= perkMax || !pay(g, { shard: perkPrice(rank) })) return
    b.perks[a[0]] = rank + 1
    notify(g, perks[a[0]].name + '  ·  rang ' + (rank + 1), 988)
  } else if (verb === 'job') {
    const n = +a[1]
    if (!jobs(g).includes(a[0]) || abs(n) !== 1) return
    const now = b.jobs[a[0]] || 0
    if (n > 0 ? busy(g) < hands(g) : now > 0) b.jobs[a[0]] = now + n
  } else if (verb === 'hire') {
    if (!own(troops, a[0]) || b.guards.length >= barracks(g)) return
    if (!pay(g, troopPrice(a[0], b.guards.length))) return
    const t = { i: b.next++, k: a[0], x: door.x, z: door.z + 1.6, a: 0, hp: 0, c: 0, s: 'idle' }
    t.hp = guardMax(g, t)
    b.guards.push(t)
    notify(g, troops[a[0]].name + '  ·  rejoint la garnison', 698)
  } else if (verb === 'eat') {
    // Two mushrooms close most wounds. Works anywhere: the foxes carry them in their pockets.
    if (!canEat(g, id)) return
    g.bag.shroom -= 2
    p.hp = min(stamina(g), p.hp + stamina(g) * 0.45)
    p.ate = 7
    p.stow = 1
    notify(g, 'Champignons grillés  ·  blessures refermées', 659)
  } else if (verb === 'fire') {
    b.guards = b.guards.filter((v) => v.i !== +a[0])
  } else if (verb === 'rally') {
    b.follow = -1
    b.flag = { x: tenth(p.x), z: tenth(p.z) }
    notify(g, 'La garnison tient ce fanion', 440)
  } else if (verb === 'escort') {
    b.follow = b.follow === id ? -1 : id
    notify(g, b.follow === id ? 'La garnison te suit' : 'La garnison retourne au fanion', 440)
  }
}
function settleCrew(g) {
  const b = g.base
  while (b.guards.length > barracks(g) + 0) b.guards.pop()
  for (const k of Object.keys(b.jobs)) while (b.jobs[k] > 0 && busy(g) > hands(g)) b.jobs[k]--
}
export const canRecall = (g, id) => {
  const p = g.players[id]
  return g.time >= 540 && !atHome(g, p) && p.hp > 0 && !g.boss && !g.saga.fight && !p.y && !g.button.held.includes(id) && !g.boat.crew.includes(id) && !g.enemies.some((e) => dist(e, p) < 7)
}

export const canEat = (g, id) => {
  const p = g.players[id]
  return p.hp > 0 && p.hp < stamina(g) * 0.75 && !(p.ate > 0) && (g.bag.shroom || 0) >= 2
}

/* ---------- Contracts ---------- */
const wants = (g) => {
  const b = g.base,
    h = b.heart,
    size = 1 + 0.55 * (h - 1)
  const list = [
    ['wood', 40 * size],
    ['fiber', 30 * size],
    ['grain', 36 * size],
    ['slay', 9 + 3 * h],
    ['build', 2 + floor(h / 3)],
    ['prowl', 5 + h],
  ]
  if (h >= 2) list.push(['humus', 8 * size], ['hold', 1])
  rare.forEach((k, i) => (g.saga.camps[i] || g.saga.seen[i]) && list.push([k, 8 * size]))
  return list
}
export function newTasks(g) {
  const b = g.base,
    list = wants(g)
  b.tasks = b.tasks.filter((t) => t.d < t.n && t.day > g.day - 3)
  for (let i = 0; b.tasks.length < 3 && i < 30; i++) {
    const [k, n] = list[floor(hash(g.day, i + b.done, b.seed % 991) * list.length)]
    if (b.tasks.some((t) => t.k === k)) continue
    b.tasks.push({ k, n: max(1, round(n)), d: 0, day: g.day })
  }
}
export const taskPay = (g) => ({ grain: 10 + 6 * g.base.heart, thorn: 3 + 2 * g.base.heart, ...(g.base.done % 3 === 2 ? { shard: 1 } : { wood: 12 * g.base.heart }) })
function reward(g, t) {
  const win = taskPay(g)
  for (const [k, n] of Object.entries(win)) gain(g, k, n)
  g.base.done++
  notify(g, 'Contrat rempli  ·  ' + Object.entries(win).map(([k, n]) => '+' + n + ' ' + goods[k].toLowerCase()).join(', '), 880)
}

/* ---------- One second of ordinary life ---------- */
// What the workshops leave for the builders. It follows the stump, not the size of the stores.
const spared = (g, k) => (k === 'fiber' || k === 'wood' ? min(cap(g) * 0.4, 25 + 22 * g.base.heart) : k === 'honey' ? min(cap(g) * 0.12, 4 + 4 * g.base.heart) : 0)
function second(g) {
  const b = g.base,
    night = isNight(g),
    work = perk(g, 'craft') * (g.built.lift ? 1.25 : 1),
    top = cap(g)
  for (const v of b.items) {
    const c = crafts[v.k]
    if (!c || !ready(v) || v.o) continue
    const [out, n] = c.to
    if ((g.bag[out] || 0) >= (out === 'grain' ? top : min(top, shelf(b.heart)))) continue
    // Workshops only take from the upper part of the pile: the builders come first.
    if (!v.c) {
      if (Object.entries(c.from).some(([k, m]) => (g.bag[k] || 0) < m + spared(g, k))) continue
      for (const [k, m] of Object.entries(c.from)) g.bag[k] -= m
    }
    v.c = (v.c || 0) + (pace(v.l) * work) / c.time
    if (v.c >= 1) {
      v.c = 0
      gain(g, out, n)
    }
  }
  // A ruined lodge keeps part of its crew at home.
  const skill = min(1, hands(g) / max(1, busy(g))) * perk(g, 'hands') * (1 + 0.08 * (best(g, 'nest') - 1)) * (g.built.lift ? 1.25 : 1)
  for (const [k, n] of Object.entries(b.jobs)) {
    if (!n) continue
    if (k === 'mend') {
      const hurtOnes = b.items.filter((v) => !v.b && v.h < solidity(g, v)).sort((x, y) => x.h / health(x.k, x.l) - y.h / health(y.k, y.l))
      for (let i = 0; i < min(n, hurtOnes.length); i++) {
        const v = hurtOnes[i]
        if (v.h <= 0) b.rev++
        v.h = min(solidity(g, v), v.h + health(v.k, v.l) * 0.012 * skill)
      }
      if (!hurtOnes.length && g.hp < heartMax(g)) g.hp = min(heartMax(g), g.hp + n * 0.6 * g.base.heart)
      continue
    }
    if (night) continue
    const each = common.includes(k) ? (k === 'humus' ? 0.05 : 0.11) : 0.028
    b.acc[k] = (b.acc[k] || 0) + n * each * skill * (1 + 0.12 * (b.heart - 1))
    const whole = floor(b.acc[k])
    if (whole) {
      b.acc[k] -= whole
      gain(g, k, whole)
    }
  }
}
export function advanceBase(g, players, dt) {
  const b = g.base
  syncYard(g)
  if (!b.tasks.length) newTasks(g)
  for (const [id, p] of players.entries()) {
    p.stow = max(0, (p.stow || 0) - dt)
    p.ate = max(0, (p.ate || 0) - dt)
    if (p.hp <= 0) continue
    const near = atHome(g, p)
    if (near && load(p)) unload(g, id)
    // The hearth mends the foxes who stay inside the ring.
    if (near && best(g, 'hearth') && !isNight(g)) p.calm = max(p.calm || 0, 5.1)
    for (const d of b.drops)
      if (!d.got && dist(d, p) < 1.7) {
        const free = near ? 1e9 : packRoom(g) - load(p)
        if (free < 1) continue
        let left = free
        p.pack = { ...p.pack }
        for (const k in d.b) {
          const n = min(left, d.b[k])
          p.pack[k] = (p.pack[k] || 0) + n
          d.b[k] -= n
          left -= n
        }
        d.got = !Object.values(d.b).some((n) => n > 0)
        notify(g, 'Baluchon retrouvé', 784)
      }
  }
  if (b.drops.some((d) => d.got)) b.drops = b.drops.filter((d) => !d.got)
  for (const v of b.items) {
    if (!(v.b > 0)) continue
    const helpers = players.filter((p) => p.hp > 0 && dist(p, v) < kinds[v.k].r + 3.2).length
    v.b = max(0, v.b - dt * (1 + 1.6 * helpers) * (1 + 0.15 * (b.jobs.mend || 0)))
    if (!v.b) {
      v.h = solidity(g, v)
      b.rev++
      notify(g, kinds[v.k].name + (v.l > 1 ? '  ·  niveau ' + v.l : '  ·  en place'), 784)
    }
  }
  b.beat += dt
  while (b.beat >= 1) {
    b.beat -= 1
    second(g)
  }
  advanceGuards(g, players, dt)
  if (g.time >= 600 && g.time - dt < 600) notify(g, b.rest ? 'Le soir tombe. Cette nuit sera calme.' : (redNight(g.day) ? 'Lune rouge ! ' : 'Le soir tombe. ') + 'Ils viendront par ' + fromWhere(g) + '.', redNight(g.day) ? 147 : 392)
}

/* ---------- The way through the camp ----------
   A small grid around the stump. Every cell knows how far the bark is, counting
   the time needed to break what stands in the way. */
const cell = 1.2,
  N = 76,
  half = (N * cell) / 2
const field = { key: '', cost: new Float32Array(N * N), owner: new Int32Array(N * N), wall: null }
const cellOf = (x, z) => {
  const u = floor((x - home.x + half) / cell),
    v = floor((z - home.z + half) / cell)
  return u < 0 || v < 0 || u >= N || v >= N ? -1 : u * N + v
}
const centre = (i) => ({ x: home.x - half + (floor(i / N) + 0.5) * cell, z: home.z - half + ((i % N) + 0.5) * cell })
const around = [-1, 1, -N, N, -N - 1, -N + 1, N - 1, N + 1]
export function plot(g) {
  const key = g.base.seed + ':' + g.base.rev
  if (field.key === key) return field
  field.key = key
  if (!field.wall) {
    field.wall = new Uint8Array(N * N)
    for (let i = 0; i < N * N; i++) {
      const c = centre(i)
      if (lake(c.x, c.z) < 8.4 || obstacles.near(c.x, c.z, 0.42).some((o) => dist(o, home) > 0.1)) field.wall[i] = 1
    }
  }
  const { cost, owner, wall } = field
  cost.fill(1e9)
  owner.fill(0)
  for (const v of g.base.items) {
    if (flat(v.k) || v.h <= 0 || kinds[v.k].group === 'decor') continue
    for (const d of discs(v)) {
      const n = ceil(d.r / cell)
      for (let u = -n; u <= n; u++)
        for (let w = -n; w <= n; w++) {
          const i = cellOf(d.x + u * cell, d.z + w * cell)
          if (i >= 0 && dist(centre(i), d) < max(d.r, 0.62) + 0.28) owner[i] = v.i
        }
    }
  }
  // Buckets instead of a sorted heap: the steps are short and bounded.
  const buckets = [[]]
  const push = (i, c) => {
    cost[i] = c
    const k = round(c * 2)
    while (buckets.length <= k) buckets.push([])
    buckets[k].push(i)
  }
  for (let i = 0; i < N * N; i++) if (dist(centre(i), home) < 4.1) push(i, 0)
  for (let k = 0; k < buckets.length; k++)
    for (let q = 0; q < buckets[k].length; q++) {
      const i = buckets[k][q]
      if (round(cost[i] * 2) !== k) continue
      const v = i % N
      for (let n = 0; n < 8; n++) {
        const j = i + around[n],
          w = j % N
        if (j < 0 || j >= N * N || abs(w - v) > 1 || wall[j]) continue
        // No slipping between two diagonal posts.
        const c = cost[i] + (n < 4 ? 1 : 1.42) + (owner[j] ? 7 : 0)
        if (c < cost[j] - 0.01) push(j, c)
      }
    }
  return field
}

/* ---------- Night ---------- */
const letters = { i: 'imp', s: 'slug', a: 'spider', w: 'wasp', p: 'pede', b: 'brute' }
const symbol = Object.fromEntries(Object.entries(letters).map(([a, b]) => [b, a]))
export function compose(g, wave) {
  const b = g.base,
    t = b.threat,
    pickOne = (n) => hash(g.day * 7 + wave, n, b.seed % 983)
  let left = budget(t) * (0.8 + 0.2 * wave) * (g.duo ? 1.35 : 1) * (b.alone ? 0.5 : 1),
    out = ''
  const list = Object.entries(beasts).filter(([, o]) => o.from <= t)
  for (let i = 0; left >= 2 && i < 40; i++) {
    const open = list.filter(([, o]) => o.cost <= left + 0.5)
    if (!open.length) break
    // Bigger beasts become usual once the camp has met them.
    const total = open.reduce((n, [, o]) => n + 1 + min(1.4, (t - o.from) * 0.12), 0)
    let r = pickOne(i) * total
    for (const [k, o] of open)
      if ((r -= 1 + min(1.4, (t - o.from) * 0.12)) <= 0 || k === open[open.length - 1][0]) {
        out += symbol[k]
        left -= o.cost
        break
      }
  }
  return out
}
export function emerge(g, kind, x, z, more = {}) {
  const o = beasts[kind],
    t = g.base.threat,
    hp = round(o.hp * toughness(t) * (more.life || 1))
  delete more.life
  g.enemies.push({ id: g.nextEnemy++, x, z, angle: atan2(home.x - x, home.z - z), kind, spider: kind === 'spider', hp, max: hp, cool: 0, flash: 0, s: 'rise', t: 0.7, ...more })
}
export const mustered = (g) => g.enemies.filter((e) => !e.wild).length
function gate(g, a) {
  const f = plot(g),
    r = reachOf(g) + 10
  // Start on dry, open ground that really leads to the stump.
  for (let i = 0; i < 40; i++) {
    const o = a + (i % 2 ? 1 : -1) * ceil(i / 2) * 0.12,
      d = r - (i > 20 ? 3 : 0) + (hash(g.nextEnemy, i, 9) - 0.5) * 3,
      x = home.x + sin(o) * d,
      z = home.z + cos(o) * d,
      c = cellOf(x, z)
    if (c >= 0 && f.cost[c] < 1e8) return { x, z }
  }
  return { x: home.x + sin(a) * 9, z: home.z + cos(a) * 9 }
}
export function nightfall(g) {
  const b = g.base
  b.queue = ''
  b.waves = waves(b.threat)
  b.alone = g.players.slice(0, g.duo ? 2 : 1).every((p) => dist(p, home) > 60)
  b.broken = 0
  g.wave = 0
}
export const chiefOf = (g) => chiefs[(floor(g.day / 5) - 1 + 50) % 5]
export function advanceSiege(g, players, dt) {
  const b = g.base
  // A new wave leaves when the last one is thin, or when its hour has come.
  const span = 200 / b.waves,
    since = g.time - 726
  if (g.wave < b.waves && !b.queue && since >= 0 && (since >= span * g.wave || (g.wave && mustered(g) <= 1 && since > (b.spawnAt || 0) + 3))) {
    b.queue = compose(g, g.wave)
    g.wave++
    if (g.wave === b.waves && redNight(g.day)) b.queue += '*'
    notify(g, 'Vague ' + g.wave + ' sur ' + b.waves + '  ·  par ' + fromWhere(g), 165)
    b.gap = 0.8
  }
  if (b.queue && (b.gap -= dt) <= 0 && mustered(g) < 15) {
    const c = b.queue[0],
      ways = lanes(g),
      way = ways[b.queue.length % ways.length]
    const at = gate(g, way)
    if (c === '*') {
      const [kind, name, big, life] = chiefOf(g)
      emerge(g, kind, at.x, at.z, { big, wide: big * 0.55, life: life * (g.duo ? 1.4 : 1), name, t: 1.4 })
      notify(g, name + ' approche !', 110)
    } else emerge(g, letters[c], at.x, at.z)
    b.queue = b.queue.slice(1)
    b.gap = 0.75
    b.spawnAt = since
  }
  const f = plot(g)
  for (const e of g.enemies) if (!e.wild) prowl(g, e, players, f, dt)
  const list = g.enemies
  for (let i = 0; i < list.length; i++)
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i],
        c = list[j]
      if (a.wild || c.wild) continue
      const d = dist(a, c),
        r = 1.15 + (a.wide || 0) + (c.wide || 0)
      if (d < r && d > 0.001) {
        const k = ((r - d) / d) * 0.2
        a.x += (a.x - c.x) * k
        a.z += (a.z - c.z) * k
        c.x -= (a.x - c.x) * k
        c.z -= (a.z - c.z) * k
      }
    }
  defend(g, dt)
  if (g.hp <= 0) return 'lost'
  if (g.time >= 960) return 'won'
  if (g.wave >= b.waves && !b.queue && !mustered(g)) return 'won'
  return ''
}
function face(e, x, z, dt, rate = 8) {
  const d = atan2(sin(atan2(x - e.x, z - e.z) - e.angle), cos(atan2(x - e.x, z - e.z) - e.angle))
  e.angle += clamp(d, -rate * dt, rate * dt)
}
const pieceAt = new Map()
function bodyOf(g, i) {
  // The closest live piece with this number; the map is rebuilt when the camp changes.
  if (pieceAt.key !== yard.key || pieceAt.home !== g.base.items) {
    pieceAt.clear()
    for (const v of g.base.items) pieceAt.set(v.i, v)
    pieceAt.key = yard.key
    pieceAt.home = g.base.items
  }
  return pieceAt.get(i)
}
const gapTo = (e, v) => min(...discs(v).map((d) => dist(e, d) - d.r)) - (e.wide || 0)
function prowl(g, e, players, f, dt) {
  const o = beasts[e.kind],
    rage = ferocity(g.base.threat) * (e.big ? 1.5 : 1)
  e.flash = max(0, e.flash - dt)
  e.t -= dt
  if (e.sting > 0) e.sting -= dt
  if (e.s === 'rise' || e.s === 'stun') {
    if (e.t <= 0) e.s = 'chase'
    return
  }
  const slow = 1 - (e.slow || 0)
  e.slow = 0
  const body = nearest(e, [...players, ...g.base.guards], (p) => p.hp > 0 && !(p.y > 3 && !o.air) && !(p.inv > 0.6))
  const bodyGap = body ? dist(e, body) - (e.wide || 0) : 99
  // What is in front: a fox, a guard, a piece that bars the way, or the bark itself.
  let aim = null,
    prey = null
  if (body && bodyGap < o.sight + (body.k === 'shield' ? 4 : 0) + (e.grudge > 0 ? 6 : 0)) {
    aim = body
    prey = 'body'
  }
  if (e.grudge > 0) e.grudge -= dt
  const here = cellOf(e.x, e.z)
  let goal = home
  if (!prey) {
    if (o.air) {
      // Wings pass above the walls and dive at the machines first.
      let v = e.goal && bodyOf(g, e.goal)
      if (!v || v.h <= 0) {
        v = nearest(e, g.base.items, (v) => v.h > 0 && ['turret', 'sling', 'lens', 'lamp', 'hive'].includes(v.k))
        e.goal = v ? v.i : 0
      }
      if (v) {
        aim = v
        prey = 'piece'
      }
    } else if (here >= 0) {
      let low = here
      for (const n of around) {
        const j = here + n
        if (j >= 0 && j < N * N && f.cost[j] < f.cost[low]) low = j
      }
      const v = f.owner[low] ? bodyOf(g, f.owner[low]) : f.owner[here] ? bodyOf(g, f.owner[here]) : null
      if (v && v.h > 0 && gapTo(e, v) < o.reach * 0.55 + 0.35) {
        aim = v
        prey = 'piece'
      } else if (low !== here) goal = centre(low)
    }
    if (!prey && dist(e, home) - (e.wide || 0) < 3.05 + o.reach * 0.55 + 0.3) {
      aim = home
      prey = 'heart'
    }
  }
  const gap = prey === 'body' ? bodyGap : prey === 'piece' ? gapTo(e, aim) : prey === 'heart' ? dist(e, home) - 3.05 - (e.wide || 0) : 99
  const range = prey === 'body' ? o.reach : o.reach * 0.55 + 0.35
  const walk = (v) => {
    if (o.air) {
      e.x += sin(e.angle) * v * dt
      e.z += cos(e.angle) * v * dt
    } else move(e, sin(e.angle) * v * dt, cos(e.angle) * v * dt)
  }
  if (e.s === 'chase' || e.s === 'idle') {
    e.s = 'chase'
    const at = aim || goal
    face(e, at.x, at.z, dt)
    if (gap > range) walk(o.pace * slow * (e.big ? 0.8 : 1))
    else if (e.t <= 0) {
      e.s = 'wind'
      e.t = o.wind * (e.big ? 1.6 : 1)
    }
  } else if (e.s === 'wind') {
    if (aim && e.t > 0.14) face(e, aim.x, aim.z, dt, 5)
    if (e.t <= 0) {
      e.s = 'lunge'
      e.t = 0.3
      e.bit = false
    }
  } else if (e.s === 'lunge') {
    if (prey === 'body') walk(7 * slow)
    if (!e.bit && gap < range + 0.5) {
      e.bit = true
      const width = e.big ? 2.6 : 0
      if (prey === 'heart') {
        g.hp = max(0, g.hp - o.ram * rage)
        g.base.thud = (g.base.thud || 0) + 1
      } else if (prey === 'piece') batter(g, aim, o.ram * rage, e)
      else if (prey === 'body')
        for (const p of width ? [...players, ...g.base.guards].filter((v) => v.hp > 0 && dist(v, e) < width + (e.wide || 0)) : [aim]) bite(g, p, o.bite * rage, e)
    }
    if (e.t <= 0) {
      e.s = 'chase'
      e.t = o.rest * (0.8 + 0.4 * hash(e.id, round(g.time), 5))
      if (e.big && hash(e.id, round(g.time), 6) < 0.35 && mustered(g) < 11) {
        for (const s of [-1, 1]) emerge(g, 'imp', e.x + s * 1.8, e.z + 0.6)
        notify(g, e.name + ' appelle les siens', 165)
      }
    }
  }
}
function bite(g, p, v, e) {
  if (p.k) {
    if (p.k === 'shield') v *= 0.6
    p.hp = max(0, p.hp - v)
    p.f = 0.2
    return
  }
  if (p.inv > 0 || p.down > 0 || p.y > 1.4) return
  p.hp = max(0, p.hp - round(v))
  p.inv = 0.75
  p.calm = 0
  const d = dist(p, e) || 1
  move(p, ((p.x - e.x) / d) * 0.8, ((p.z - e.z) / d) * 0.8)
  if (!p.hp) {
    p.down = 7
    p.ride = false
    g.button.held = g.button.held.filter((id) => g.players[id] !== p)
  }
}
function batter(g, v, n, e) {
  v.h = max(0, v.h - n)
  v.f = ((v.f || 0) + 1) % 100
  if (v.k === 'wall') wound(g, e, effect.wall(v.l).sting * perk(g, 'spark'))
  if (v.h <= 0) {
    g.base.rev++
    g.base.broken = (g.base.broken || 0) + 1
    notify(g, kinds[v.k].name + ' en ruine', 131)
  }
}
// Damage from the defences. The caller of slain() removes the body.
// Light burns without a break: it must not whiten the beast like a blow does.
export function wound(g, e, v, burn = false) {
  if (e.hp <= 0) return
  e.hp -= v
  if (!burn) e.flash = max(e.flash, 0.12)
  if (e.hp <= 0) {
    const i = g.enemies.indexOf(e)
    if (i >= 0) g.enemies.splice(i, 1)
    slain(g, e)
  }
}
export function slain(g, e) {
  if (e.wild) {
    tally(g, 'prowl')
    return
  }
  const o = beasts[e.kind]
  if (!o) return
  tally(g, 'slay')
  gain(g, 'thorn', o.loot * (1 + floor(g.base.threat / 15)))
  gain(g, 'grain', 1)
  if (e.big) {
    const n = 2 + floor(g.base.threat / 12)
    gain(g, 'shard', n)
    gain(g, 'thorn', 10 + g.base.threat)
    g.base.tally.chief = (g.base.tally.chief || 0) + 1
    notify(g, e.name + ' tombe  ·  +' + n + ' éclats de lune', 880)
  }
}
function defend(g, dt) {
  const b = g.base,
    force = perk(g, 'spark')
  const foes = g.enemies.filter((e) => !e.wild && e.s !== 'rise')
  for (const v of b.items) {
    if (!ready(v)) continue
    if (v.k === 'turret' || v.k === 'sling') {
      const o = effect[v.k](v.l)
      v.w = max(0, (v.w || 0) - dt)
      if (v.w > 0) continue
      let target = null,
        close = 1e9
      for (const e of foes) {
        if (e.hp <= 0 || dist(e, v) > o.range || (v.k === 'sling' && (beasts[e.kind].air || dist(e, v) < 3.5))) continue
        const d = dist(e, home)
        if (d < close) ((close = d), (target = e))
      }
      if (!target) continue
      const fed = g.bag.grain > 0
      // One seed is split in three shots.
      v.n = ((v.n || 0) + 1) % 3
      if (fed && !v.n) g.bag.grain--
      v.w = o.wait * (fed ? 1 : 2.4)
      v.t = tenth(atan2(target.x - v.x, target.z - v.z))
      const far = v.k === 'sling'
      g.arrows.push({ x: v.x, z: v.z, tx: target.x, tz: target.z, t: far ? 0.6 : 0.24, high: true, k: far ? 2 : 1 })
      if (far) for (const e of foes) dist(e, target) < o.blast + (e.wide || 0) && !beasts[e.kind].air && wound(g, e, o.hit * force)
      else wound(g, target, o.hit * force)
    } else if (v.k === 'lens') {
      const o = effect.lens(v.l)
      let e = v.e && foes.find((q) => q.id === v.e && q.hp > 0 && dist(q, v) < o.range)
      if (!e) {
        e = foes.reduce((m, q) => (q.hp > 0 && dist(q, v) < o.range && (!m || q.max > m.max) ? q : m), null)
        v.e = e ? e.id : 0
      }
      if (e) wound(g, e, o.hit * force * dt, true)
    } else if (v.k === 'lamp') {
      const o = effect.lamp(v.l)
      for (const e of foes)
        if (dist(e, v) < o.range) {
          e.slow = max(e.slow || 0, e.big ? o.slow * 0.5 : o.slow)
          wound(g, e, o.hit * force * dt, true)
        }
    } else if (v.k === 'trap') {
      const o = effect.trap(v.l)
      for (const e of foes) {
        if (beasts[e.kind].air || dist(e, v) > 1.45 + (e.wide || 0)) continue
        e.slow = max(e.slow || 0, o.slow)
        if (!(e.sting > 0)) {
          e.sting = 1.6
          wound(g, e, o.hit * force)
          v.h = max(0, v.h - 2.5 * ferocity(b.threat))
          v.f = ((v.f || 0) + 1) % 100
          if (!v.h) b.rev++
        }
      }
    }
  }
}

/* ---------- Garrison ---------- */
export const guardMax = (g, t) => round(troops[t.k].hp * drill(max(1, best(g, 'barrack'))) * perk(g, 'bark'))
function advanceGuards(g, players, dt) {
  const b = g.base
  if (!b.guards.length) return
  const level = max(1, best(g, 'barrack')),
    lead = b.follow >= 0 && players[b.follow]?.hp > 0 ? players[b.follow] : null
  b.guards.forEach((t, n) => {
    const o = troops[t.k]
    t.c = max(0, t.c - dt)
    t.f = max(0, (t.f || 0) - dt)
    if (t.hp <= 0) {
      t.s = 'down'
      return
    }
    // Lead them too far, too fast, and they go home on their own.
    let post = lead && !lead.ride && !lead.glide ? lead : b.flag
    if (lead && dist(t, lead) > 42) post = b.flag
    if (dist(t, post) > 60) Object.assign(t, { x: door.x + (n % 4) - 1.5, z: door.z + 2 + (n >> 2) })
    const ring = 1.7 + (n >> 2) * 1.2 + (t.k === 'archer' ? 1 : 0),
      a = n * 1.57 + (n >> 2) * 0.8,
      at = { x: post.x + sin(a) * ring, z: post.z + cos(a) * ring }
    const foe = nearest(t, g.enemies, (e) => e.hp > 0 && e.s !== 'rise' && dist(e, post) < (t.k === 'archer' ? 13 : 9) && !(beasts[e.kind]?.air && t.k !== 'archer') && !(e.wild && !lead && dist(e, home) > 40))
    const go = (x, z, speed) => {
      const d = hypot(x - t.x, z - t.z)
      if (d < 0.25) return 0
        t.a = atan2(x - t.x, z - t.z)
      move(t, sin(t.a) * min(d, speed * dt), cos(t.a) * min(d, speed * dt))
      return 1
    }
    if (t.s === 'hit' && t.c > o.wait - 0.32) return
    if (foe) {
      const d = dist(t, foe) - (foe.wide || 0)
      t.a = atan2(foe.x - t.x, foe.z - t.z)
      if (d > o.range) {
        t.s = 'run'
        go(foe.x, foe.z, o.speed)
      } else if (t.c <= 0) {
        t.c = o.wait
        t.s = 'hit'
        const v = o.hit * drill(level) * perk(g, 'spark')
        if (t.k === 'archer') g.arrows.push({ x: t.x, z: t.z, tx: foe.x, tz: foe.z, t: 0.24, k: 3 })
        foe.grudge = 2
        if (foe.wild) {
          foe.hp -= v
          foe.flash = 0.15
          if (foe.hp <= 0) {
            const i = g.enemies.indexOf(foe)
            if (i >= 0) g.enemies.splice(i, 1)
            tally(g, 'prowl')
          }
        } else wound(g, foe, v)
      } else t.s = 'idle'
    } else t.s = go(at.x, at.z, lead ? 8.6 : o.speed) ? 'run' : 'idle'
  })
}

/* ---------- Morning ---------- */
export function daybreak(g, won) {
  const b = g.base
  b.queue = ''
  b.gap = 0
  b.guards.forEach((t) => {
    if (t.hp <= 0) Object.assign(t, { x: door.x, z: door.z + 1.8 })
    t.hp = guardMax(g, t)
    t.s = 'idle'
  })
  g.enemies = g.enemies.filter((e) => e.wild)
  if (won === undefined) {
    b.rest = false
    return
  }
  if (won) {
    if (!b.broken) tally(g, 'hold')
    b.lost = 0
    b.rest = false
    // The nights only harden while they are easy: a camp that bled keeps the same opponent.
    if (b.broken <= 2 + b.heart * 0.6 && g.hp > heartMax(g) * 0.55) b.threat = min(ceiling(b.heart), b.threat + 1)
    b.best = max(b.best, b.threat)
    const wood = 6 + 6 * b.heart
    gain(g, 'wood', wood)
    g.hp = min(heartMax(g), g.hp + heartMax(g) / 4)
    return 'La souche a tenu  ·  +' + wood + ' bois'
  }
  b.lost++
  b.rest = true
  b.threat = max(1, b.threat - 2)
  for (const k of common) g.bag[k] = ceil((g.bag[k] || 0) * 0.8)
  g.hp = heartMax(g) / 2
  return 'Le Cœur s’est éteint. Un cinquième des réserves est perdu.'
}

/* ---------- What to do next ---------- */
function find(g, p, type) {
  return nearest(p, loot, (v) => v.type === type && available(g, v))
}
export function fetchFor(g, p, cost) {
  const miss = lack(g, cost)
  if (!miss.length) return null
  const carried = (k) => (p.pack || {})[k] || 0
  const open = miss.filter(([k, n]) => (g.bag[k] || 0) + carried(k) < n)
  if (!open.length) return ['Rapporte ton sac', door]
  // What can be picked up comes before what the workshops are still making.
  const [k, n] = open.find(([m]) => stock[m]) || open[0],
    have = (g.bag[k] || 0) + carried(k)
  if (load(p) >= packRoom(g)) return ['Sac plein · rentre', door]
  if (stock[k]) {
    const at = find(g, p, k)
    if (at) return [goods[k] + ' ' + have + '/' + n, at]
  }
  if (k === 'thorn') return ['Épines ' + have + '/' + n + ' · tiens la nuit', door]
  const maker = Object.entries(crafts).find(([, c]) => c.to[0] === k)
  if (maker) {
    const [who, c] = maker
    if (!count(g, who)) return fetchFor(g, p, price(who, 1)) || ['Bâtis : ' + kinds[who].name, door]
    const raw = lack(g, Object.fromEntries(Object.entries(c.from).map(([m, q]) => [m, spared(g, m) + q * 6]))).find(([m]) => stock[m] || m === 'honey')
    if (raw?.[0] === 'honey') return fetchFor(g, p, { honey: raw[1] })
    if (raw) {
      const at = find(g, p, raw[0])
      if (at) return [goods[raw[0]] + ' pour : ' + goods[k].toLowerCase(), at]
    }
    return [goods[k] + ' ' + have + '/' + n + ' · en cours', door]
  }
  return ['Améliore la souche', door]
}
export function nextStep(g, p) {
  const b = g.base
  if (isNight(g) && !b.rest) {
    const e = nearest(p, g.enemies, (v) => !v.wild)
    return e ? ['Défends la souche', e] : ['Prépare-toi', b.flag]
  }
  const wip = b.items.find((v) => v.b > 0)
  const step = (k, n = 1) => {
    if (count(g, k) >= n) return null
    return fetchFor(g, p, price(k, 1)) || ['Bâtis : ' + kinds[k].name, door]
  }
  const early = step('bench') || step('wall', 2) || step('turret') || step('store')
  if (early) return wip && dist(wip, p) < 14 && early[1] === door ? ['Reste près du chantier', wip] : early
  if (g.wins < 1) return g.time >= 600 ? ['La nuit approche', b.flag] : ['Prépare la nuit', door]
  const h = b.heart + 1
  if (b.heart >= 2) {
    const more = step('nest') || step('barrack') || step('plot')
    if (more) return more
    if (b.heart >= 3) {
      const third = step('aphid')
      if (third) return third
    }
    if (hands(g) > busy(g)) return ['Donne du travail aux porteurs', door]
  }
  const need = fetchFor(g, p, heartPrice(h))
  if (need) return need
  if (g.wins < heartNights(h)) return ['Tiens ' + (heartNights(h) - g.wins) + ' nuits de plus', door]
  return ['Améliore le Cœur : ' + roman(h), door]
}
export function pieceNear(g, p) {
  let bestOne = null,
    close = 1.7
  for (const v of g.base.items) {
    if (abs(v.x - p.x) > 5 || abs(v.z - p.z) > 5) continue
    const d = min(...discs(v).map((o) => dist(o, p) - o.r))
    if (d < close) ((close = d), (bestOne = v))
  }
  return bestOne
}
export { goods, landAt, ground, isNear }
