// The great garden: relief, lands, water, paths and scenery beyond the first clearing.
// Everything here is deterministic. Both phones and the tests build the same world.
const { sin, cos, abs, min, max, floor: whole, hypot, PI } = Math
const TAU = PI * 2
export const worldRadius = 540
export const waterLevel = -3.4

function hash(x, y, s) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 2147483647)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
export { hash }
export function noise(x, y, s = 0) {
  const u = whole(x),
    v = whole(y)
  let a = x - u,
    b = y - v
  a = a * a * a * (a * (a * 6 - 15) + 10)
  b = b * b * b * (b * (b * 6 - 15) + 10)
  const p = hash(u, v, s),
    q = hash(u + 1, v, s),
    r = hash(u, v + 1, s),
    t = hash(u + 1, v + 1, s)
  return (p + (q - p) * a + (r - p) * b + (p - q - r + t) * a * b) * 2 - 1
}
const smooth = (a, b, v) => {
  const t = max(0, min(1, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// grass: tint, height and density. ground: weights for [grass, soil, leaves, sand, rock].
export const lands = [
  {
    name: 'Prairie des Géants',
    label: 'Prairie',
    x: 20,
    z: 300,
    color: 0xf0c456,
    gift: 'Selle de scarabée',
    perk: 'Appelle ta monture où que tu sois.',
    grass: [0.86, 0.76, 0.24],
    tall: 2.5,
    dense: 1,
    fog: 0xf3d9a0,
    leaf: 0x9aa63a,
    tree: 0.18,
    ground: [1, 0.25, 0, 0, 0],
    tone: 0,
  },
  {
    name: 'Verger tombé',
    label: 'Verger',
    x: 285,
    z: 235,
    color: 0xe8693a,
    gift: 'Sirop de pomme',
    perk: '25 points de vie supplémentaires.',
    grass: [0.86, 0.62, 0.25],
    tall: 0.9,
    dense: 0.55,
    fog: 0xf0bd8a,
    leaf: 0xd8792a,
    tree: 0.75,
    ground: [0.35, 0.2, 1, 0, 0],
    tone: 3,
  },
  {
    name: 'Étang des Voiliers',
    label: 'Étang',
    x: 345,
    z: -45,
    color: 0x5cc7cf,
    gift: 'Palmes de nénuphar',
    perk: 'Tu nages presque aussi vite que tu cours.',
    grass: [0.45, 0.78, 0.34],
    tall: 1.7,
    dense: 0.85,
    fog: 0xbfe0dc,
    leaf: 0x6fa548,
    tree: 0.25,
    ground: [0.8, 0.5, 0, 0.35, 0],
    tone: 5,
  },
  {
    name: 'Cabane effondrée',
    label: 'Cabane',
    x: 245,
    z: -285,
    color: 0xb9c2c4,
    gift: 'Aiguille reforgée',
    perk: 'Tes coups font moitié plus de dégâts.',
    grass: [0.66, 0.68, 0.36],
    tall: 0.8,
    dense: 0.35,
    fog: 0xd9cfb6,
    leaf: 0x7f8a45,
    tree: 0.35,
    ground: [0.25, 1, 0.1, 0.15, 0.25],
    tone: 7,
  },
  {
    name: 'Rempart de pierre',
    label: 'Rempart',
    x: -40,
    z: -330,
    color: 0x9fb886,
    gift: 'Ressorts de sauterelle',
    perk: 'Tu sautes deux fois plus haut.',
    grass: [0.5, 0.76, 0.36],
    tall: 0.7,
    dense: 0.6,
    fog: 0xc6d8d6,
    leaf: 0x5f8b46,
    tree: 0.3,
    ground: [0.5, 0.1, 0, 0, 1],
    tone: 2,
  },
  {
    name: 'Bois aux Lueurs',
    label: 'Lueurs',
    x: -290,
    z: -235,
    color: 0x62d7c0,
    gift: 'Lanterne vivante',
    perk: 'Les bêtes ralentissent autour de toi.',
    grass: [0.26, 0.5, 0.36],
    tall: 0.8,
    dense: 0.6,
    fog: 0x6f9c9a,
    leaf: 0x3d6b45,
    tree: 1,
    ground: [0.45, 0.7, 0.35, 0, 0.1],
    tone: 8,
  },
  {
    name: 'Bac à sable',
    label: 'Sable',
    x: -355,
    z: 20,
    color: 0xf2d08c,
    gift: 'Guêtres du désert',
    perk: 'Ton sprint est nettement plus rapide.',
    grass: [0.92, 0.84, 0.46],
    tall: 1.1,
    dense: 0.07,
    fog: 0xf6dfb4,
    leaf: 0x9aa060,
    tree: 0.05,
    ground: [0, 0, 0, 1, 0],
    tone: 4,
  },
  {
    name: 'Goûter oublié',
    label: 'Goûter',
    x: -245,
    z: 285,
    color: 0xe58fb4,
    gift: 'Miel de trèfle',
    perk: 'Tes blessures se referment deux fois plus vite.',
    grass: [0.52, 0.7, 0.3],
    tall: 1.05,
    dense: 0.9,
    fog: 0xf0d6cf,
    leaf: 0x86b04a,
    tree: 0.25,
    ground: [1, 0.1, 0, 0, 0],
    tone: 9,
  },
].map((l, id) => {
  const d = hypot(l.x, l.z),
    ux = l.x / d,
    uz = l.z / d
  // Enter from the clearing: camp first, then the three roots around the heart.
  const at = (along, side) => ({ x: l.x + ux * along - uz * side, z: l.z + uz * along + ux * side })
  return {
    ...l,
    id,
    camp: { ...at(-74, 0), id, name: 'Fanal · ' + l.label },
    heart: { ...at(22, 0), id, name: 'Cœur de ronce · ' + l.label },
    roots: [at(-24, -52), at(-12, 54), at(74, -14)].map((p, i) => ({ ...p, id: i, land: id, name: 'Racine de ronce' })),
  }
})
// The pond itself fills the middle of its land: move those landmarks to firm shores.
Object.assign(lands[2].camp, { x: 262, z: -66 })
Object.assign(lands[2].heart, { x: 346, z: -152 })
;[
  [286, -146],
  [430, -104],
  [262, 14],
].forEach(([x, z], i) => Object.assign(lands[2].roots[i], { x, z }))
export const cistern = { x: 120, z: -462, r: 25, name: 'La Citerne' }
export const cisternCamp = { x: 92, z: -404 }

// Real objects at true scale, 40 units to a metre. s multiplies that scale.
export const props = []
const put = (kind, x, z, turn = 0, s = 1, more = {}) => props.push({ kind, x, z, turn, s, ...more })
const around = (l, along, side) => {
  const d = hypot(l.x, l.z)
  return [l.x + (l.x / d) * along - (l.z / d) * side, l.z + (l.z / d) * along + (l.x / d) * side]
}
{
  const [prairie, verger, etang, cabane, rempart, lueurs, sable, gouter] = lands
  put('gnome', ...around(prairie, 0, -26), 2.7, 1.25)
  put('boots', ...around(prairie, 46, 34), 0.5)
  put('pot', ...around(prairie, -44, 30), 0.8, 1, { tilt: 1.42, lift: 4 })
  put('ball', ...around(prairie, 58, -40), 0, 1.3)
  put('basket', ...around(verger, 40, 26), 0.5, 1.15)
  put('watering', ...around(verger, -50, 34), 0.4, 1.1)
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4,
      d = 17 + i * 4.4
    const open = (x, z) => hypot(x - verger.heart.x, z - verger.heart.z) > 19 && verger.roots.every((r) => hypot(x - r.x, z - r.z) > 9)
    const [x, z] = [verger.x + d * sin(a), verger.z + d * cos(a)]
    if (open(x, z)) put('apple', x, z, i, 1.15 + (i % 3) * 0.2, { tilt: (i % 5) * 0.22 })
    const [u, v] = [verger.x + d * sin(a + 0.9), verger.z + d * cos(a + 0.9)]
    if (i % 3 === 0 && open(u, v)) put('pears', u, v, i * 1.7, 1.25)
  }
  put('ship', 331, -28, 0.9, 0.62, { tilt: 0.24, lift: -1.4 })
  put('duck', 372, -78, 2.2, 0.72, { float: true })
  put('duck', 300, -14, 5.2, 0.52, { float: true })
  put('pier', 287, -52, 1.75, 0.52, { lift: 0.4 })
  put('toolbox', ...around(cabane, -6, -30), 0.7, 1.05)
  put('hammer', ...around(cabane, 30, 44), 1.9, 1.3, { tilt: 1.5, lift: 0.8 })
  put('saw', ...around(cabane, 58, -28), 0.4, 1.1, { tilt: 1.2, sunk: 2.2 })
  put('oil', ...around(cabane, -40, 22), 0.3, 1.1)
  put('can', ...around(cabane, -46, -14), 1.1, 1.6, { tilt: 1.5, lift: 2 })
  put('can', ...around(cabane, 46, 10), 2, 1.6)
  put('lamp', ...around(cabane, 6, 30), 0.4, 1.2)
  put('spade', ...around(cabane, 82, 26), 2.2, 1, { tilt: 0.24, lift: -2.4 })
  put('cat', ...around(rempart, 52, 30), 2.9, 1.25)
  put('spade', ...around(rempart, -40, 66), 0.9, 0.9, { tilt: -0.3, lift: -2 })
  put('stump', ...around(lueurs, 0, 30), 0.4, 0.34)
  put('stump', ...around(lueurs, 58, -40), 2.4, 0.4)
  put('lamp', ...around(lueurs, -38, -22), 2, 1.1, { tilt: 0.12 })
  put('log', ...around(lueurs, -30, 34), 0.5, 0.42)
  put('bucket', ...around(sable, -4, 34), 0.8, 1.25)
  put('trowel', ...around(sable, 40, -34), 0.4, 1.5, { tilt: 0.42, lift: -1.4 })
  put('tyre', ...around(sable, 70, 44), 0.7, 1, { tilt: 0.36, lift: -3 })
  put('ball', ...around(sable, -40, -26), 0.7, 1.5)
  put('duck', ...around(sable, 52, 12), 4.2, 0.62, { tilt: 0.24, sunk: 1 })
  put('tea', ...around(gouter, 0, -34), 0.7, 1.25)
  put('books', ...around(gouter, 34, 36), 0.5, 0.95)
  put('watch', ...around(gouter, -34, 30), 1.1, 3.3, { tilt: -1.25, lift: 1.5 })
  put('basket', ...around(gouter, 52, -48), 2.1, 1)
  put('apple', ...around(gouter, 12, 48), 1, 1.35)
  put('watering', 72, 178, 0.7, 1.2)
  put('pot', -92, 156, 0.4, 1.3)
  put('pot', -168, 38, 2.4, 1.2, { tilt: 1.38, lift: 4 })
  put('log', 150, -96, 1.2, 0.5)
  put('log', -120, -112, 2.5, 0.45)
  put('stump', 154, 66, 0.4, 0.4)
  put('watering', 176, -188, 2.4, 1.15, { tilt: 0.9, lift: 1 })
  put('books', -178, -104, 1.3, 0.8, { tilt: 0.14 })
  put('barrel', cistern.x, cistern.z - 33, 0, 1.15)
  put('stump', cistern.x - 40, cistern.z - 6, 1, 0.42)
  put('lamp', cistern.x + 27, cistern.z + 23, 1, 1)
}
// Footprints at scale 1. Long objects use several discs.
export const footprints = {
  gnome: [[0, 0, 3.1]],
  boots: [
    [-3.1, 0, 2.6],
    [3.1, 0, 2.6],
  ],
  pot: [[0, 0, 4.4]],
  ball: [[0, 0, 1.45]],
  basket: [
    [-4.4, 0, 5],
    [4.4, 0, 5],
  ],
  apple: [[0, 0, 1.5]],
  pears: [[0, 0, 2.2]],
  ship: [
    [0, -13, 6],
    [0, -3, 7],
    [0, 8, 6],
  ],
  duck: [
    [0, -2.4, 3.6],
    [0, 1.8, 4],
  ],
  pier: [],
  toolbox: [
    [-5.4, 0, 5],
    [5.4, 0, 5],
  ],
  hammer: [],
  saw: [],
  oil: [[0, 0, 3.4]],
  can: [[0, 0, 2.2]],
  lamp: [[0, 0, 3.1]],
  spade: [[0, 0, 1.6]],
  cat: [[0, 0, 5.4]],
  stump: [[0, 0, 17]],
  log: [
    [-16, 0, 6],
    [-5, 0, 6],
    [6, 0, 6],
    [17, 0, 5],
  ],
  bucket: [[0, 0, 5.6]],
  trowel: [[0, 0, 1.6]],
  tyre: [[0, 0, 9]],
  tea: [[0, 0, 5]],
  books: [
    [-9, 0, 4],
    [-3, 0, 4],
    [3, 0, 4],
    [9, 0, 4],
  ],
  watch: [],
  watering: [[0, 0, 5.4]],
  barrel: [[0, 0, 13]],
}

// The river leaves the pond, bends round the orchard and meets the southern wall.
const river = [
  [335, -20],
  [288, 66],
  [214, 118],
  [172, 214],
  [152, 330],
  [92, 418],
  [118, 482],
  [96, 600],
]
function segment(px, pz, a, b) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1]
  const t = max(0, min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz)))
  return hypot(px - a[0] - dx * t, pz - a[1] - dz * t)
}
// Smooth the coarse control points once, then index the short pieces on a grid.
function curve(points, n = 8) {
  const out = []
  for (let i = 0; i < points.length - 1; i++) {
    const p = points[max(0, i - 1)],
      a = points[i],
      b = points[i + 1],
      q = points[min(points.length - 1, i + 2)]
    for (let j = 0; j < n; j++) {
      const t = j / n,
        f = (k) =>
          0.5 *
          (2 * a[k] +
            (b[k] - p[k]) * t +
            (2 * p[k] - 5 * a[k] + 4 * b[k] - q[k]) * t * t +
            (3 * a[k] - p[k] - 3 * b[k] + q[k]) * t * t * t)
      out.push([f(0), f(1)])
    }
  }
  out.push(points[points.length - 1])
  return out
}
class Lines {
  constructor(reach, cell = 32) {
    this.reach = reach
    this.cell = cell
    this.map = new Map()
  }
  add(points) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i],
        c = this.cell,
        r = this.reach
      for (let u = whole((min(a[0], b[0]) - r) / c); u <= whole((max(a[0], b[0]) + r) / c); u++)
        for (let v = whole((min(a[1], b[1]) - r) / c); v <= whole((max(a[1], b[1]) + r) / c); v++) {
          const k = u * 4096 + v
          if (!this.map.has(k)) this.map.set(k, [])
          this.map.get(k).push([a, b])
        }
    }
  }
  distance(x, z) {
    const list = this.map.get(whole(x / this.cell) * 4096 + whole(z / this.cell))
    let d = this.reach
    if (list) for (const [a, b] of list) d = min(d, segment(x, z, a, b))
    return d
  }
}
const stream = new Lines(30)
stream.add(curve(river))
export const riverPoints = curve(river)
// Two wooden rulers span the river. Each one sits square to the current.
export const bridges = [14, 30].map((i) => {
  const [a, b, c] = [riverPoints[i - 1], riverPoints[i], riverPoints[i + 1]]
  const angle = Math.atan2(c[0] - a[0], c[1] - a[1]) + PI / 2
  return { x: b[0], z: b[1], angle, long: 18, wide: 2.6, y: 1.05 }
})
const trails = new Lines(9)
export const roads = []
{
  const gates = [
    [0, 88],
    [62, 62],
    [88, 0],
    [62, -62],
    [0, -88],
    [-62, -62],
    [-88, 0],
    [-62, 62],
  ]
  for (const l of lands) {
    const gate = gates.reduce((a, b) => (hypot(a[0] - l.camp.x, a[1] - l.camp.z) < hypot(b[0] - l.camp.x, b[1] - l.camp.z) ? a : b))
    const wiggle = (a, b, k) => {
      const mx = (a[0] + b[0]) / 2,
        mz = (a[1] + b[1]) / 2,
        s = k % 2 ? 0.13 : -0.13
      return [mx + (b[1] - a[1]) * s, mz - (b[0] - a[0]) * s]
    }
    const camp = [l.camp.x, l.camp.z],
      heart = [l.heart.x, l.heart.z]
    const lines = [
      l.id === 1 ? [gate, [124, 96], [bridges[0].x, bridges[0].z], camp] : [gate, wiggle(gate, camp, l.id), camp],
      l.id === 2 ? [camp, [290, -128], heart] : [camp, wiggle(camp, heart, l.id + 1), heart],
      ...l.roots.map((r, i) => [l.id === 2 && i === 2 ? camp : heart, wiggle(heart, [r.x, r.z], i), [r.x, r.z]]),
    ]
    for (const line of lines) roads.push(curve(line))
  }
  // A long loop links neighbouring lands, by the second bridge in the south.
  const ring = [0, 1, 2, 3, 4, 5, 6, 7, 0].map((i) => lands[i])
  for (let i = 0; i < 8; i++) {
    const a = ring[i].camp,
      b = ring[i + 1].camp
    if (i === 0) roads.push(curve([[lands[0].heart.x, lands[0].heart.z], [bridges[1].x, bridges[1].z], [226, 318], [lands[1].heart.x, lands[1].heart.z]]))
    else {
      const m = hypot(a.x, a.z) * 0.98,
        g = Math.atan2(a.x / hypot(a.x, a.z) + b.x / hypot(b.x, b.z), a.z / hypot(a.x, a.z) + b.z / hypot(b.x, b.z))
      roads.push(curve([[a.x, a.z], [m * sin(g), m * cos(g)], [b.x, b.z]]))
    }
  }
  roads.push(curve([[lands[4].heart.x, lands[4].heart.z], [30, -396], [cisternCamp.x, cisternCamp.z], [cistern.x, cistern.z]]))
  for (const r of roads) trails.add(r)
}
export const trail = (x, z) => trails.distance(x, z)

