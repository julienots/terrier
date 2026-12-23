// Everything the foxes can build, wear and learn. Numbers only: no game state in this file.
const { round, floor, min, max } = Math

export const goods = {
  wood: 'Bois',
  fiber: 'Fibres',
  grain: 'Graines',
  humus: 'Humus',
  petal: 'Pétales',
  pit: 'Noyaux',
  reed: 'Roseaux',
  metal: 'Métal',
  stone: 'Pierre',
  glow: 'Lueur',
  glass: 'Verre',
  sugar: 'Sucre',
  rope: 'Corde',
  shroom: 'Champignons',
  honey: 'Miellat',
  wax: 'Cire',
  rivet: 'Rivets',
  thorn: 'Épines',
  shard: 'Éclats de lune',
}
export const common = ['wood', 'fiber', 'grain', 'humus']
// One rare good per land, in the order of the lands.
export const rare = ['petal', 'pit', 'reed', 'metal', 'stone', 'glow', 'glass', 'sugar']
export const crafted = ['rope', 'shroom', 'honey', 'wax', 'rivet', 'thorn']

/* ---------- Pieces of the base ----------
   r: footprint, at: heart level that opens it, max(h): how many,
   price: first level, rare: [level, good, amount], hp: first level. */
const many = (n) => () => n
export const kinds = {
  bench: { name: 'Établi', group: 'work', r: 1.15, at: 1, max: many(1), hp: 120, price: { wood: 8, fiber: 4 }, rare: [[3, 'rope', 3], [5, 'thorn', 8], [7, 'metal', 8], [10, 'rivet', 10]], info: 'Tresse les cordes. Son niveau ouvre celui de l’équipement.' },
  store: { name: 'Réserve', group: 'work', r: 1.5, at: 1, max: (h) => 1 + floor(h / 3), hp: 180, price: { wood: 12, fiber: 6 }, rare: [[3, 'rope', 4], [6, 'reed', 10], [9, 'stone', 18]], info: 'Relève le plafond de toutes les matières.' },
  hearth: { name: 'Âtre', group: 'work', r: 1.05, at: 1, max: many(1), hp: 140, price: { wood: 10, fiber: 2 }, rare: [[3, 'thorn', 5], [5, 'honey', 8], [8, 'sugar', 8]], info: 'Plus de vie pour les deux renards, et un repos plus rapide chez soi.' },
  nest: { name: 'Logis', group: 'work', r: 1.45, at: 2, max: (h) => 1 + floor(h / 4), hp: 150, price: { wood: 18, fiber: 12, grain: 12 }, rare: [[4, 'shroom', 5], [6, 'honey', 10], [9, 'sugar', 10]], info: 'Loge les mulots porteurs. Ils ramassent et réparent pour vous.' },
  plot: { name: 'Potager', group: 'work', r: 1.5, at: 2, max: (h) => 1 + floor(h / 3), hp: 90, price: { wood: 10, humus: 2 }, rare: [[4, 'rope', 4], [7, 'reed', 8], [10, 'glow', 8]], info: 'Change l’humus en graines.' },
  mush: { name: 'Champignonnière', group: 'work', r: 1.35, at: 3, max: (h) => 1 + floor(h / 5), hp: 90, price: { wood: 14, humus: 6 }, rare: [[4, 'rope', 4], [7, 'pit', 8], [10, 'glow', 10]], info: 'Pousse à l’ombre. Nourrit les recrues.' },
  aphid: { name: 'Pucerons', group: 'work', r: 1.4, at: 3, max: (h) => 1 + floor(h / 5), hp: 80, price: { wood: 8, fiber: 16 }, rare: [[1, 'petal', 6], [5, 'pit', 8], [8, 'sugar', 8]], info: 'Broute les fibres et donne le miellat.' },
  hive: { name: 'Ruche', group: 'work', r: 1.25, at: 4, max: (h) => 1 + floor(h / 6), hp: 100, price: { wood: 26, fiber: 10 }, rare: [[1, 'petal', 10], [1, 'rope', 6], [5, 'wax', 6], [9, 'glow', 10]], info: 'Affine le miellat en cire.' },
  forge: { name: 'Forge', group: 'work', r: 1.55, at: 6, max: (h) => 1 + floor(h / 8), hp: 220, price: { wood: 44, fiber: 10 }, rare: [[1, 'stone', 10], [1, 'metal', 12], [8, 'rivet', 10]], info: 'Bat les épingles et les clous en rivets.' },
  wall: { name: 'Palissade', group: 'guard', r: 0.5, at: 1, max: (h) => 8 + 6 * h, hp: 110, price: { wood: 3, fiber: 1 }, rare: [[3, 'thorn', 2], [5, 'pit', 3], [7, 'stone', 4], [10, 'rivet', 4]], info: 'Des épines dressées. Les renards la sautent, les bêtes s’y piquent.' },
  trap: { name: 'Fosse de bardane', group: 'guard', r: 1.15, at: 2, max: (h) => 2 * h, hp: 70, price: { wood: 3, fiber: 5 }, rare: [[1, 'thorn', 2], [4, 'pit', 3], [7, 'metal', 4], [10, 'glass', 5]], info: 'Pique et ralentit tout ce qui marche dessus.' },
  turret: { name: 'Tourelle', group: 'guard', r: 0.85, at: 1, max: (h) => 1 + floor(h * 0.7), hp: 110, price: { wood: 12, fiber: 8 }, rare: [[2, 'rope', 2], [4, 'thorn', 6], [6, 'metal', 6], [9, 'rivet', 9]], info: 'Tire des graines sur la bête la plus proche du Cœur.' },
  lamp: { name: 'Lanterne', group: 'guard', r: 0.7, at: 3, max: (h) => floor(h / 2), hp: 90, price: { wood: 10, fiber: 6 }, rare: [[1, 'honey', 4], [4, 'wax', 5], [7, 'glow', 7], [10, 'glass', 8]], info: 'Ses lucioles éblouissent et ralentissent les bêtes.' },
  barrack: { name: 'Caserne', group: 'guard', r: 1.65, at: 2, max: (h) => 1 + floor(h / 5), hp: 200, price: { wood: 24, fiber: 12 }, rare: [[1, 'thorn', 5], [3, 'rope', 6], [6, 'metal', 10], [9, 'rivet', 12]], info: 'Loge et entraîne les mulots de la garnison.' },
  sling: { name: 'Fronde géante', group: 'guard', r: 1.15, at: 4, max: (h) => floor((h - 2) / 2), hp: 130, price: { wood: 34, fiber: 16 }, rare: [[1, 'rope', 6], [5, 'stone', 8], [8, 'rivet', 9], [10, 'pit', 24]], info: 'Lance des noyaux qui écrasent un groupe entier.' },
  lens: { name: 'Loupe solaire', group: 'guard', r: 1.15, at: 8, max: (h) => floor((h - 6) / 2), hp: 160, price: { wood: 60, fiber: 20 }, rare: [[1, 'glass', 12], [1, 'metal', 14], [9, 'rivet', 12], [11, 'sugar', 16]], info: 'Rend la nuit la lumière du jour, en un trait brûlant.' },
  bulb: { name: 'Lampion', group: 'decor', r: 0.4, at: 1, max: many(8), hp: 40, price: { wood: 2, fiber: 5 }, info: 'Une lumière douce au bord du sentier.' },
  flag: { name: 'Fanion', group: 'decor', r: 0.35, at: 1, max: many(6), hp: 40, price: { wood: 3, fiber: 8 }, info: 'Un ruban cousu qui prend le vent.' },
  seat: { name: 'Banc', group: 'decor', r: 0.85, at: 2, max: many(4), hp: 50, price: { wood: 10 }, info: 'Une allumette, deux bouchons, de la place pour deux.' },
  pot: { name: 'Pot fleuri', group: 'decor', r: 0.6, at: 3, max: many(6), hp: 40, price: { humus: 2, petal: 3 }, info: 'Un capuchon de stylo et trois pétales.' },
}
// The camp stops gaining pieces at the fourteenth ring: after that, only levels.
for (const o of Object.values(kinds)) {
  const most = o.max
  o.max = (h) => most(min(h, 14))
}
const decor = (k) => kinds[k].group === 'decor'
// Steep up to the tenth level, gentle afterwards: the camp keeps growing for hundreds of days.
const slope = (steep, gentle, n) => steep ** min(n, 9) * gentle ** max(0, n - 9)
export const steps = (k) => (decor(k) ? 1 : 99)
export function price(k, l = 1) {
  const o = kinds[k],
    out = {}
  for (const [g, n] of Object.entries(o.price)) out[g] = round(n * slope(1.5, 1.19, l - 1))
  for (const [from, g, n] of o.rare || []) if (l >= from) out[g] = (out[g] || 0) + round(n * slope(1.36, 1.17, l - from))
  return out
}
export const buildTime = (k, l) => (decor(k) ? 2 : min(75, 3 + (k === 'wall' ? 1.6 : 5) * l))
const up = (v, k, l) => v * k ** (l - 1)
export const health = (k, l) => round(up(kinds[k].hp, 1.32, l))

