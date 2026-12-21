import * as T from 'three'
import { TAU, vec } from './models.js'
import { rng, height, dist, home, lake } from './world.js'
const { cos, sin, PI } = Math
const pick = rng(219)
const tint = (n) => new T.Color(n)

// Thin curved surfaces keep an edge when lit from behind.
function ribbon(m, n, a, b, point) {
  let start = m.xyz.length / 3
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const l = point(t, -1),
      center = point(t, 0),
      r = point(t, 1)
    const normal = vec()
      .crossVectors(r.clone().sub(l), point(t + 0.001, 0).sub(center))
      .normalize()
    const c = tint(a).lerp(tint(b), t)
    const mid = c.clone().multiplyScalar(1.37)
    m.xyz.push(...l, ...center, ...r)
    m.norm.push(...normal, ...normal, ...normal)
    m.rgb.push(...c, ...mid, ...c)
    if (i) {
      const k = start + i * 3
      m.idx.push(k - 3, k - 2, k, k, k - 2, k + 1, k - 2, k - 1, k + 1, k + 1, k - 1, k + 2)
    }
  }
}
function blade(m, x, y, z, angle, h, w, reach, curve, steps, base, tip) {
  const dx = sin(angle),
    dz = cos(angle)
  ribbon(m, steps, base, tip, (t, s) => {
    const width = w * Math.max(0.015, sin(PI * (0.088 + t * 0.91)) ** 0.58)
    const offset = width * s
    const out = reach * t * (0.46 + 0.54 * t)
    return vec(
      x + out * dx + offset * dz,
      y + t * h + curve * sin(t * PI) + 0.36 * width * (1 - s * s),
      z + out * dz - offset * dx,
    )
  })
}
function fern(m, x, y, z, h, angle) {
  const dx = sin(angle),
    dz = cos(angle)
  const root = (t) => vec(x + dx * t * h, y + h * (1.12 * t - 0.61 * t * t), z + dz * t * h)
  let prev = root(0)
  for (let j = 1; j <= 10; j++) {
    const t = j / 10,
      p = root(t)
    m.rod(prev, p, 0.011 * h, 0.008 * h, 0x9ca539, 4)
    prev = p
    if (j === 1) continue
    const reach = h * (0.022 + 0.208 * sin(PI * t))
    for (const s of [-1, 1]) {
      blade(
        m,
        p.x,
        p.y,
        p.z,
        angle + s * (1.18 - 0.56 * t),
        reach * (0.4 + pick() * 0.28),
        0.046 * h * (1 - t * 0.55),
        reach,
        0.047 * h,
        3,
        0x245229,
        j % 2 ? 0x9ebe3c : 0x719f33,
      )
    }
  }
}
export function underbrush(batchAt, path) {
  for (let i = 0; i < 1650; i++) {
    const x = pick() * 37 - 18.5,
      z = pick() * 29 - 12
    const y = height(x, z) - 0.049,
      margin = path(x, z)
    if (margin < 0.97 || dist({ x, z }, home) < 3.8 || lake(x, z) < 8.7) continue
    const m = batchAt(x, z)
    const scale = (0.26 + pick() * 0.65) * Math.min(1, (margin - 0.7) * 0.6)
    for (let j = 0; j < 4; j++) {
      const a = TAU * pick()
      const h = scale * (0.24 + pick() * 0.68)
      blade(
        m,
        x,
        y,
        z,
        a,
        h,
        0.058 * scale,
        h * (0.2 + 0.67 * pick()),
        h * 0.22,
        3,
        0x254016,
        j % 2 ? 0x90b536 : 0x568429,
      )
    }
  }
  // Leave the paths, combat area and porch open, with branching fern fronds along the banks.
  for (const [x, z, h] of [
    [-7, 5.1, 1.66],
    [3.3, 6.6, 1.47],
    [4.4, 8.5, 1.46],
    [-4.8, 10.4, 1.44],
    [2.5, 10.2, 1.34],
    [6.8, -1, 2.1],
    [-9.3, 3, 1.35],
    [-13.7, 9, 1.68],
    [0.5, -4, 1.9],
    [8, 9.7, 1.07],
    [-5, 1.2, 1.53],
    [15, 15, 2.04],
    [21, 24, 1.35],
  ]) {
    const m = batchAt(x, z)
    for (let j = 0; j < 6; j++)
      fern(m, x, height(x, z) - 0.073, z, h * (0.52 + pick() * 0.55), j * 1.04 + pick() * 0.4)
  }
  for (let i = 0; i < 108; i++) {
    const x = pick() * 27 - 14,
      z = pick() * 19 - 5
    if (path(x, z) < 1.9 || dist({ x, z }, home) < 3.62) continue
    const m = batchAt(x, z)
    for (let j = 0; j < 4; j++) {
      const d = pick() * TAU
      const h = 0.19 + 0.47 * pick(),
        u = x + 0.39 * cos(d),
        v = z + 0.39 * sin(d),
        y = height(u, v)
      m.post(u, y - 0.06, v, 0.012, 0.007, h + 0.05, 0x628038, 4)
      const c = [0xfff0b5, 0xffcb58, 0xb998ec][i % 3]
      for (let k = 0; k < 5; k++)
        blade(m, u, y + h, v, k * 1.255, 0.047, 0.034, 0.105, 0.024, 2, 0xf09d2d, c)
    }
  }
}
export function daisy(m, x, y, z, h, large = false) {
  const lean = sin(x) * 0.29,
    bend = cos(z) * 0.095
  const cx = x + h * lean,
    cy = y + h,
    cz = z + h * bend
  let last = vec(x, y - 0.07, z)
  for (let i = 1; i <= 5; i++) {
    const t = i / 5,
      stem = vec(x + h * lean * t * t, y + t * h, z + h * bend * t)
    m.rod(last, stem, h * (0.014 + 0.012 * (1 - t)), h * (0.013 + 0.011 * (1 - t)), 0x658032, 8)
    if (i < 4)
      blade(
        m,
        stem.x,
        stem.y,
        stem.z,
        i * 2.39 + x,
        h * 0.077,
        h * 0.06,
        h * 0.32,
        h * 0.079,
        6,
        0x30522a,
        0x88aa3c,
      )
    last = stem
  }
  const tilt = 0.4 + 0.2 * cos(x),
    side = 0.51 * sin(x * 4)
  const N = vec(side, tilt, 0.9).normalize()
  const B = vec()
      .crossVectors(vec(0, 1, 0), N)
      .normalize(),
    U = vec().crossVectors(N, B)
  const center = vec(cx, cy, cz)
  const count = large ? 26 : 16
  for (let i = 0; i < count; i++) {
    const a = (i * TAU) / count + (pick() - 0.5) * 0.064
    const length = h * (0.175 + 0.077 * pick()),
      curl = (pick() - 0.5) * h * 0.07
    const dir = B.clone().multiplyScalar(sin(a)).addScaledVector(U, cos(a))
    const tangent = vec().crossVectors(dir, N)
    ribbon(m, large ? 7 : 4, 0xeabba0, i % 3 ? 0xfff9dd : 0xffe6bd, (t, s) => {
      const width = length * Math.min(1, 0.27 + Math.max(0, sin(t * PI * 0.97)) ** 0.46) * 0.153
      return center
        .clone()
        .addScaledVector(dir, 0.061 * h + t * length)
        .addScaledVector(tangent, width * s + 0.065 * length * t * t)
        .addScaledVector(N, curl * t * t + h * (0.029 * sin(t * PI) + 0.009 * s * s + 0.009 * (i % 2)))
    })
  }
  m.ball(cx, cy, cz, h * 0.09, h * 0.081, h * 0.081, 0xd18a19, 0, 14)
  const countSeeds = large ? 74 : 13
  for (let i = 0; i < countSeeds; i++) {
    const a = i * 2.3999,
      r = Math.sqrt(i / countSeeds)
    const p = center
      .clone()
      .addScaledVector(B, h * r * 0.09 * cos(a))
      .addScaledVector(U, h * r * 0.09 * sin(a))
      .addScaledVector(N, h * 0.085 * Math.sqrt(1 - r * r))
    m.ball(...p, h * 0.011, h * 0.012, h * 0.011, i % 3 ? 0xf9b32e : 0xfcd160, 0, 5)
  }
}
export function mushroom(m, x, y, z, h, large = false) {
  const bend = sin(x) * h * 0.085,
    center = x + bend
  m.rod([x, y - 0.05, z], [center, y + 0.78 * h, z], 0.112 * h, 0.063 * h, 0xd7bda0, 14)
  m.ball(x, y + 0.13 * h, z, 0.142 * h, 0.21 * h, 0.142 * h, 0xd6c6a9, 0, 12)
  m.rod(
    [x + 0.62 * bend, y + 0.4 * h, z],
    [x + 0.67 * bend, y + 0.5 * h, z],
    0.15 * h,
    0.086 * h,
    0xfae1b4,
    14,
  )
  const count = large ? 32 : 14
  // Pale, radially ribbed gills and a gently rippled, asymmetric cap.
  const shell = (t, a) => {
    const radius = sin(t * 1.47) * 0.49 * h * (1 + 0.026 * cos(5 * a))
    const p = vec(
      center + radius * sin(a),
      y + h * (0.756 + cos(t * 1.47) * 0.295 + 0.017 * sin(a * 4) * t),
      z + radius * cos(a),
    )
    const n = vec(sin(a) * t, 0.66 * cos(t * 1.47), cos(a) * t).normalize()
    return [p, n]
  }
  for (let i = 0; i <= count; i++) {
    const a = (TAU * i) / count
    for (let j = 0; j <= 7; j++) {
      const t = j / 7,
        [p, n] = shell(t, a)
      const color = tint(0x9b2210)
        .lerp(tint(0xf88525), t ** 3)
        .multiplyScalar(0.88 + 0.21 * pick())
      const k = m.xyz.length / 3
      m.xyz.push(...p)
      m.norm.push(...n)
      m.rgb.push(...color)
      if (j && i) m.idx.push(k - 9, k, k - 1, k - 9, k - 8, k)
    }
    if (i < count) {
      const edge = shell(1, a)[0],
        next = shell(1, a + TAU / count)[0]
      const core = vec(center, y + 0.655 * h, z)
      m.tri(core, edge, next, 0xac7352, 0xffe4bd)
      if (large) m.rod(core, edge, h * 0.016, h * 0.01, 0xffdfae, 5)
    }
  }
  for (let i = 0; i < (large ? 53 : 15); i++) {
    const [p, n] = shell(0.12 + 0.84 * Math.sqrt(pick()), i * 2.397)
    const size = h * (0.008 + 0.024 * pick())
    m.rod(
      p.clone().addScaledVector(n, -0.009 * h),
      p.clone().addScaledVector(n, 0.009 * h),
      size,
      size * 0.65,
      i % 3 ? 0xffedb5 : 0xf3cb91,
      6,
    )
  }
}
