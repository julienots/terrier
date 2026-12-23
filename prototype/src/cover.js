// What grows where. The ground, the grass and the plants all ask this module.
import { height, obstacles, lake, dist, nest, shore, packet, home, outposts, sites, deck, yard } from './world.js'
import { lands, landWeights, surfaceAt, waterLevel, noise, cistern, cisternCamp, trail } from './lands.js'
const { sin, min, max, abs, hypot } = Math
export const smooth = (a, b, v) => {
  const t = max(0, min(1, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
export function path(x, z) {
  const d = hypot(x, z)
  const lane = min(abs(x), abs(z), abs(d - 76))
  return min(d > 54 ? lane : 100, abs(x + 2 - 2.27 * sin(z * 0.22)), abs(z - 4.1 - 1.6 * sin(x * 0.21)), abs(x - 0.84 * z))
}
const clearings = [
  ...lands.flatMap((l) => [{ ...l.heart, r: 15 }, { ...l.camp, r: 3.4 }, ...l.roots.map((r) => ({ x: r.x, z: r.z, r: 4.6 }))]),
  { ...cistern, r: 23 },
  { ...cisternCamp, r: 3.4 },
]
const w8 = new Float64Array(8),
  near = []
export const make = () => ({ g: 1, s: 0, l: 0, d: 0, r: 0, tint: [0, 0, 0], dense: 1, tall: 1, shade: 1 })
const w5 = new Float64Array(5)
/* g grass, s soil, l fallen leaves, d sand, r rock. */
export function cover(x, z, h, slope, o) {
  const d = hypot(x, z),
    out = smooth(90, 112, d)
  let g = 0,
    s = 0,
    l = 0,
    a = 0,
    r = 0,
    dense = 0,
    tall = 0,
    R = 0,
    G = 0,
    B = 0
  if (out < 1) {
    const k = 1 - out,
      p = path(x, z),
      n = noise(x / 5, z / 5, 7)
    const track = 1 - smooth(0.9, 2.3, p + n * 0.7)
    const red = smooth(24, 40, z + n * 6)
    const wet = 1 - smooth(7, 9, lake(x, z))
    s += k * (track * 0.92 + wet * 0.8 + max(0, n) * 0.16)
    g += k * (1 - track * 0.9) * (1 - wet)
    l += k * (0.12 + red * 0.5) * (1 - wet)
    r += k * smooth(0.7, 1.2, slope) * 0.6
    const q = { x, z }
    const tidy =
      dist(q, home) < 13 || dist(q, nest) < 9 || dist(q, shore) < 6 || dist(q, packet) < 5 || outposts.some((v) => dist(v, q) < 6) || sites.some((v) => dist(v, q) < 3.6)
    dense += k * (1 - track) * (lake(x, z) < 8.2 ? 0 : 1) * smooth(3, 4.6, dist(q, home))
    tall += k * (tidy ? 0.42 : 0.72 + 0.5 * noise(x / 11, z / 11, 9))
    R += k * (0.56 + 0.34 * red + 0.08 * n)
    G += k * (0.7 - 0.25 * red + 0.05 * n)
    B += k * 0.22
  }
  if (out > 0) {
    surfaceAt(x, z, h, slope, w5)
    g += out * w5[0]
    s += out * w5[1]
    l += out * w5[2]
    a += out * w5[3]
    r += out * w5[4]
    const w = landWeights(x, z, w8)
    let rest = 1,
      dn = 0,
      tl = 0,
      tr = 0,
      tg = 0,
      tb = 0
    for (let i = 0; i < 8; i++) {
      const v = w[i],
        c = lands[i]
      rest -= v
      dn += v * c.dense
      tl += v * c.tall
      tr += v * c.grass[0]
      tg += v * c.grass[1]
      tb += v * c.grass[2]
    }
    rest = max(0, rest)
    dn += rest * 0.8
    tl += rest * 1.05
    tr += rest * 0.62
    tg += rest * 0.68
    tb += rest * 0.24
    const patch = noise(x / 19, z / 19, 15),
      fine = noise(x / 4, z / 4, 16)
    let gap = 1
    for (const c of clearings) if (abs(c.x - x) < 24 && abs(c.z - z) < 24) gap = min(gap, smooth(c.r - 3, c.r + 3, hypot(c.x - x, c.z - z) + fine))
    const edge = smooth(1.1, 3, trail(x, z) + fine * 0.5)
    dn *= gap * edge * smooth(waterLevel + 0.15, waterLevel + 0.9, h) * (1 - smooth(0.75, 1.15, slope))
    if (h < 1.05 && deck(x, z) > 0) dn = 0
    s += out * (1 - gap) * 0.9
    dense += out * dn * (0.82 + 0.3 * patch)
    tall += out * tl * (0.86 + 0.42 * patch) * (0.55 + 0.45 * smooth(2, 9, trail(x, z)))
    const v = 1 + 0.12 * fine
    R += out * tr * v
    G += out * tg * v
    B += out * tb
    const hedge = smooth(528, 541, d)
    if (hedge) {
      g += hedge * 6
      dense *= 1 - hedge
      const leafy = 0.75 + 0.35 * fine + 0.2 * noise(x / 1.7, z / 1.7, 17)
      R += (0.24 * leafy - R) * hedge
      G += (0.42 * leafy - G) * hedge
      B += (0.14 * leafy - B) * hedge
    }
  }
  const sum = g + s + l + a + r || 1
  o.g = g / sum
  o.s = s / sum
  o.l = l / sum
  o.d = a / sum
  o.r = r / sum
  o.dense = max(0, min(1, dense))
  o.tall = max(0.12, tall)
  o.tint[0] = min(1, R)
  o.tint[1] = min(1, G)
  o.tint[2] = min(1, B)
  // Trunks, stones and objects darken the ground they rest on.
  let shade = 1
  for (const v of obstacles.near(x, z, 2.6, near)) {
    const gap = hypot(v.x - x, v.z - z) - v.r
    shade = min(shade, 0.42 + 0.58 * smooth(-0.4, 2.4, gap))
    if (gap < 0.25) o.dense = 0
  }
  // The foxes tread the grass flat where they build.
  if (yard.floor.length && hypot(x - home.x, z - home.z) < 34)
    for (const v of yard.floor) {
      const gap = hypot(v.x - x, v.z - z) - v.r
      if (gap > 2) continue
      if (gap < 0.45) o.dense = 0
      else o.tall *= 0.55 + 0.22 * gap
      shade = min(shade, 0.62 + 0.38 * smooth(-0.6, 1.6, gap))
    }
  o.shade = shade
  return o
}
export { height }