/* ---------- What a level is worth ---------- */
export const effect = {
  store: (l) => round(45 * min(l, 13) ** 1.42 * 1.18 ** max(0, l - 13)),
  hearth: (l) => 10 * l,
  nest: (l) => 1 + floor((l + 1) / 2),
  barrack: (l) => 1 + floor((l + 1) / 2),
  turret: (l) => ({ hit: up(13, 1.2, l), wait: max(0.75, 1.9 * 0.96 ** (l - 1)), range: 10 + 0.45 * l }),
  sling: (l) => ({ hit: up(30, 1.2, l), wait: max(2.6, 5 * 0.97 ** (l - 1)), range: 15 + 0.4 * l, blast: 2.4 + 0.12 * l }),
  lens: (l) => ({ hit: up(16, 1.19, l), range: 14 + 0.4 * l }),
  lamp: (l) => ({ slow: min(0.62, 0.3 + 0.03 * l), hit: up(2, 1.2, l), range: 4.6 + 0.3 * l }),
  trap: (l) => ({ hit: up(15, 1.22, l), slow: 0.5 }),
  wall: (l) => ({ sting: up(4, 1.2, l) }),
}
// Workshops: what goes in, what comes out, seconds for one round at the first level.
export const crafts = {
  bench: { from: { fiber: 2 }, to: ['rope', 1], time: 12 },
  plot: { from: { humus: 1 }, to: ['grain', 9], time: 32 },
  mush: { from: { humus: 1 }, to: ['shroom', 1], time: 55 },
  aphid: { from: { fiber: 2 }, to: ['honey', 1], time: 24 },
  hive: { from: { honey: 2 }, to: ['wax', 1], time: 32 },
  forge: { from: { metal: 2, wood: 2 }, to: ['rivet', 1], time: 30 },
}
export const pace = (l) => 1 + 0.4 * (l - 1)

