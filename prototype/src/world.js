// All distances are expressed in garden units. Both phones render the same terrain.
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
export function rng(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const clamp = (v, l, h) => Math.max(l, Math.min(v, h))
export const lake = (x, z) => Math.hypot((x - 26) * 0.85, z - 17)
export function height(x, z) {
  const d = Math.hypot(x, z)
  const hill =
    1.65 * Math.sin(x * 0.15) * Math.cos(0.12 * z) +
    0.8 * Math.sin(0.28 * z + x * 0.07) +
    0.25 * Math.cos(x * 0.42 + z * 0.22)
  const h = hill * clamp((d - 10) / 14, 0, 1) + Math.max(d - 51, 0) ** 1.35 * 0.14
  const wet = clamp((lake(x, z) - 6.5) / 4, 0, 1)
  return h * wet - 0.75 * (1 - wet)
}
export const floor = (x, z) => Math.max(height(x, z), lake(x, z) < 9 ? -0.28 : -10)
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
for (const s of sites) solids.push({ x: s.x, z: s.z - 3, r: [1.65, 1.3, 1.2, 1.8, 2, 2, 2.1][s.id] })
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
loot.forEach((v, id) => (v.id = id))
export function move(p, dx, dz) {
  p.x += dx
  p.z += dz
  for (const o of solids) {
    const l = dist(p, o)
    if (l < o.r + 0.36) {
      p.x = o.x + ((p.x - o.x) / (l || 1)) * (o.r + 0.36)
      p.z = o.z + ((p.z - o.z) / (l || 1)) * (o.r + 0.36)
    }
  }
  const d = Math.hypot(p.x, p.z)
  if (d > 54) {
    p.x *= 54 / d
    p.z *= 54 / d
  }
}
export const stock = { wood: ['Bois', 4], fiber: ['Fibres', 3], grain: ['Graines', 6] }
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
  if (!plan) return 'Plan inconnu'
  if (id !== 'repair') {
    if (g.built[id]) return 'Construit'
    if (isNight(g)) return 'À l’aube'
    if (id !== 'bench' && !g.built.bench) return 'Établi requis'
    if (id === 'lift' && !g.button.home) return 'Bouton requis'
    if (id === 'turret' && !g.built.lift) return 'Monte-charge requis'
  } else if (g.hp >= 300 && (!g.built.wall || g.wall >= 120)) return 'Déjà intact'
  if (Object.entries(plan.price).some(([k, n]) => g.bag[k] < n)) return 'Stock insuffisant'
  return ''
}
export function objective(g, p) {
  if (isNight(g)) return ['Protège la souche', nearest(p, g.enemies) || door]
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
  const site = nearest(p, sites, (s) => !g.notes.includes(s.id))
  return site ? ['Retrouve les sept notes', site] : ['Le jardin chante à nouveau', door]
}
export function interaction(g, id) {
  const p = g.players[id],
    b = g.button
  if (b.held.includes(id)) return ['drop', isNear(p, door, 3) ? 'Livrer' : 'Poser']

  const targets = [
    ...sites.filter((s) => !g.notes.includes(s.id)),
    ...loot.filter((o) => !g.taken[o.id]),
  ]
  const near = nearest(p, targets)
  if (!b.home && isNear(p, b) && (!near || dist(p, b) < dist(p, near)))
    return ['carry', b.held.length ? 'Aider' : 'Tirer']
  if (near && isNear(p, near))
    return near.type ? ['gather', stock[near.type][0], near.id] : ['note', 'Sonner', near.id]
  if (isNear(p, door, 3)) return ['base', 'Souche']
  return ['jump', 'Sauter']
}