const weights = new Float64Array(8)
export function landWeights(x, z, out = weights) {
  let sum = 0
  for (let i = 0; i < 8; i++) {
    const l = lands[i],
      d2 = (x - l.x) ** 2 + (z - l.z) ** 2
    sum += out[i] = Math.exp(-d2 / 13500)
  }
  // Between the lands a mild wood takes over.
  const k = 1 / max(sum, 0.35)
  for (let i = 0; i < 8; i++) out[i] *= k
  return out
}
export function landAt(x, z) {
  if (hypot(x, z) < 104) return null
  let best = null,
    range = 158
  for (const l of lands) {
    const d = hypot(x - l.x, z - l.z)
    if (d < range) {
      best = l
      range = d
    }
  }
  return best
}
const ridge = (n) => 1 - abs(n)
const w8 = new Float64Array(8)
function rough(x, z) {
  const w = landWeights(x, z, w8)
  const broad = noise(x / 88, z / 88, 1),
    mid = noise(x / 34, z / 34, 2),
    fine = noise(x / 11, z / 11, 3)
  let h = 1.7 + broad * 4.4 + mid * 1.5 + fine * 0.3
  h -= w[0] * mid * 0.6 + w[7] * (broad * 2.6 + mid * 0.7) + w[3] * broad * 2.4 + w[2] * (broad * 2.6 + 0.6)
  if (w[6] > 0.02) {
    const s = x * 0.052 + z * 0.021 + noise(x / 60, z / 60, 7) * 1.9
    const dune = 4.2 * (1 - abs(sin(s))) ** 1.5 + 0.9 * (1 - abs(sin(s * 2.7 + 1.1 + z * 0.02)))
    h += (dune + 0.4 + broad * 1.8 - h) * min(1, w[6] * 1.15)
  }
  if (w[4] > 0.02) {
    // Bend and rotate the lattice so that the ledges never line up with the axes.
    const wx = x * 0.83 + z * 0.56 + noise(x / 31, z / 31, 15) * 15,
      wz = z * 0.83 - x * 0.56 + noise(x / 31, z / 31, 16) * 15
    const crag =
      ridge(noise(wx / 62, wz / 62, 11)) ** 2 * 17 + ridge(noise(wz / 27, -wx / 27, 12)) * 3 + noise(wx / 9, wz / 9, 17) * 0.7 - 5
    // Terraces, with soft risers that a small fox can still climb.
    const step = 3.4,
      q = crag / step,
      t = q - whole(q)
    h += ((whole(q) + smooth(0.35, 0.95, t)) * step + 1 - h) * min(1, w[4] * 1.1)
  }
  h += w[5] * (mid * 1.3 + ridge(noise(x / 24, z / 24, 14)) * 1.7)
  return h < -0.4 ? -0.4 + (h + 0.4) * 0.45 : h
}
const pads = new Map()
const padCell = 40
function pad(x, z, r, soft, lift = 0) {
  const p = { x, z, r, soft, h: max(0.2, rough(x, z)) + lift },
    reach = r + soft
  for (let u = whole((x - reach) / padCell); u <= whole((x + reach) / padCell); u++)
    for (let v = whole((z - reach) / padCell); v <= whole((z + reach) / padCell); v++) {
      const k = u * 4096 + v
      if (!pads.has(k)) pads.set(k, [])
      pads.get(k).push(p)
    }
}
for (const l of lands) {
  pad(l.camp.x, l.camp.z, 6, 11)
  pad(l.heart.x, l.heart.z, 15, 14)
  for (const r of l.roots) pad(r.x, r.z, 6, 9)
}
pad(cistern.x, cistern.z, 30, 22)
pad(cisternCamp.x, cisternCamp.z, 6, 9)
for (const p of props) {
  if (p.float || p.kind === 'ship' || p.kind === 'pier') continue
  const r = max(1, ...footprints[p.kind].map(([a, b, c]) => hypot(a, b) + c)) * p.s
  pad(p.x, p.z, min(16, r * 0.8), min(14, r * 0.7 + 2))
}
export function pondShape(x, z) {
  const dx = (x - 345) / 74,
    dz = (z + 48) / 82
  return hypot(dx, dz) + noise(x / 47, z / 47, 24) * 0.17 + noise(x / 21, z / 21, 21) * 0.07 + noise(x / 9, z / 9, 22) * 0.025
}
export const riverGap = (x, z) => stream.distance(x, z)
export function outerHeight(x, z) {
  let h = rough(x, z)
  const list = pads.get(whole(x / padCell) * 4096 + whole(z / padCell))
  if (list)
    for (const p of list) {
      const d = hypot(x - p.x, z - p.z)
      if (d < p.r + p.soft) h += (p.h - h) * (1 - smooth(p.r, p.r + p.soft, d))
    }
  const gap = stream.distance(x, z)
  if (gap < 30) {
    const wide = 7.6 + noise(x / 21, z / 21, 23) * 1.4
    const bed = waterLevel - 1.5 + smooth(0, wide, gap) * 1.7
    h += (min(h, bed + max(0, gap - wide) * 0.42) - h) * (1 - smooth(21, 30, gap))
  }
  const p = pondShape(x, z)
  if (p < 1.35) {
    const shore = p < 1 ? waterLevel - 0.1 - 4.2 * (1 - p ** 2.4) : waterLevel - 0.1 + smooth(1, 1.35, p) * 4.2
    h += (min(h, shore) - h) * (1 - smooth(1.12, 1.35, p))
  }
  // A giant hedge closes the horizon.
  const d = hypot(x, z)
  if (d > worldRadius - 14) {
    const t = d - worldRadius + 14
    h += (23 + 7 * noise(x / 31, z / 31, 25) + 3 * noise(x / 9, z / 9, 26)) * smooth(0, 40, t) + min(t, 60) * 0.05
  }
  return h
}
// Which matter lies underfoot, for colours, footsteps and grass.
export function surfaceAt(x, z, h, slope, out) {
  const w = landWeights(x, z, w8)
  let g = 0,
    s = 0,
    l = 0,
    d = 0,
    r = 0,
    rest = 1
  for (let i = 0; i < 8; i++) {
    const k = lands[i].ground,
      v = w[i]
    rest -= v
    g += k[0] * v
    s += k[1] * v
    l += k[2] * v
    d += k[3] * v
    r += k[4] * v
  }
  rest = max(0, rest)
  g += rest * 0.85
  s += rest * 0.35
  l += rest * 0.3
  const mottled = noise(x / 13, z / 13, 31)
  s += max(0, mottled) * 0.45
  l *= 0.75 + 0.6 * noise(x / 17, z / 17, 32)
  const t = 1 - smooth(1.1, 2.9, trails.distance(x, z) + mottled * 0.7)
  s += t * 2.6
  g *= 1 - t * 0.95
  l *= 1 - t * 0.6
  const beach = 1 - smooth(waterLevel + 0.2, waterLevel + 2.2, h)
  d += beach * 1.7
  g *= 1 - beach
  const cliff = smooth(0.62, 1.05, slope) * (1 - min(1, w[6] * 2))
  r += cliff * 2.6
  g *= 1 - cliff * 0.8
  g = max(0, g)
  l = max(0, l)
  const sum = g + s + l + d + r || 1
  out[0] = g / sum
  out[1] = s / sum
  out[2] = l / sum
  out[3] = d / sum
  out[4] = r / sum
  return out
}