/* ---------- The heart of the stump ---------- */
const hearts = {
  2: { wood: 40, fiber: 24 },
  3: { wood: 70, fiber: 45, rope: 6, humus: 8 },
  4: { wood: 110, fiber: 70, rope: 14, petal: 14, thorn: 20 },
  5: { wood: 170, fiber: 90, honey: 16, pit: 14, thorn: 40 },
  6: { wood: 240, rope: 36, reed: 30, wax: 14, thorn: 70 },
  7: { wood: 330, pit: 40, metal: 30, wax: 28, shroom: 20 },
  8: { wood: 440, stone: 50, rivet: 20, reed: 60, thorn: 130 },
  9: { wood: 570, glow: 40, rivet: 44, stone: 90, wax: 60 },
  10: { wood: 720, glass: 50, glow: 80, honey: 120, thorn: 220 },
  11: { wood: 900, sugar: 60, glass: 100, rivet: 110 },
  12: { wood: 1150, sugar: 130, stone: 240, wax: 160, thorn: 340 },
}
export function heartPrice(h) {
  if (hearts[h]) return hearts[h]
  const k = 1.15 ** (h - 12),
    a = rare[h % 8],
    b = rare[(h * 3 + 1) % 8]
  const out = { wood: round(1150 * k), rivet: round(150 * k), thorn: round(340 * k) }
  out[a] = round(190 * k)
  if (b !== a) out[b] = round(140 * k)
  return out
}
// Nights to hold before the next level opens.
export const heartNights = (h) => (h <= 2 ? 1 : h <= 12 ? floor(((h - 1) * (h + 5)) / 5) + 1 : 40 + 4 * (h - 12))
export const radius = (h) => min(30, 11.5 + 1.55 * (h - 1))
export const heartHealth = (h) => round(320 * 1.2 ** (h - 1))
// Sentence for the menu: what this level opens, read from the table itself.
export function heartGift(h) {
  const fresh = [],
    more = []
  for (const [k, o] of Object.entries(kinds)) {
    if (o.group === 'decor' || k === 'wall' || k === 'trap') continue
    if (o.at === h) fresh.push(o.name)
    else if (o.at < h && o.max(h) > o.max(h - 1)) more.push(o.name)
  }
  const out = []
  if (h === 2) out.push('Vol en samare')
  if (h >= 3 && h <= 10) out.push(h === 3 ? 'Premier défi aux Cœurs de ronce' : 'Un Cœur de ronce de plus à défier')
  if (h === 12) out.push('Le sceau de la Citerne')
  if (fresh.length) out.push('Nouveau : ' + fresh.join(', '))
  if (more.length) out.push('Une pièce de plus : ' + more.join(', '))
  return out.length ? out : ['Des niveaux plus hauts pour toute la base']
}

