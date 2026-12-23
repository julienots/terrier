// All distances are expressed in garden units. Both phones render the same terrain.
import {
  worldRadius,
  waterLevel,
  outerHeight,
  bridges,
  lands,
  props,
  propDiscs,
  plantTrees,
  plantRocks,
  hash,
  footprints,
  cistern,
  cisternCamp,
  landWeights,
} from './lands.js'
export { worldRadius, waterLevel }
export const home = { x: -3, z: 0 },
  door = { x: -3, z: 3.65 }
export const sites = [
  ['Clairière du dé', -10, 9, 294, '#e7b052'],
  ['Potager penché', 34, -10, 440, '#ea8552'],
  ['Mare aux roseaux', 25, 27, 330, '#80e4db'],
  ['Compost chaud', -8, 43, 349, '#ffc156'],
  ['Remise à couture', -42, 18, 262, '#f28a85'],
  ['Mur de lierre', -35, -28, 392, '#bcd978'],
  ['Grand chêne', 8, -46, 494, '#f1d778'],
].map(([name, x, z, tone, color], id) => ({ name, x, z, tone, id, color }))
// The first clearing. Everything beyond it belongs to the eight lands.
export const innerRadius = 90
// These outposts belong to a separate exploration challenge. The seven notes keep their IDs.
export const outposts = [
  ['Moulin des samares', 'Moulin', 0, -76, 0xe68b3f],
  ['Serre aux papillons', 'Serre', 76, 0, 0x68c5aa],
  ['Orangeraie', 'Verger', 0, 76, 0xfa9945],
  ['Carillon des mousses', 'Carillon', -76, 0, 0x81bdee],
].map(([name, label, x, z, color], id) => ({ name, label, x, z, color, id, angle: Math.atan2(-x, -z) }))
export const regions = [...sites, ...outposts]
export const valves = [
  { id: 0, name: 'Vanne de la pelle', x: 8, z: -9 },
  { id: 1, name: 'Vanne de la berge', x: 16, z: 12 },
]
export const springs = [
  { x: -1, z: 11.2 },
  { x: 11, z: 8 },
  { x: -21, z: 20 },
  { x: 19, z: -16 },
  { x: -20, z: -24 },
  { x: 9, z: 33 },
  { x: -38, z: 5 },
  { x: 6, z: -33 },
  { x: -4, z: -62 },
  { x: 62, z: -4 },
  { x: 4, z: 62 },
  { x: -62, z: 4 },
  { x: 50, z: -51 },
  { x: 50, z: 51 },
  { x: -50, z: 51 },
  { x: -50, z: -51 },
].map((pt) => ({ ...pt, name: 'Fleur de samare' }))
export const dock = { x: 17.65, z: 17, name: 'Ponton de la mare' }
export const mooring = { x: 19.55, z: 17 }
export const cork = { x: 31.1, z: 16.5, name: 'Bouchon flottant' }
export const shore = { x: 25, z: 30.3 }
export const packet = { x: 19.7, z: -12.6, name: 'Sachet de graines' }
export const launchFlower = springs[3]
export const clip = { x: 29.8, z: -10.2, name: 'Pince de zinc' }
export const nest = { x: 34, z: -6.6 }
export const spools = [-1, 1].map((side, id) => ({ id, x: nest.x + side * 3.6, z: nest.z + 0.6 }))
export const isSpring = (p) => (Math.hypot(p.x, p.z) < 94 ? springs : blossoms).some((o) => isNear(p, o, 1.66))
export const maxHealth = (g) => (g.built.heart ? 400 : 300)
export const totalWaves = (g) => (g.built.heart ? 3 : 2)
export const fullyOpen = (g) => g.valves.every(Boolean)
export function rng(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const clamp = (v, l, h) => Math.max(l, Math.min(v, h))
export const lake = (x, z) => Math.hypot((x - 26) * 0.85, z - 17)
function innerHeight(x, z, d) {
  const hill =
    1.65 * Math.sin(x * 0.15) * Math.cos(0.12 * z) +
    0.8 * Math.sin(0.28 * z + x * 0.07) +
    0.25 * Math.cos(x * 0.42 + z * 0.22)
  const outer = clamp((d - 51) / 19, 0, 1)
  const ridges =
    outer * (1.9 + 1.6 * Math.cos(0.113 * x + 0.058 * z) + 1.4 * Math.sin(z * 0.124 - x * 0.077))
  const h = hill * clamp((d - 10) / 14, 0, 1) + ridges
  // Level the clearings around the foundations and blend into the existing paths.
  if (d > 60) {
    const gap = Math.hypot(Math.max(Math.abs(x), Math.abs(z)) - 78.5, Math.min(Math.abs(x), Math.abs(z)))
    const f = clamp((16.5 - gap) / 9, 0, 1)
    return h + (1.15 - h) * f * f * (3 - 2 * f)
  }
  const wet = clamp((lake(x, z) - 6.5) / 4, 0, 1)
  return h * wet - 0.75 * (1 - wet)
}
export function height(x, z) {
  const d = Math.hypot(x, z)
  if (d < 98) return innerHeight(x, z, d)
  if (d > 128) return outerHeight(x, z)
  const t = (d - 98) / 30,
    k = t * t * (3 - 2 * t)
  return innerHeight(x, z, d) * (1 - k) + outerHeight(x, z) * k
}
// The rulers across the river carry the foxes above the water.
export function deck(x, z) {
  for (const b of bridges) {
    const dx = x - b.x,
      dz = z - b.z
    if (Math.abs(dx) > 20 || Math.abs(dz) > 20) continue
    const along = dx * Math.sin(b.angle) + dz * Math.cos(b.angle),
      side = dx * Math.cos(b.angle) - dz * Math.sin(b.angle)
    if (Math.abs(along) < b.long && Math.abs(side) < b.wide) return b.y
  }
  return -10
}
const swimLine = waterLevel - 0.66
export function floor(x, z) {
  const d2 = x * x + z * z
  if (d2 < 9604) return Math.max(height(x, z), lake(x, z) < 9 ? -0.28 : -10)
  const h = height(x, z)
  return h > 1.05 ? h : Math.max(h, swimLine, deck(x, z))
}
// 0 on dry land, 1 when the fox has to swim.
export function soak(x, z) {
  if (x * x + z * z < 9604) return lake(x, z) < 8 ? 0.5 : 0
  const h = height(x, z)
  if (h > waterLevel || deck(x, z) > 0) return 0
  return Math.min(1, (waterLevel - h) / 0.64)
}
// Coarse grid: a world this wide cannot test every trunk on every step.
export class Grid {
  constructor(list, cell = 16) {
    this.cell = cell
    this.map = new Map()
    this.widest = 0
    for (const o of list) this.add(o)
  }
  key(u, v) {
    return u * 4096 + v
  }
  add(o) {
    const k = this.key(Math.floor(o.x / this.cell), Math.floor(o.z / this.cell))
    if (!this.map.has(k)) this.map.set(k, [])
    this.map.get(k).push(o)
    this.widest = Math.max(this.widest, o.r || 0)
  }
  near(x, z, range, out = []) {
    out.length = 0
    const c = this.cell,
      r = range + this.widest
    for (let u = Math.floor((x - r) / c); u <= Math.floor((x + r) / c); u++)
      for (let v = Math.floor((z - r) / c); v <= Math.floor((z + r) / c); v++) {
        const list = this.map.get(this.key(u, v))
        if (list) for (const o of list) if ((o.x - x) ** 2 + (o.z - z) ** 2 < (range + (o.r || 0)) ** 2) out.push(o)
      }
    return out
  }
}
export function nearest(a, list, accept = () => true) {
  let best,
    range = Infinity
  for (const item of list) {
    const d = dist(a, item)
    if (d < range && accept(item)) {
      best = item
      range = d
    }
  }
  return best
}
export const solids = [{ ...home, r: 3.05 }]
const random = rng(504)
export const trees = []
for (let i = 0; i < 140; i++) {
  const t = i * 2.39,
    d = i < 58 ? 56 + random() * 6 : 20 + random() * 49
  const x = d * Math.cos(t),
    z = d * Math.sin(t),
    r = 0.95 + random() * 2.2
  if (
    lake(x, z) < 12 ||
    dist({ x, z }, nearest({ x, z }, sites)) < 9 ||
    Math.abs(x) < 4 ||
    Math.abs(z) < 3
  )
    continue
  const tree = { x, z, r }
  trees.push(tree)
  solids.push(tree)
}
export const landmarks = sites.map((s) => ({
  x: s.x,
  z: s.z - 3,
  r: [1.65, 1.3, 1.2, 1.8, 2, 2, 2.1][s.id],
}))
solids.push(...landmarks)
export const loot = [
  [1, 5.6, 'wood'],
  [4, 3, 'fiber'],
  [6, 1, 'wood'],
  [9, 4, 'fiber'],
  [5, 8, 'grain'],
  [-4, 8, 'grain'],
  [-8, 4, 'wood'],
  [-8, 7, 'fiber'],
  [-5, 12, 'wood'],
  [-1, 13, 'fiber'],
  [-1, -5, 'wood'],
  [3, -4, 'grain'],
].map(([x, z, type]) => ({ x, z, type }))
for (let i = 0; i < 140; i++) {
  const a = i * 2.4,
    d = 12 + random() * 38
  const p = { x: d * Math.sin(a), z: d * Math.cos(a), type: ['grain', 'wood', 'fiber'][i % 3] }
  if (
    lake(p.x, p.z) > 9 &&
    !solids.some((o) => dist(o, p) < o.r + 1) &&
    !loot.some((o) => dist(p, o) < 2)
  )
    loot.push(p)
}
// Open the flight corridor after generating loot to preserve existing save IDs.
for (const tree of [...trees]) {
  if (dist(tree, launchFlower) < 4.8) {
    trees.splice(trees.indexOf(tree), 1)
    solids.splice(solids.indexOf(tree), 1)
  }
}
// Append to preserve the stable numeric pickup IDs in older saves.
for (const [x, z] of [
  [37, -11],
  [40, -6],
  [29, -8],
  [-5, 42],
  [-12, 44],
])
  loot.push({ x, z, type: 'humus' })
// The old ring of trees is now a passable wood. Open four routes and generate
// the outer forest independently so legacy saves still point at the same loot.
for (const tree of [...trees]) {
  if (
    Math.hypot(tree.x, tree.z) > 52 &&
    (Math.min(Math.abs(tree.x), Math.abs(tree.z)) < tree.r + 4.4 ||
      springs.some((v) => dist(tree, v) < tree.r + 2.6))
  ) {
    trees.splice(trees.indexOf(tree), 1)
    solids.splice(solids.indexOf(tree), 1)
  }
}
solids.push({ x: sites[6].x, z: sites[6].z - 9, r: 4.7 })
const outerPick = rng(1827)
for (let i = 0; i < 130; i++) {
  const a = i * 2.39996,
    d = i < 74 ? 94 + outerPick() * 6 : 65 + outerPick() * 23
  const tree = { x: d * Math.sin(a), z: d * Math.cos(a), r: 1.04 + outerPick() * 1.97 }
  if (
    d < 93 &&
    (Math.min(Math.abs(tree.x), Math.abs(tree.z)) < tree.r + 4.5 ||
      outposts.some((v) => dist(v, tree) < 12) ||
      springs.some((v) => dist(v, tree) < tree.r + 2.4))
  )
    continue
  if (trees.some((v) => dist(tree, v) < tree.r + v.r + 1)) continue
  trees.push(tree)
  solids.push(tree)
}
for (const point of outposts)
  solids.push({ x: (point.x * 81) / 76, z: (point.z * 81) / 76, r: [2.55, 3.35, 1.05, 2.95][point.id] })
for (let i = 0; i < 115; i++) {
  const a = i * 2.4,
    d = 56 + outerPick() * 30
  const item = {
    x: d * Math.cos(a),
    z: d * Math.sin(a),
    type: ['wood', 'fiber', 'grain', 'grain', 'fiber', 'wood', 'humus'][i % 7],
  }
  if (
    solids.some((v) => dist(item, v) < v.r + 1.4) ||
    outposts.some((v) => dist(item, v) < 4) ||
    springs.some((v) => dist(item, v) < 2.5)
  )
    continue
  loot.push(item)
}
export const innerLoot = loot.length
// The eight lands: trees, boulders, human objects, flowers and forage.
export const wilds = plantTrees()
export const rocks = plantRocks(wilds)
solids.push(...wilds, ...rocks, ...propDiscs())
solids.push({ x: cistern.x, z: cistern.z, r: 2.6 })
for (const l of lands) solids.push({ ...l.heart, r: 2.2 })
export const obstacles = new Grid(solids)
const free = (x, z, r) => !obstacles.near(x, z, r).length
export const blossoms = []
const bloom = (x, z, land = -1) => {
  for (let i = 0; i < 24; i++) {
    const a = i * 2.4,
      d = i * 0.7,
      u = x + d * Math.sin(a),
      v = z + d * Math.cos(a)
    if (free(u, v, 2.4) && height(u, v) > waterLevel + 0.6) {
      const flower = { x: u, z: v, land, name: 'Fleur de samare' }
      blossoms.push(flower)
      return flower
    }
  }
}
// Eight drops of dew in every land. Two of them hang above a launching flower.
export const dew = []
for (const l of lands) {
  bloom(l.camp.x + 7, l.camp.z + 6, l.id)
  bloom(l.heart.x + 19, l.heart.z - 14, l.id)
  const near = props.filter((p) => footprints[p.kind].length && !p.float && dist(p, l) < 100)
  for (let i = 0; i < 8; i++) {
    let x,
      z,
      tries = 0
    do {
      const a = hash(l.id, i, 71 + tries) * Math.PI * 2
      if (i < 4 && near.length && tries < 14) {
        const p = near[(i * 3 + tries) % near.length],
          r = Math.max(...footprints[p.kind].map(([u, v, w]) => Math.hypot(u, v) + w)) * p.s + 1.3
        x = p.x + Math.sin(a) * r
        z = p.z + Math.cos(a) * r
      } else {
        const d = 38 + 66 * hash(i, l.id, 72 + tries)
        x = l.x + Math.sin(a) * d
        z = l.z + Math.cos(a) * d
      }
    } while (++tries < 60 && (!free(x, z, 0.9) || height(x, z) < waterLevel + 0.4 || dew.some((o) => dist(o, { x, z }) < 14)))
    let y = 1.05
    if (i > 5) {
      const f = bloom(x, z, l.id)
      if (f) [x, z, y] = [f.x, f.z, 5.4]
    }
    dew.push({ x, z, y, id: dew.length, land: l.id, name: 'Goutte de rosée' })
  }
}
bloom(cisternCamp.x - 7, cisternCamp.z + 5)
{
  const step = 13,
    n = Math.ceil(worldRadius / step),
    w = new Float64Array(8)
  for (let u = -n; u <= n; u++)
    for (let v = -n; v <= n; v++) {
      const x = (u + hash(u, v, 81)) * step,
        z = (v + hash(u, v, 82)) * step,
        d = Math.hypot(x, z)
      if (d < 98 || d > worldRadius - 8 || hash(u, v, 83) > 0.36) continue
      if (height(x, z) < waterLevel + 0.4 || !free(x, z, 1.3)) continue
      landWeights(x, z, w)
      const k = hash(u, v, 84)
      const type = k < 0.3 + w[3] * 0.3 ? 'wood' : k < 0.58 + w[7] * 0.2 ? 'fiber' : k < 0.86 ? 'grain' : 'humus'
      loot.push({ x, z, type })
    }
}
loot.forEach((v, id) => (v.id = id))
export const forage = new Grid(loot, 12)
export const available = (g, item) =>
  !g.taken[item.id] && (item.type !== 'humus' || g.plot.cleared || item.id >= innerLoot)
const nearby = []
export function move(p, dx, dz) {
  const x = p.x,
    z = p.z
  p.x += dx
  p.z += dz
  for (const o of obstacles.near(p.x, p.z, 0.36, nearby)) {
    const l = dist(p, o)
    if (l < o.r + 0.36) {
      p.x = o.x + ((p.x - o.x) / (l || 1)) * (o.r + 0.36)
      p.z = o.z + ((p.z - o.z) / (l || 1)) * (o.r + 0.36)
    }
  }
  // A swimmer cannot step up onto the side of a ruler.
  const plank = deck(p.x, p.z)
  if (plank > 0 && plank - floor(x, z) > 0.8 + (p.y || 0) && deck(x, z) < 0) {
    p.x = x
    p.z = z
  }
  const d = Math.hypot(p.x, p.z)
  if (d > worldRadius) {
    p.x *= worldRadius / d
    p.z *= worldRadius / d
  }
}
export const stock = {
  wood: ['Bois', 4],
  fiber: ['Fibres', 3],
  grain: ['Graines', 6],
  humus: ['Humus', 2],
}
export const plans = [
  { id: 'bench', name: 'Établi', info: 'Ouvre les plans de la souche.', price: { wood: 4, fiber: 2 } },
  {
    id: 'lift',
    name: 'Monte-charge',
    info: 'Le bouton entraîne la poulie. Active la collecte automatique.',
    price: { wood: 2, fiber: 2 },
  },
  {
    id: 'wall',
    name: 'Palissade',
    info: 'Encaisse 120 dégâts devant la porte.',
    price: { wood: 2, fiber: 1 },
  },
  {
    id: 'turret',
    name: 'Tourelle',
    info: 'Tire automatiquement une graine toutes les 2 s.',
    price: { wood: 6, fiber: 4 },
  },
  {
    id: 'heart',
    name: 'Cœur II',
    info: 'Volets en pétales, 400 PV et vol en samare. Le prochain siège aura trois vagues.',
    price: { wood: 12, fiber: 10 },
  },
  {
    id: 'garden',
    name: 'Potager',
    info: 'Transforme 1 humus en 6 graines par minute. Récolte de l’humus au Potager penché ou au Compost chaud.',
    price: { wood: 4, humus: 2 },
  },
  {
    id: 'repair',
    name: 'Réparer',
    info: 'Restaure 50 PV à la souche et à la palissade.',
    price: { wood: 1 },
  },
]
export const isNight = (g) => g.time >= 720
export const isNear = (p, target, r = 2.4) => dist(p, target) <= r
export function canBuild(g, id) {
  const plan = plans.find((pl) => pl.id === id)
  if (id === 'heart' && !g.built.heart) {
    if (!g.purified) return 'Vaincre la Baveuse'
    if (!g.wins) return 'Gagner un siège'
  }
  if (id === 'garden' && !g.plot.cleared) return 'Vaincre la Fileuse'
  if (!plan) return 'Plan inconnu'
  if (id !== 'repair') {
    if (g.built[id]) return 'Construit'
    if (isNight(g)) return 'À l’aube'
    if (id !== 'bench' && !g.built.bench) return 'Établi requis'
    if (id === 'lift' && !g.button.home) return 'Bouton requis'
    if (id === 'turret' && !g.built.lift) return 'Monte-charge requis'
  } else if (g.hp >= maxHealth(g) && (!g.built.wall || g.wall >= 120)) return 'Déjà intact'
  if (Object.entries(plan.price).some(([k, n]) => (g.bag[k] || 0) < n)) return 'Stock insuffisant'
  return ''
}
export function quest(g, p) {
  if (g.boss?.kind === 'hornet')
    return g.boss.state === 'mirror' ? ['Tourne le miroir', sites[2]] : ['Le Bourdon noir', g.boss]
  if (g.boss?.state === 'web') return ['Coupe le fil', nearest(p, spools, (v) => !g.boss.cut[v.id])]
  if (g.boss) return [g.boss.kind === 'weaver' ? 'La Fileuse' : 'La Baveuse', g.boss]
  if (!fullyOpen(g)) return ['Ouvre la vanne', nearest(p, valves, (v) => !g.valves[v.id])]
  if (!g.purified) return ['Sonne le dé', sites[0]]
  if (!g.wins) return ['Remporte un siège', door]
  if (!g.built.bench && g.bag.wood >= 4 && g.bag.fiber >= 2) return ['Construis l’établi', door]
  if (!g.built.heart) {
    const needed = g.built.bench ? 'heart' : 'bench'
    for (const [k, n] of Object.entries(plans.find((v) => v.id === needed).price)) {
      if (g.bag[k] < n)
        return [
          stock[k][0] + ' ' + g.bag[k] + '/' + n,
          nearest(p, loot, (v) => v.type === k && !g.taken[v.id]) || door,
        ]
    }
    return ['Améliore le Cœur', door]
  }
  if (!g.plot.ribbon) return ['Tire le ruban', packet]
  if (!g.plot.clip) return p.glide ? ['Vise la pince', clip] : ['Décolle sur la fleur', launchFlower]
  if (!g.plot.cleared) return ['Allume le fanal', sites[1]]
  if (!g.built.garden) {
    for (const [k, n] of Object.entries(plans.find((v) => v.id === 'garden').price)) {
      if ((g.bag[k] || 0) < n)
        return [
          k === 'wood' ? 'Ramasse du bois' : 'Ramasse de l’humus',
          nearest(p, loot, (v) => v.type === k && available(g, v)) || door,
        ]
    }
    return ['Crée ton potager', door]
  }
  if (!g.boat.cleared) return crossing(g, p)
  if (!g.lights.every(Boolean))
    return [
      'Feux · ' + g.lights.filter(Boolean).length + '/4',
      nearest(p, outposts, (s) => !g.lights[s.id]),
    ]
  const site = nearest(p, sites, (s) => !g.notes.includes(s.id))
  return site ? ['Retrouve les sept notes', site] : ['Le jardin chante à nouveau', door]
}
export function crossing(g, p) {
  const b = g.boat
  if (!b.released) return ['Relève l’anse', dock]
  if (!b.mirror) {
    if (!b.crew.includes(g.players.indexOf(p))) return ['Monte à bord', b]
    return ['Vise le bouchon', cork]
  }
  return ['Rejoins le miroir', sites[2]]
}
export function objective(g, p) {
  if (g.boss) return quest(g, p)
  if (isNight(g)) return ['Protège la souche', nearest(p, g.enemies) || door]
  if (g.built.heart) return quest(g, p)
  if (!g.built.bench || !g.built.lift || !g.built.wall) {
    for (const [k, n] of [
      ['wood', 8],
      ['fiber', 5],
    ]) {
      const required =
        n -
        (g.built.bench ? (k === 'wood' ? 4 : 2) : 0) -
        (g.built.lift ? 2 : 0) -
        (g.built.wall ? (k === 'wood' ? 2 : 1) : 0)
      if (g.bag[k] < required)
        return [
          k === 'wood' ? 'Ramasse du bois' : 'Cueille des fibres',
          nearest(p, loot, (v) => v.type === k && !g.taken[v.id]) || door,
        ]
    }
    if (!g.built.bench) return ['Construis l’établi', door]
    if (!g.button.home)
      return g.button.held.length
        ? ['Ramène le bouton à la souche', door]
        : ['Récupère le bouton rouge', g.button]
    return [g.built.lift ? 'Pose la palissade' : 'Installe le monte-charge', door]
  }
  if (!g.wins) return ['Lance le siège à la souche', door]
  return quest(g, p)
}
export function interaction(g, id) {
  const p = g.players[id],
    b = g.button
  if (p.y > 0 && g.built.heart) return ['jump', p.glide ? 'Replier' : 'Planer']
  if (b.held.includes(id)) return ['drop', isNear(p, door, 3) ? 'Livrer' : 'Poser']

  if (!p.y && !g.boss) {
    const beacon = nearest(p, outposts)
    if (isNear(p, beacon, 2.7))
      return g.lights[beacon.id] ? ['returnHome', 'Rentrer', beacon.id] : ['light', 'Allumer', beacon.id]
  }
  const boat = g.boat
  if (boat.crew.includes(id)) {
    if (!boat.mirror && isNear(boat, cork, 2.2)) return ['mirror', 'Prendre']
    return ['land', 'Descendre']
  }
  if (!p.y && !g.boss) {
    if (!boat.released && isNear(p, dock, 2.4)) return ['handle', 'Lever']
    if (boat.released && (isNear(p, boat, 2.65) || (isNear(p, dock, 2.4) && isNear(boat, mooring, 0.5))))
      return ['boat', 'Monter']
    if (boat.released && !boat.crew.length && isNear(p, dock, 2.4)) return ['recall', 'Rappeler']
  }
  if (!p.y && isNear(p, sites[2]) && !g.boat.cleared) {
    if (g.boss?.state === 'mirror') return ['reflect', 'Tourner']
    if (!isNight(g)) return ['basin', 'Miroir']
  }
  if (g.boss?.state === 'web') {
    const post = nearest(p, spools, (v) => !g.boss.cut[v.id])
    if (post && isNear(p, post, 2)) return ['cut', 'Couper', post.id]
  }
  if (!isNight(g) && !g.plot.cleared) {
    if (g.built.heart && !g.plot.ribbon && isNear(p, packet, 2)) return ['ribbon', 'Tirer']
    if (isNear(p, sites[1])) return ['lantern', 'Fanal']
  }
  const targets = [
    ...sites.filter((s) => s.id > 2 && !g.notes.includes(s.id)),
    ...(!isNight(g) ? valves.filter((v) => !g.valves[v.id]) : []),
    ...(!isNight(g) && !g.purified ? [sites[0]] : []),
    ...forage.near(p.x, p.z, 2.5).filter((o) => available(g, o)),
  ]
  const near = nearest(p, targets)
  if (!g.boss && !b.home && isNear(p, b) && (!near || dist(p, b) < dist(p, near)))
    return ['carry', b.held.length ? 'Aider' : 'Tirer']
  if (isSpring(p) && (g.built.heart || Math.hypot(p.x, p.z) > 94)) return ['jump', 'Décoller']
  if (near && isNear(p, near)) {
    if (valves.includes(near)) return ['valve', 'Ouvrir', near.id]
    if (near === sites[0]) return ['bell', 'Le dé']
    return near.type ? ['gather', stock[near.type][0], near.id] : ['note', 'Sonner', near.id]
  }
  if (isNear(p, door, 3)) return ['base', 'Souche']
  return ['jump', 'Sauter']
}