// Keep paths, water, camps, arenas and human objects open.
export function clearOf(x, z, r) {
  if (trails.distance(x, z) < r + 3.4 || stream.distance(x, z) < r + 13 || pondShape(x, z) < 1.3) return false
  if (hypot(x - cistern.x, z - cistern.z) < 44 + r || hypot(x - cisternCamp.x, z - cisternCamp.z) < 13 + r) return false
  for (const l of lands) {
    if (hypot(x - l.camp.x, z - l.camp.z) < 13 + r || hypot(x - l.heart.x, z - l.heart.z) < 25 + r) return false
    for (const k of l.roots) if (hypot(x - k.x, z - k.z) < 11 + r) return false
  }
  for (const p of props) {
    const reach = max(3, ...footprints[p.kind].map(([a, b, c]) => hypot(a, b) + c)) * p.s
    if (hypot(x - p.x, z - p.z) < reach + r + 5) return false
  }
  return true
}
// Boulders large enough to block the way. Small stones are pure decoration.
export function plantRocks(trees) {
  const rocks = [],
    step = 12,
    n = Math.ceil(worldRadius / step)
  for (let u = -n; u <= n; u++)
    for (let v = -n; v <= n; v++) {
      const x = (u + hash(u, v, 61)) * step,
        z = (v + hash(u, v, 62)) * step,
        d = hypot(x, z)
      if (d < 106 || d > worldRadius - 6) continue
      const w = landWeights(x, z, w8)
      const chance = 0.05 + w[4] * 0.42 + w[5] * 0.12 + w[3] * 0.08 - w[7] * 0.03
      if (hash(u, v, 63) > chance) continue
      const r = 1 + hash(u, v, 64) ** 3 * (2.2 + w[4] * 3.4)
      if (!clearOf(x, z, r)) continue
      if (trees.some((t) => abs(t.x - x) < 12 && hypot(t.x - x, t.z - z) < t.r + r + 1.4)) continue
      if (rocks.some((t) => abs(t.x - x) < 12 && hypot(t.x - x, t.z - z) < t.r + r + 1)) continue
      rocks.push({ x, z, r, turn: hash(u, v, 65) * TAU, kind: whole(hash(u, v, 66) * 3) })
    }
  return rocks
}
// Trees on a jittered grid. The density follows each land, the paths stay open.
export function plantTrees() {
  const trees = []
  const step = 17
  const n = Math.ceil((worldRadius + 26) / step)
  for (let u = -n; u <= n; u++)
    for (let v = -n; v <= n; v++) {
      const x = (u + 0.5 + (hash(u, v, 41) - 0.5) * 0.85) * step,
        z = (v + 0.5 + (hash(u, v, 42) - 0.5) * 0.85) * step,
        d = hypot(x, z)
      if (d < 108 || d > worldRadius + 24) continue
      const w = landWeights(x, z, w8)
      let chance = 0.42,
        rest = 1
      for (let i = 0; i < 8; i++) rest -= w[i]
      chance *= max(0, rest)
      for (let i = 0; i < 8; i++) chance += lands[i].tree * w[i] * 0.62
      const wall = d > worldRadius - 8
      if (wall) chance = 0.95
      if (hash(u, v, 43) > chance) continue
      const giant = hash(u, v, 44) > 0.9
      let r = giant ? 4.3 + hash(u, v, 45) * 2.7 : 1.1 + hash(u, v, 45) * 1.9
      if (wall) r = 3 + hash(u, v, 45) * 2
      if (!wall && !clearOf(x, z, r)) continue
      const pine = w[4] * 0.6 + w[5] * 0.55 + w[3] * 0.4 + rest * 0.2 > hash(u, v, 46)
      trees.push({ x, z, r, pine, giant, turn: hash(u, v, 47) * TAU, land: w.indexOf(max(...w)) })
    }
  return trees
}
export function propDiscs() {
  const discs = []
  for (const p of props)
    for (const [a, b, r] of footprints[p.kind])
      discs.push({ x: p.x + (a * cos(p.turn) + b * sin(p.turn)) * p.s, z: p.z + (b * cos(p.turn) - a * sin(p.turn)) * p.s, r: r * p.s, prop: p })
  return discs
}
// Rain visits one afternoon in three. The answer depends only on the shared clock.
export function weather(day, time) {
  const wet = day % 3 === 2 || (day > 3 && day % 7 === 4)
  const rain = wet ? smooth(230, 275, time) * (1 - smooth(470, 520, time)) : 0
  const mist = day % 4 === 3 ? 1 - smooth(60, 200, time) : 0
  return { rain, mist, wind: 0.75 + 0.3 * sin(time * 0.021 + day) + rain * 0.9 }
}