/* ---------- Tools and clothes, shared by both foxes ---------- */
export const gear = {
  needle: { name: 'Aiguille', info: 'Coups au contact', price: { wood: 8, fiber: 4 }, rare: [[2, 'thorn', 5], [4, 'pit', 4], [6, 'metal', 8], [9, 'rivet', 8]], show: (l) => round(12 * might('needle', l)) + ' dégâts' },
  sling: { name: 'Fronde', info: 'Tir de graines à distance', price: { wood: 6, fiber: 8 }, rare: [[2, 'rope', 3], [4, 'petal', 6], [7, 'reed', 10], [10, 'glass', 10]], show: (l) => round(15 * might('sling', l)) + ' dégâts' },
  coat: { name: 'Manteau', info: 'Points de vie', price: { fiber: 14 }, rare: [[2, 'thorn', 4], [4, 'petal', 10], [6, 'wax', 10], [9, 'sugar', 12]], show: (l) => '+' + coat(l) + ' PV' },
  pack: { name: 'Sac', info: 'Charge transportée', price: { fiber: 12, wood: 2 }, rare: [[2, 'rope', 3], [5, 'wax', 8], [8, 'reed', 24]], show: (l) => packSize(l) + ' places' },
  sickle: { name: 'Serpe', info: 'Matière par gisement', price: { wood: 10, fiber: 4 }, rare: [[3, 'rope', 5], [5, 'metal', 8], [8, 'glass', 12]], show: (l) => '×' + String(round(reap(l) * 10) / 10).replace('.', ',') },
  boots: { name: 'Bottes', info: 'Vitesse de course', price: { fiber: 10, wood: 4 }, rare: [[2, 'thorn', 3], [4, 'pit', 6], [7, 'glow', 8]], show: (l) => '+' + round((stride(l) - 1) * 100) + ' %' },
}
export function gearPrice(k, l) {
  const out = {}
  for (const [g, n] of Object.entries(gear[k].price)) out[g] = round(n * slope(1.52, 1.19, l - 2) * 1.4)
  for (const [from, g, n] of gear[k].rare) if (l >= from) out[g] = (out[g] || 0) + round(n * slope(1.38, 1.17, l - from))
  return out
}
export const might = (k, l) => (k === 'needle' ? 1.17 : 1.16) ** (l - 1)
export const coat = (l) => 14 * (l - 1)
export const packSize = (l) => 24 + 16 * l + floor(l * l * 0.8)
export const reap = (l) => 1 + 0.32 * (l - 1)
export const stride = (l) => 1 + min(0.35, 0.03 * (l - 1))

/* ---------- Slow knowledge, bought with moon shards ---------- */
export const perks = {
  harvest: { name: 'Main verte', info: '+6 % de matière ramassée', per: 0.06 },
  haul: { name: 'Dos solide', info: '+10 % de place dans le sac', per: 0.1 },
  craft: { name: 'Ateliers', info: '+8 % de cadence aux ateliers', per: 0.08 },
  hands: { name: 'Petites mains', info: '+8 % de récolte des porteurs', per: 0.08 },
  blade: { name: 'Fil d’épine', info: '+6 % de dégâts au contact', per: 0.06 },
  aim: { name: 'Œil de geai', info: '+6 % de dégâts des tirs', per: 0.06 },
  vigor: { name: 'Souffle', info: '+6 points de vie', per: 6 },
  bark: { name: 'Écorce', info: '+8 % de solidité des pièces', per: 0.08 },
  spark: { name: 'Mécanique', info: '+7 % de dégâts des défenses', per: 0.07 },
}
export const perkPrice = (rank) => 1 + floor(rank / 2)
export const perkMax = 10

/* ---------- Soldiers ---------- */
export const troops = {
  lancer: { name: 'Lancier', info: 'Avance et pique', hp: 85, hit: 11, wait: 1.1, range: 2.1, speed: 4.4, price: { wood: 10, grain: 10 } },
  archer: { name: 'Archer', info: 'Tire de loin, au sol et en l’air', hp: 55, hit: 9, wait: 1.35, range: 11, speed: 4.2, price: { wood: 8, fiber: 12, rope: 2 } },
  shield: { name: 'Bouclier', info: 'Attire les coups et tient bon', hp: 170, hit: 6, wait: 1.6, range: 1.9, speed: 3.6, price: { wood: 16, grain: 8, thorn: 6 } },
}
export function troopPrice(k, count) {
  const out = {}
  for (const [g, n] of Object.entries(troops[k].price)) out[g] = round(n * 1.35 ** count)
  if (count > 1) out.shroom = 2 * count
  return out
}
export const drill = (l) => 1.2 ** (l - 1)

/* ---------- What comes at night ---------- */
export const beasts = {
  imp: { name: 'Ronceau', cost: 2, from: 1, hp: 24, pace: 3.7, reach: 1.5, wind: 0.42, rest: 0.9, bite: 7, ram: 6, sight: 6, loot: 1 },
  slug: { name: 'Limace', cost: 3, from: 1, hp: 52, pace: 1.9, reach: 1.7, wind: 0.75, rest: 1.4, bite: 11, ram: 14, sight: 2.8, loot: 1 },
  spider: { name: 'Araignée', cost: 3, from: 2, hp: 38, pace: 3.5, reach: 2.4, wind: 0.5, rest: 1.1, bite: 11, ram: 7, sight: 7, loot: 1 },
  wasp: { name: 'Guêpe noire', cost: 4, from: 6, hp: 30, pace: 4.6, reach: 2, wind: 0.55, rest: 1.3, bite: 12, ram: 9, sight: 9, loot: 2, air: true },
  pede: { name: 'Mille-pattes', cost: 9, from: 10, hp: 150, pace: 2.5, reach: 2, wind: 0.65, rest: 1.3, bite: 17, ram: 26, sight: 3.5, loot: 3 },
  brute: { name: 'Ronceau géant', cost: 14, from: 17, hp: 270, pace: 1.8, reach: 2.3, wind: 0.85, rest: 1.7, bite: 22, ram: 48, sight: 3, loot: 5 },
}
export const chiefs = [
  ['slug', 'La Limace reine', 2.5, 13],
  ['spider', 'L’Araignée pâle', 2.3, 13],
  ['brute', 'Le Vieux Ronceau', 1.7, 3.4],
  ['wasp', 'La Guêpe mère', 2.4, 15],
  ['pede', 'Cent-Anneaux', 1.7, 5],
]
export const toughness = (t) => slope2(1.1, 1.055, t)
export const ferocity = (t) => 1.042 ** (t - 1)
// After the thirty-eighth degree the camp has all its pieces: the beasts harden at the pace of the levels.
function slope2(steep, gentle, t) {
  return steep ** (min(t, 38) - 1) * gentle ** max(0, t - 38)
}
export const budget = (t) => 5 + 2.2 * t ** 0.95
export const waves = (t) => 2 + min(3, floor(t / 6))
export const lanesFor = (t) => (t < 4 ? 1 : t < 11 ? 2 : t < 24 ? 3 : 4)
export const ceiling = (h) => 5 * h + 2
// A workshop rests once this much of its work is waiting on the shelf.
export const shelf = (h) => 30 + 30 * h
export const redNight = (day) => day % 5 === 0
