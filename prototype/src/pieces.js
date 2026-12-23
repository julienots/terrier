// The shapes of the camp: one drawing per piece and per level, made of found things.
import { Model, TAU, coarse, vec } from './models.js'
import * as T from 'three'
const { sin, cos, min, max, floor, sqrt, PI, abs } = Math
const bark = 0x7d4526,
  bark2 = 0x98592c,
  pale = 0xc98f52,
  end = 0xe7aa6e,
  cord = 0xd9b06c,
  dark = 0x4a281a,
  leaf = 0x6f9a38,
  leaf2 = 0x8db543,
  red = 0xc4452a,
  steel = 0xaeb8ba,
  steel2 = 0x7f8c90,
  stone = 0x8d8a80,
  stone2 = 0xa7a295,
  gold = 0xe0a63e,
  spine = 0x8c3a30,
  soil = 0x52301c,
  lit = 0xffcf62,
  cream = 0xeedcb0
const at = (a, r, y = 0, x = 0, z = 0) => [x + sin(a) * r, y, z + cos(a) * r]
// A gently bent stick, in short pieces.
function stick(m, a, b, r, R, color, bend = 0.1, n = 4) {
  const p = (t) => a.map((v, i) => v + (b[i] - v) * t + (i === 1 ? 0 : bend * sin(PI * t) * (i ? 0.7 : 1)))
  for (let i = 0; i < n; i++) m.rod(p(i / n), p((i + 1) / n), r + ((R - r) * i) / n, r + ((R - r) * (i + 1)) / n, color, 8)
}
function cord3(m, x, y, z, r, axis = 'y', n = 2) {
  for (let i = 0; i < n; i++) m.ring(x, y + i * 0.045, z, r, 0.026, i % 2 ? cord : 0xb98a4c, axis, 14)
}
function blade(m, a, b, w, c, tip = c) {
  const d = vec(...b).sub(vec(...a)),
    s = vec(d.z, 0, -d.x)
  if (s.lengthSq() < 1e-4) s.set(1, 0, 0)
  s.normalize().multiplyScalar(w)
  const mid = vec(...a).lerp(vec(...b), 0.45)
  mid.y += d.length() * 0.09
  const L = mid.clone().add(s).toArray(),
    R = mid.clone().sub(s).toArray()
  m.tri(a, R, L, c, c)
  m.tri(L, R, b, c, tip)
}
const pebble = (m, a, r, y, s, x = 0, z = 0, c = stone) => m.ball(x + sin(a) * r, y, z + cos(a) * r, s * 1.1, s * 0.8, s, c, a, 9)
function toadstool(m, x, y, z, h, r, cap = red, dots = true) {
  stick(m, [x, y, z], [x + h * 0.08, y + h, z], h * 0.13, h * 0.09, cream, h * 0.06, 3)
  const X = x + h * 0.08
  m.ball(X, y + h, z, r, r * 0.55, r, cap, 0, 14)
  m.ball(X, y + h - r * 0.08, z, r * 0.9, r * 0.2, r * 0.9, 0xe6cfa2, 0, 12)
  if (dots) for (let i = 0; i < 7; i++) m.ball(X + sin(i * 2.4) * r * 0.6, y + h + r * (0.44 - 0.03 * i), z + cos(i * 2.4) * r * 0.6, r * 0.12, r * 0.07, r * 0.12, 0xf6ead0, 0, 6)
}
function pane(m, x, y, z, r, a = 0) {
  // A round window that looks away from the axis.
  const s = sin(a),
    c = cos(a)
  m.ball(x, y, z, r * (abs(c) * 0.86 + 0.14), r, r * (abs(s) * 0.86 + 0.14), lit, 0, 14)
  for (let i = 0; i < 12; i++) {
    const p = (i) => [x + c * r * cos((i * TAU) / 12) + s * 0.05, y + r * sin((i * TAU) / 12), z - s * r * cos((i * TAU) / 12) + c * 0.05]
    m.rod(p(i), p(i + 1), r * 0.16, r * 0.16, dark, 5)
  }
  m.rod([x + s * r * 0.17, y - r, z + c * r * 0.17], [x + s * r * 0.17, y + r, z + c * r * 0.17], r * 0.07, r * 0.07, dark, 5)
}
function sack(m, x, z, s, c = 0xb99a63) {
  m.ball(x, s * 0.42, z, s * 0.42, s * 0.46, s * 0.4, c, 0, 12)
  m.ring(x, s * 0.84, z, s * 0.13, s * 0.05, red, 'y', 9)
  m.rod([x, s * 0.84, z], [x + 0.02, s * 1.06, z], s * 0.08, s * 0.2, c, 9)
}

const draw = {
  bench(m, l) {
    // Half a hazel branch on forked feet, with more and more tools around.
    for (const x of [-0.72, 0.72]) for (const z of [-0.28, 0.3]) stick(m, [x * 1.12, 0, z * 1.3], [x, 0.72, z], 0.1, 0.075, bark, 0.05, 3)
    for (let i = -2; i <= 2; i++) m.rod([-1.02 + 0.02 * i, 0.78, i * 0.17], [1.0 - 0.03 * i, 0.79, i * 0.17], 0.105, 0.095, i % 2 ? bark2 : pale, 9)
    for (const x of [-0.74, 0.72]) cord3(m, x, 0.62, 0, 0.12, 'y')
    m.rod([-0.55, 0.86, 0.05], [-0.55, 1.26, 0.05], 0.17, 0.17, 0xd8c39a, 14)
    for (let i = 0; i < 7; i++) m.ring(-0.55, 0.92 + i * 0.047, 0.05, 0.175, 0.026, i % 2 ? 0xc9a464 : 0xe6c98c, 'y', 14)
    for (const y of [0.86, 1.27]) m.ring(-0.55, y, 0.05, 0.19, 0.03, bark, 'y', 14)
    if (l > 1) (m.rod([0.15, 0.93, 0.1], [0.85, 0.95, -0.06], 0.035, 0.035, bark2, 7), m.rod([0.15, 0.95, 0.02], [0.13, 0.95, 0.2], 0.075, 0.075, steel, 9))
    if (l > 2) {
      // The rack: thorns, needles and hooks.
      for (const x of [-0.85, 0.85]) stick(m, [x, 0, -0.55], [x * 0.94, 1.95, -0.5], 0.075, 0.05, bark, 0.07)
      for (const y of [1.35, 1.8]) m.rod([-0.92, y, -0.52], [0.92, y + 0.03, -0.52], 0.04, 0.04, pale, 7)
      const n = min(7, l)
      for (let i = 0; i < n; i++) m.rod([-0.66 + (i * 1.32) / max(1, n - 1), 1.8, -0.47], [-0.64 + (i * 1.32) / max(1, n - 1), 1.42 - 0.08 * (i % 3), -0.45], 0.032, 0.006, i % 2 ? steel : spine, 6)
    }
    if (l > 4) for (let i = 0; i < 3; i++) (m.rod([1.02, 0.16 + i * 0.2, -0.24 + i * 0.05], [1.02, 0.16 + i * 0.2, 0.26 + i * 0.05], 0.1, 0.1, [red, 0x4d8790, 0xe0b04e][i], 12), m.ring(1.02, 0.16 + i * 0.2, -0.22 + i * 0.05, 0.12, 0.02, bark, 'z', 12), m.ring(1.02, 0.16 + i * 0.2, 0.26 + i * 0.05, 0.12, 0.02, bark, 'z', 12))
    if (l > 6) (m.rod([0.35, 0.88, -0.05], [0.35, 1.05, -0.05], 0.12, 0.16, steel2, 12), m.ball(0.35, 1.1, -0.05, 0.22, 0.06, 0.13, steel, 0, 12))
    if (l > 7) {
      // A leaf roof keeps the threads dry.
      for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) blade(m, [i * 0.33, 2.32, -0.35], [i * 0.38, 1.88, -0.35 + s * 0.85], 0.24, i % 2 ? leaf : leaf2, 0xb7c95a)
      m.rod([-1.1, 2.32, -0.35], [1.1, 2.34, -0.35], 0.05, 0.05, bark, 7)
      for (const x of [-0.8, 0.8]) m.rod([x, 1.9, -0.5], [x, 2.32, -0.35], 0.045, 0.04, bark, 6)
    }
    if (l > 9) (m.rod([-0.95, 2.28, 0.1], [-0.95, 1.95, 0.12], 0.012, 0.012, cord, 4), m.ball(-0.95, 1.84, 0.12, 0.13, 0.15, 0.13, lit, 0, 12), m.ring(-0.95, 1.95, 0.12, 0.09, 0.025, gold, 'y', 10))
  },
  store(m, l) {
    // A walnut barrel that grows into a silo.
    const h = 1.15 + 0.17 * min(l, 12),
      r = 1.02 + 0.02 * min(l, 10)
    for (let i = 0; i < 16; i++) {
      const a = (i * TAU) / 16,
        p = (y, k) => at(a, r * k, y)
      m.rod(p(0, 0.9), p(h * 0.5, 1.06), 0.19, 0.2, i % 2 ? bark2 : pale, 7)
      m.rod(p(h * 0.5, 1.06), p(h, 0.94), 0.2, 0.17, i % 2 ? bark2 : pale, 7)
    }
    m.rod([0, 0.02, 0], [0, h, 0], r * 0.98, r * 0.98, dark, 18)
    const band = l > 8 ? gold : l > 5 ? steel2 : cord
    for (const y of [0.18, 0.5, 0.84]) m.ring(0, h * y, 0, r * (1.17 - abs(y - 0.5) * 0.2), 0.05, band, 'y', 26)
    // Acorn cap, with its scales and its tail.
    for (let k = 0; k < 4; k++) for (let i = 0; i < 18 - k * 3; i++) {
      const a = ((i + (k % 2) * 0.5) * TAU) / (18 - k * 3),
        q = r * (1.28 - k * 0.31)
      m.ball(sin(a) * q, h + 0.08 + k * 0.22, cos(a) * q, 0.24, 0.15, 0.24, k % 2 ? 0x73421f : 0x8a5328, 0, 7)
    }
    m.ball(0, h + 0.22, 0, r * 1.15, 0.72, r * 1.15, 0x6b3c1d, 0, 16)
    stick(m, [0, h + 0.85, 0], [0.12, h + 1.25, 0], 0.1, 0.06, dark, 0.05, 3)
    // The hatch and what overflows from it.
    m.ball(0, 0.52, r * 1.02, 0.42, 0.48, 0.18, dark, 0, 14)
    m.ring(0, 0.52, r * 1.14, 0.42, 0.055, pale, 'z', 18)
    sack(m, 1.05, 0.98, 0.72)
    if (l > 1) for (let i = 0; i < 3; i++) m.rod([-1.25, 0.12 + (i === 2 ? 0.2 : 0), 0.55 + (i % 2) * 0.24 + (i === 2 ? 0.12 : 0)], [-0.6, 0.12 + (i === 2 ? 0.2 : 0), 1.18 + (i % 2) * 0.12], 0.11, 0.11, i % 2 ? bark : bark2, 8)
    if (l > 2) sack(m, 1.38, 0.35, 0.56, 0xa58a5c)
    if (l > 3) (stick(m, [-0.98, 0, 0.95], [-0.72, h + 0.2, 0.5], 0.05, 0.045, bark, 0.02), stick(m, [-0.66, 0, 1.2], [-0.46, h + 0.2, 0.74], 0.05, 0.045, bark, 0.02))
    if (l > 3) for (let i = 1; i < 6; i++) m.rod([-0.98 + 0.045 * i, (i * (h + 0.1)) / 6, 0.95 - 0.075 * i], [-0.66 + 0.035 * i, (i * (h + 0.1)) / 6, 1.2 - 0.077 * i], 0.03, 0.03, pale, 6)
    // Side silos.
    for (let i = 0; i < min(3, floor((l - 2) / 3)); i++) {
      const [x, z] = at(2.3 + i * 0.9, 1.3).filter((_, j) => j !== 1),
        H = h * (0.72 + 0.12 * i)
      m.rod([x, 0, z], [x, H, z], 0.38, 0.36, i % 2 ? 0x9aa9a6 : 0xb5653a, 16)
      for (let j = 0; j < 6; j++) m.ring(x, 0.15 + (j * H) / 6, z, 0.39, 0.028, i % 2 ? 0x7d8c8a : 0x8e4a29, 'y', 16)
      m.ball(x, H, z, 0.46, 0.34, 0.46, i % 2 ? leaf : 0x73421f, 0, 14)
    }
    if (l > 6) pane(m, 0.62, h * 0.72, r * 0.98, 0.17, 0.5)
  },
  hearth(m, l) {
    for (let i = 0; i < 11; i++) pebble(m, (i * TAU) / 11, 0.72, 0.13, 0.2 + 0.03 * (i % 3), 0, 0, i % 2 ? stone : stone2)
    m.ball(0, 0.04, 0, 0.6, 0.1, 0.6, 0x2a1a14, 0, 12)
    for (let i = 0; i < 5; i++) m.rod(at(i * 1.257, 0.46, 0.08), at(i * 1.257 + PI, 0.06, 0.5), 0.085, 0.06, i % 2 ? 0x3a2219 : bark, 8)
    for (let i = 0; i < 6; i++) m.ball(...at(i * 2.4, 0.24, 0.13), 0.1, 0.07, 0.1, 0xffa030, 0, 7)
    if (l > 1) for (let i = 0; i < 2; i++) m.rod(at(1.2 + i * 2.6, 1.0, 0.16, 0, 0).map((v, j) => v + (j === 0 ? -0.35 : 0)), at(1.2 + i * 2.6, 1.0, 0.16).map((v, j) => v + (j === 0 ? 0.35 : 0)), 0.15, 0.14, i ? bark2 : bark, 10)
    if (l > 2) {
      for (const s of [-1, 1]) (stick(m, [s * 0.86, 0, 0], [s * 0.74, 1.3, 0], 0.06, 0.05, bark, 0.04), m.rod([s * 0.74, 1.24, 0], [s * 0.86, 1.46, 0], 0.045, 0.03, bark, 6))
      m.rod([-0.86, 1.34, 0], [0.86, 1.34, 0], 0.04, 0.04, bark2, 7)
      m.rod([0, 1.34, 0], [0, 1.02, 0], 0.014, 0.014, steel2, 4)
      // A thimble for a cauldron.
      m.rod([0, 0.62, 0], [0, 1.0, 0], 0.22, 0.31, steel2, 16)
      m.ring(0, 1.0, 0, 0.31, 0.035, steel, 'y', 18)
      m.ball(0, 0.97, 0, 0.28, 0.05, 0.28, 0xc77a35, 0, 12)
    }
    if (l > 4) for (let k = 0; k < min(3, l - 4); k++) for (let i = 0; i < 9; i++) if (i > 1 && i < 8) pebble(m, (i * TAU) / 9 + PI + k * 0.35, 0.92, 0.36 + k * 0.26, 0.2, 0, 0, (i + k) % 2 ? stone : stone2)
    if (l > 7) {
      for (let k = 0; k < 7; k++) for (let i = 0; i < 7; i++) pebble(m, (i * TAU) / 7 + k * 0.4, 0.66 - min(k, 3) * 0.085, 1.42 + k * 0.21, 0.19, 0, -0.55, (i + k) % 2 ? stone : 0x9c7a62)
      for (const s of [-1, 1]) for (let k = 0; k < 5; k++) pebble(m, s * 1.5, 0.62, 0.4 + k * 0.26, 0.21, 0, -0.55, k % 2 ? stone2 : stone)
    }
    if (l > 9) for (const s of [-1, 1]) (m.ball(s * 0.95, 0.24, 0.55, 0.26, 0.22, 0.26, red, 0, 12), m.ring(s * 0.95, 0.28, 0.55, 0.2, 0.03, gold, 'y', 12))
  },
  nest(m, l) {
    // Woven grass domes. Each family adds its own.
    const domes = [[0, 0.1, 1.0], [0.95, -0.45, 0.62], [-0.98, -0.35, 0.66], [0.15, -1.0, 0.7]].slice(0, 1 + floor(l / 2.5))
    const up = l > 7 ? 1 : 0
    for (const [j, [x, z, r]] of domes.entries()) {
      const h = r * (1.28 + 0.05 * min(l, 8))
      for (let k = 0; k < 8; k++) {
        const t = k / 8,
          q = r * sqrt(1 - t * t) * 0.98
        m.ring(x, 0.1 + t * h, z, q, 0.12 * r + 0.03, k % 2 ? 0xa8843c : 0xbf9a4e, 'y', 18)
      }
      m.ball(x, 0.1 + 0.88 * h, z, r * 0.5, 0.19 * r, r * 0.5, 0xb18d44, 0, 14)
      m.ball(x, 0.05, z, r * 0.95, h, r * 0.95, 0xa9813c, 0, 16)
      for (let i = 0; i < 9; i++) blade(m, [x + sin(i * 0.7) * r * 0.2, h + 0.16, z + cos(i * 0.7) * r * 0.2], [x + sin(i * 0.7) * r * 0.8, h * 0.72 + 0.14, z + cos(i * 0.7) * r * 0.75], 0.17 * r, i % 2 ? leaf : leaf2, 0xc3c45c)
      const a = Math.atan2(x, z + 0.4) * 0.7,
        dx = x + sin(a) * r * 0.9,
        dz = z + cos(a) * r * 0.9
      if (j < 3) {
        m.ball(dx, 0.36 * r + 0.08, dz, 0.3 * r + 0.05, 0.4 * r + 0.05, 0.3 * r + 0.05, dark, 0, 12)
        pane(m, x + sin(a + 0.8) * r * 1.0, h * 0.5, z + cos(a + 0.8) * r * 1.0, 0.16 * r + 0.03, a + 0.8)
      }
    }
    if (up) {
      stick(m, [-0.15, 1.3, 0], [-0.1, 2.35, -0.05], 0.14, 0.11, bark, 0.06)
      for (let k = 0; k < 6; k++) m.ring(-0.1, 2.2 + k * 0.13, -0.05, 0.46 * sqrt(1 - (k / 6.2) ** 2), 0.075, k % 2 ? 0xc7a052 : 0xdcb868, 'y', 16)
      pane(m, -0.1, 2.42, 0.38, 0.13)
      for (let i = 0; i < 8; i++) blade(m, [-0.1, 3.05, -0.05], at(i * 0.785, 0.66, 2.6, -0.1, -0.05), 0.13, i % 2 ? red : 0xd96a3c, 0xe8a04c)
    }
    // Little baskets and a washing line.
    for (let i = 0; i < min(3, l); i++) (m.rod([0.62 + i * 0.26, 0, 1.02 - i * 0.3], [0.62 + i * 0.26, 0.24, 1.02 - i * 0.3], 0.13, 0.17, 0xb98a4c, 10), m.ball(0.62 + i * 0.26, 0.26, 1.02 - i * 0.3, 0.14, 0.08, 0.14, [0xc67327, leaf2, red][i], 0, 8))
    if (l > 3) {
      stick(m, [-1.35, 0, 0.75], [-1.3, 1.1, 0.75], 0.04, 0.03, bark, 0.03)
      m.rod([-1.3, 1.06, 0.75], [-0.55, 1.12, 0.6], 0.012, 0.012, cream, 4)
      for (let i = 0; i < 3; i++) blade(m, [-1.15 + i * 0.22, 1.08, 0.73 - i * 0.04], [-1.13 + i * 0.22, 0.72, 0.75 - i * 0.04], 0.1, [red, 0x4d8790, 0xe0b04e][i], cream)
    }
  },
  plot(m, l) {
    // A bed edged with bark, sown in a spiral.
    for (let i = 0; i < 18; i++) m.rod(at((i * TAU) / 18, 1.3, 0.12), at(((i + 1.05) * TAU) / 18, 1.3, 0.13), 0.13, 0.12, l > 7 ? (i % 2 ? stone : stone2) : i % 2 ? bark : bark2, 7)
    m.ball(0, 0.02, 0, 1.24, 0.2, 1.24, soil, 0, 20)
    const n = 7 + 2 * min(l, 11)
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        r = 1.1 * sqrt((i + 0.5) / n),
        [x, , z] = at(a, r),
        h = 0.34 + 0.06 * min(l, 8) + 0.14 * sin(i * 3.1)
      if (i % 4 === 3 && l > 2) {
        // Pumpkins between the stems.
        for (let k = 0; k < 6; k++) m.ball(x + sin(k * 1.05) * 0.09, 0.27, z + cos(k * 1.05) * 0.09, 0.11, 0.13, 0.11, k % 2 ? 0xe0781f : 0xf09030, 0, 7)
        m.rod([x, 0.36, z], [x + 0.03, 0.48, z], 0.025, 0.015, leaf, 5)
        blade(m, [x, 0.3, z], [x + 0.28 * sin(a + 1), 0.34, z + 0.28 * cos(a + 1)], 0.1, leaf2)
        continue
      }
      stick(m, [x, 0.15, z], [x + 0.05 * sin(a), 0.15 + h, z + 0.05 * cos(a)], 0.022, 0.014, leaf, 0.03, 2)
      for (const s of [0, 2.2, 4.4]) blade(m, [x, 0.15 + h * 0.3, z], [x + sin(a + s) * 0.22, 0.15 + h * 0.62, z + cos(a + s) * 0.22], 0.055, i % 2 ? leaf : leaf2, 0xb8d25a)
      m.ball(x + 0.05 * sin(a), 0.2 + h, z + 0.05 * cos(a), 0.05, 0.11, 0.05, i % 3 ? 0xe2b54a : 0xc67327, 0, 7)
    }
    if (l > 4) {
      // The scarecrow: a clothes peg in a cloth scarf.
      m.rod([0, 0.1, 0], [0, 1.5, 0], 0.05, 0.045, pale, 7)
      m.rod([-0.5, 1.1, 0], [0.5, 1.16, 0], 0.04, 0.035, pale, 7)
      m.ball(0, 1.5, 0, 0.17, 0.19, 0.17, cream, 0, 12)
      m.ball(0, 1.64, 0, 0.27, 0.07, 0.27, bark2, 0, 12)
      m.rod([0, 1.64, 0], [0.03, 1.9, 0], 0.15, 0.04, bark2, 10)
      m.ring(0, 1.32, 0, 0.1, 0.05, red, 'y', 10)
      for (const s of [-1, 1]) blade(m, [s * 0.22, 1.14, 0], [s * 0.34, 0.62, 0.05], 0.2, red, 0xe8683a)
    }
    if (l > 8) for (const [i, s] of [[0, 1], [1, -1]]) for (let k = 0; k < 9; k++) m.rod(at((k * TAU) / 9, 0.32, 0.2, s * 0.68, 0.35 - i * 0.7), [s * 0.68, 0.92, 0.35 - i * 0.7], 0.018, 0.014, gold, 4)
  },
  mush(m, l) {
    // A hollow log laid on the moss, covered with caps.
    m.rod([-1.15, 0.36, -0.1], [1.12, 0.4, 0.05], 0.42, 0.37, bark, 16)
    for (let i = 0; i < 9; i++) m.rod([-1.12, 0.38 + 0.4 * sin(i * 0.7), -0.1 + 0.4 * cos(i * 0.7)], [1.08, 0.4 + 0.36 * sin(i * 0.7 + 0.2), 0.05 + 0.36 * cos(i * 0.7 + 0.2)], 0.055, 0.045, i % 2 ? 0x5f331b : bark2, 5)
    for (const [x, z, r] of [[-1.17, -0.1, 0.36], [1.14, 0.05, 0.31]]) (m.ball(x, 0.38, z, 0.05, r, r, dark, 0, 12), m.ring(x, 0.38, z, r, 0.055, end, 'x', 16))
    for (let i = 0; i < 7; i++) m.ball(-0.9 + i * 0.3, 0.68 + 0.03 * sin(i * 4), -0.1 + 0.12 * sin(i * 2), 0.24, 0.1, 0.22, i % 2 ? leaf : 0x5c8530, 0, 8)
    const n = 4 + min(l, 12)
    for (let i = 0; i < n; i++) {
      const on = i % 2 === 0,
        x = -0.95 + (1.9 * ((i * 0.618) % 1)),
        z = on ? -0.05 + 0.14 * sin(i * 5) : (i % 4 === 1 ? 1 : -1) * (0.62 + 0.28 * ((i * 0.37) % 1)),
        s = 0.3 + 0.05 * (i % 4) + 0.02 * min(l, 10)
      toadstool(m, x, on ? 0.7 : 0, z, s, s * 0.62, l > 6 && i % 3 === 0 ? 0xffb84a : [0xc8643a, red, 0xb98048][i % 3], i % 3 === 1)
    }
    if (l > 5) {
      for (const [x, z] of [[-1.1, -0.85], [1.1, -0.85], [1.1, 0.85], [-1.1, 0.85]]) stick(m, [x, 0, z], [x * 0.9, 1.6, z * 0.8], 0.05, 0.035, bark, 0.05)
      for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) blade(m, [i * 0.34, 1.98, 0], [i * 0.4, 1.5, s * 1.0], 0.25, i % 2 ? 0x5c8530 : leaf, 0xa8b850)
    }
  },
  aphid(m, l) {
    // A small meadow under its own leaf, with fat green guests.
    for (let i = 0; i < 14; i++) {
      const a = (i * TAU) / 14 + 0.22
      if (i === 13) continue
      stick(m, at(a, 1.2), at(a, 1.24, 0.5), 0.05, 0.035, i % 2 ? bark2 : pale, 0.02, 2)
      if (i < 12) for (const y of [0.2, 0.4]) m.rod(at(a, 1.22, y), at(a + TAU / 14, 1.22, y + 0.02), 0.026, 0.026, bark2, 5)
    }
    const stems = 2 + floor(min(l, 11) / 4)
    for (let j = 0; j < stems; j++) {
      const a = j * 2.3 + 0.5,
        p = at(a, 0.42),
        t = at(a, 0.7, 1.45 + 0.24 * j + 0.03 * l)
      stick(m, p, t, 0.07, 0.04, leaf, 0.16, 5)
      for (let i = 0; i < 4; i++) blade(m, t, [t[0] + sin(a + i * 1.57) * 0.85, t[1] - 0.12, t[2] + cos(a + i * 1.57) * 0.85], 0.32, i % 2 ? leaf : leaf2, 0xbcd864)
      for (let k = 0; k < 3; k++) (m.ball(p[0] + (t[0] - p[0]) * (0.3 + k * 0.2) + 0.1, 0.35 + k * 0.33, p[2] + (t[2] - p[2]) * (0.3 + k * 0.2), 0.08, 0.1, 0.12, 0xa8d060, 0, 8))
    }
    for (let i = 0; i < 2 + min(l, 9); i++) {
      const [x, , z] = at(i * 2.4 + 1, 0.35 + 0.75 * ((i * 0.618) % 1)),
        s = 0.17 + 0.03 * (i % 3),
        a = i * 1.9
      m.ball(x, s * 0.95, z, s * 0.95, s * 0.86, s * 1.2, i % 4 === 3 ? 0xe8a4a0 : 0xa8d060, 0, 12)
      m.ball(x + sin(a) * s, s * 1.0, z + cos(a) * s, s * 0.55, s * 0.5, s * 0.55, 0x8fbd4c, 0, 9)
      for (const q of [-0.45, 0.45]) (m.ball(x + sin(a + q) * s * 1.45, s * 1.15, z + cos(a + q) * s * 1.45, 0.022, 0.022, 0.022, 0x1a1410, 0, 5), m.rod([x + sin(a + q) * s * 1.2, s * 1.4, z + cos(a + q) * s * 1.2], [x + sin(a + q) * s * 2.1, s * 2, z + cos(a + q) * s * 2.1], 0.009, 0.006, 0x5c7a2c, 4))
    }
    if (l > 2) (m.rod([0.95, 0, 0.6], [0.95, 0.34, 0.6], 0.17, 0.23, 0xd9a441, 14), m.ball(0.95, 0.35, 0.6, 0.2, 0.05, 0.2, lit, 0, 12))
    if (l > 6) for (let i = 0; i < 4; i++) (m.rod(at(i * 1.5 + 0.8, 1.05, 0), at(i * 1.5 + 0.8, 1.05, 0.26), 0.11, 0.14, i % 2 ? 0x4d8790 : red, 12), m.ball(...at(i * 1.5 + 0.8, 1.05, 0.27), 0.12, 0.03, 0.12, lit, 0, 9))
  },
  hive(m, l) {
    const list = [[0, 0, 0.78], [0.86, 0.5, 0.42], [-0.88, 0.42, 0.45], [0.05, -0.9, 0.42]].slice(0, 1 + floor(l / 3))
    for (const [j, [x, z, r]] of list.entries()) {
      const y0 = j ? 0.12 : 0.32,
        n = j ? 8 : 9 + min(5, floor(l / 2)),
        H = r * (j ? 1.7 : 1.7 + 0.06 * min(l, 10))
      for (let k = 0; k < n; k++) {
        const t = k / n,
          q = r * (1 - t ** 2.4) * (0.9 + 0.12 * sin(t * PI))
        m.ring(x, y0 + t * H, z, max(0.07, q), 0.1 * r + 0.03, k % 2 ? 0xe0ab4c : 0xc98d38, 'y', 20)
      }
      m.ball(x, y0, z, r * 0.88, H * 0.94, r * 0.88, 0xa8701f, 0, 14)
      m.ball(x, y0 + 0.28 * r, z + r * 0.94, 0.17 * r + 0.05, 0.2 * r + 0.05, 0.12, 0x2a1609, 0, 10)
      m.ring(x, y0 + 0.28 * r, z + r * 1.0, 0.17 * r + 0.06, 0.03, 0xf0c566, 'z', 12)
      for (let i = 0; i < 4; i++) m.rod([x + sin(i * 1.57 + 0.78) * r * 0.66, 0, z + cos(i * 1.57 + 0.78) * r * 0.66], [x + sin(i * 1.57 + 0.78) * r * 0.6, y0, z + cos(i * 1.57 + 0.78) * r * 0.6], 0.07, 0.07, bark, 7)
      m.rod([x, y0 - 0.06, z], [x, y0 + 0.02, z], r * 1.08, r * 1.08, bark2, 18)
    }
    if (l > 4) for (let i = 0; i < 5; i++) {
      const [x, , z] = at(i * 1.25 + 0.6, 1.12)
      stick(m, [x, 0, z], [x + 0.04, 0.5 + 0.1 * (i % 3), z], 0.02, 0.016, leaf, 0.04, 2)
      for (let k = 0; k < 6; k++) blade(m, [x + 0.04, 0.5 + 0.1 * (i % 3), z], [x + 0.04 + sin(k * 1.05) * 0.18, 0.56 + 0.1 * (i % 3), z + cos(k * 1.05) * 0.18], 0.06, [0xe8a0b8, 0xf0e2c0, 0xb79be0][i % 3], 0xffffff)
      m.ball(x + 0.04, 0.53 + 0.1 * (i % 3), z, 0.05, 0.04, 0.05, lit, 0, 7)
    }
    if (l > 7) for (let i = 0; i < 9; i++) blade(m, [0, 2.3, 0], at(i * 0.7, 0.95, 1.72), 0.27, i % 2 ? red : 0xd96a3c, 0xf0b060)
  },
  forge(m, l) {
    // A kiln of river stones with a tin throat.
    for (let k = 0; k < 7; k++) {
      const q = 0.86 - 0.055 * k,
        n = 11 - floor(k / 2)
      for (let i = 0; i < n; i++) {
        const a = ((i + (k % 2) * 0.5) * TAU) / n
        if (k < 3 && abs(Math.atan2(sin(a), cos(a))) < 0.5) continue
        pebble(m, a, q, 0.16 + k * 0.25, 0.24, -0.35, -0.2, [stone, stone2, 0x9c7a62][(i + k) % 3])
      }
    }
    m.ball(-0.35, 0.4, -0.2, 0.74, 0.9, 0.74, 0x2a1a14, 0, 14)
    m.ball(-0.35, 0.3, 0.36, 0.36, 0.3, 0.16, 0xffa030, 0, 12)
    const H = 2.5 + 0.12 * min(12, l)
    m.rod([-0.35, 1.7, -0.2], [-0.3, H, -0.22], 0.33, 0.26, l > 9 ? 0xa8703a : steel2, 14)
    for (let i = 0; i < 4; i++) m.ring(-0.34 + i * 0.01, 1.8 + (i * (H - 1.9)) / 3, -0.2, 0.32 - i * 0.018, 0.035, l > 9 ? gold : steel, 'y', 16)
    // The anvil is a bent nail in a cork.
    m.rod([0.85, 0, 0.45], [0.85, 0.46, 0.45], 0.3, 0.27, pale, 14)
    m.rod([0.85, 0.44, 0.45], [0.85, 0.62, 0.45], 0.14, 0.18, steel2, 10)
    m.rod([0.5, 0.69, 0.4], [1.3, 0.69, 0.52], 0.12, 0.05, steel, 10)
    if (l > 6) (m.rod([0.8, 0.84, 0.2], [0.86, 0.82, 0.62], 0.03, 0.03, bark, 6), m.rod([0.72, 0.84, 0.24], [0.9, 0.84, 0.18], 0.08, 0.08, steel2, 9))
    for (let i = 0; i < 6; i++) m.ball(0.75 + 0.18 * (i % 3), 0.1 + (i > 2 ? 0.14 : 0), -0.7 + 0.16 * (i % 2), 0.13, 0.11, 0.12, 0x2c2422, 0, 7)
    if (l > 7) {
      // Bellows.
      m.ball(-1.2, 0.5, 0.5, 0.2, 0.36, 0.42, red, 0, 12)
      for (const x of [-1.38, -1.02]) m.ball(x, 0.5, 0.5, 0.04, 0.42, 0.48, bark, 0, 12)
      m.rod([-1.1, 0.45, 0.15], [-0.75, 0.35, -0.1], 0.08, 0.05, steel2, 8)
    }
    if (l > 8) for (let i = 0; i < 7; i++) m.rod([1.25, 0.1 + 0.05 * i, -0.4 + 0.12 * i], [1.25, 0.1 + 0.05 * i, -0.2 + 0.12 * i], 0.05, 0.05, gold, 7)
  },
  wall(m, l) {
    // Seven stakes lashed together. Stones and pins come with the years.
    const v = min(l, 12),
      n = 7,
      H = 1.15 + 0.09 * v,
      R = 0.15 + 0.008 * v
    for (let i = 0; i < n; i++) {
      const x = -1.36 + (i * 2.72) / (n - 1),
        h = H * (0.9 + 0.16 * sin(i * 2.7 + 1)),
        lean = 0.09 * sin(i * 4.1),
        c = v > 9 ? [0x9c6a3a, 0xb07a40][i % 2] : [bark, bark2, 0x8a5028][i % 3]
      stick(m, [x, -0.3, lean], [x + 0.05 * sin(i), h, -lean], R, R * 0.82, c, 0.05 * sin(i * 3), 3)
      if (v > 9 && i % 2) (m.rod([x + 0.05 * sin(i), h, -lean], [x + 0.05 * sin(i), h + 0.5, -lean], 0.07, 0.004, steel, 8), m.ring(x + 0.05 * sin(i), h, -lean, R * 0.85, 0.04, gold, 'y', 10))
      else m.rod([x + 0.05 * sin(i), h, -lean], [x + 0.05 * sin(i) + 0.02, h + 0.34, -lean], R * 0.82, 0.006, v > 3 ? spine : end, 8)
    }
    const y1 = H * 0.32,
      y2 = H * 0.72
    for (const y of v > 6 ? [y1, y2, H * 0.52] : [y1, y2]) m.rod([-1.5, y, 0.15], [1.5, y + 0.04, 0.15], 0.06, 0.055, y === y2 ? pale : bark2, 7)
    for (let i = 0; i < n; i += 2) for (const y of [y1, y2]) m.ring(-1.36 + (i * 2.72) / (n - 1), y, 0.04, R + 0.05, 0.028, v > 8 ? gold : cord, 'z', 10)
    if (v > 2) for (let i = 0; i < 3 + min(6, v - 2); i++) {
      // Thorns look outwards.
      const x = -1.3 + (i * 2.6) / (2 + min(6, v - 2)),
        y = H * (0.36 + 0.36 * (i % 2))
      m.rod([x, y, 0.12], [x + 0.06 * sin(i * 3), y + 0.16, 0.12 + 0.34 + 0.015 * v], 0.06, 0.004, spine, 7)
      if (i % 2) m.rod([x, y, -0.1], [x, y + 0.12, -0.36], 0.05, 0.004, spine, 7)
    }
    if (v > 6) for (let i = 0; i < 9; i++) for (const s of [-1, 1]) m.ball(-1.4 + i * 0.35, 0.12 + 0.05 * (i % 2), s * 0.22, 0.21, 0.2, 0.15, i % 2 ? stone : stone2, i, 8)
    if (v > 4) for (let i = 0; i < 5; i++) m.ball(-1.2 + i * 0.6, 0.06, -0.24, 0.24, 0.12, 0.15, i % 2 ? leaf : 0x5c8530, 0, 7)
  },
  trap(m, l) {
    const v = min(l, 12)
    m.ball(0, -0.02, 0, 1.1, 0.08, 1.1, soil, 0, 18)
    for (let i = 0; i < 12; i++) m.rod(at((i * TAU) / 12, 1.08, 0.04), at(((i + 1) * TAU) / 12, 1.08, 0.04), 0.065, 0.065, v > 6 ? steel2 : bark, 6)
    const n = 12 + 2 * v
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        r = 1.0 * sqrt((i + 0.4) / n),
        h = 0.26 + 0.014 * v + 0.05 * (i % 3)
      m.rod(at(a, r, 0), at(a + 0.1, r + 0.06, h), v > 6 ? 0.045 : 0.055, 0.003, v > 9 && i % 3 === 0 ? 0xa8e0d8 : v > 6 && i % 2 ? steel : spine, 6)
      if (v > 3 && i % 4 === 0) {
        m.ball(...at(a, r * 0.9, 0.1), 0.13, 0.11, 0.13, 0x6b4a26, 0, 9)
        for (let k = 0; k < 7; k++) m.rod(at(a, r * 0.9, 0.1), [sin(a) * r * 0.9 + sin(k * 2.4) * 0.22, 0.12 + 0.17 * abs(cos(k * 1.3)), cos(a) * r * 0.9 + cos(k * 2.4) * 0.22], 0.018, 0.002, 0x8c6a34, 4)
      }
    }
  },
  turret(m, l) {
    // The foot: a cut branch, then a cotton reel, then a tin tower.
    const v = min(l, 12),
      h = 1.0 + 0.09 * v
    if (v < 4) {
      m.rod([0, -0.2, 0], [0, h, 0], 0.5, 0.36, bark, 14)
      for (let i = 0; i < 9; i++) m.rod(at(i * 0.7, 0.5, -0.1), at(i * 0.7 + 0.1, 0.37, h - 0.04), 0.07, 0.05, i % 2 ? bark2 : 0x66371f, 5)
    } else {
      const c = v < 7 ? [red, 0xa8371f] : v < 10 ? [steel, steel2] : [0xc98a3c, 0xa66a28]
      m.rod([0, -0.1, 0], [0, 0.16, 0], 0.72, 0.66, v < 7 ? pale : stone, 18)
      m.rod([0, 0.1, 0], [0, h - 0.1, 0], 0.42, 0.42, c[0], 18)
      for (let i = 0; i < 9; i++) m.ring(0, 0.2 + (i * (h - 0.36)) / 8, 0, 0.44, 0.045, c[i % 2], 'y', 18)
      m.rod([0, h - 0.12, 0], [0, h + 0.02, 0], 0.62, 0.66, v < 7 ? pale : v < 10 ? steel2 : gold, 18)
    }
    for (let i = 0; i < 3 + floor(v / 4); i++) stick(m, at(i * 2.1 + 0.5, 0.78), at(i * 2.1 + 0.5, 0.4, h * 0.6), 0.075, 0.055, bark, 0.02, 2)
    if (v > 4) for (let i = 0; i < 8; i++) m.rod(at(i * 0.785, 0.66, 0.22), at(i * 0.785, 0.96, 0.44), 0.05, 0.003, spine, 6)
  },
  turretHead(m, l) {
    const v = min(l, 12),
      n = v < 5 ? 1 : v < 9 ? 2 : 3,
      body = v < 4 ? 0xb9682c : v < 7 ? 0x8f4a2a : v < 10 ? steel2 : 0xb47a34
    m.ball(0, 0.32, -0.05, 0.46, 0.38, 0.5, body, 0, 16)
    m.ring(0, 0.3, -0.05, 0.47, 0.05, v > 8 ? gold : cord, 'y', 18)
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 0.27,
        y = 0.36 + (n === 3 && i === 1 ? 0.13 : 0)
      m.rod([x, y, 0.2], [x, y + 0.08, 1.0 + 0.03 * v], 0.13, 0.095, v < 7 ? 0x5a6a4a : steel, 12)
      m.ring(x, y + 0.08, 1.0 + 0.03 * v, 0.1, 0.035, v > 8 ? gold : dark, 'z', 12)
      m.ring(x, y + 0.03, 0.55, 0.125, 0.025, cord, 'z', 10)
    }
    // A cap of leaf or acorn, and the hopper full of seeds.
    if (v < 7) for (let i = 0; i < 7; i++) blade(m, [0, 0.86, -0.1], at(i * 0.9, 0.68, 0.52, 0, -0.1), 0.24, i % 2 ? leaf : leaf2, 0xb7c95a)
    else (m.ball(0, 0.62, -0.1, 0.5, 0.26, 0.52, v < 10 ? 0x4d7a80 : red, 0, 16), m.rod([0, 0.85, -0.1], [0.04, 1.35, -0.12], 0.02, 0.015, steel, 5), blade(m, [0.04, 1.32, -0.12], [0.04, 1.14, -0.62], 0.13, red, gold))
    for (const s of [-1, 1]) (m.rod([s * 0.42, 0.22, -0.3], [s * 0.42, 0.5, -0.3], 0.1, 0.13, bark2, 9), m.ball(s * 0.42, 0.52, -0.3, 0.12, 0.08, 0.12, 0xc67327, 0, 8))
  },
  lamp(m, l) {
    const v = min(l, 12),
      h = 1.75 + 0.05 * v
    m.ball(0, 0.05, 0, 0.42, 0.18, 0.42, v > 6 ? stone : 0x5c8530, 0, 12)
    const p = (t) => [0.55 * sin(t * PI) * 0.35, t * h, 0]
    for (let i = 0; i < 6; i++) m.rod(p(i / 6), p((i + 1) / 6), 0.1 - 0.008 * i, 0.09 - 0.008 * i, v > 9 ? steel2 : bark, 8)
    // The hook at the top and the jar that hangs from it.
    for (let i = 0; i < 6; i++) {
      const q = (i) => [0.28 * (1 - cos((i / 6) * PI)), h + 0.26 * sin((i / 6) * PI), 0]
      m.rod(q(i), q(i + 1), 0.045, 0.04, v > 9 ? steel2 : bark, 6)
    }
    const n = 1 + (v > 5) + (v > 9)
    for (let j = 0; j < n; j++) {
      const x = j === 0 ? 0.56 : j === 1 ? -0.42 : 0,
        y = j === 0 ? h - 0.48 : h - 0.62 - 0.1 * j,
        z = j === 2 ? 0.46 : 0
      if (j) m.rod([0, h - 0.12, 0], [x, y + 0.4, z], 0.035, 0.03, bark, 6)
      m.rod([x, y + 0.3, z], [x, y + 0.44, z], 0.02, 0.02, cord, 4)
      m.ball(x, y, z, 0.2 + 0.005 * v, 0.24 + 0.005 * v, 0.2 + 0.005 * v, lit, 0, 14)
      for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) {
        const f = (k) => [x + sin(i * 1.257) * (0.25 + 0.009 * v) * sin(0.35 + k * 0.82), y + (0.29 + 0.009 * v) * cos(0.35 + k * 0.82), z + cos(i * 1.257) * (0.25 + 0.009 * v) * sin(0.35 + k * 0.82)]
        m.rod(f(k), f(k + 1), 0.017, 0.017, v > 6 ? gold : cord, 4)
      }
      m.ring(x, y + 0.24, z, 0.14, 0.035, v > 6 ? gold : bark2, 'y', 12)
      m.rod([x, y - 0.33, z], [x, y - 0.25, z], 0.09, 0.13, v > 6 ? gold : bark2, 10)
    }
    if (v > 3) for (let i = 0; i < 5; i++) blade(m, [0.05, h * 0.35 + i * 0.16, 0], [0.05 + sin(i * 2.4) * 0.34, h * 0.42 + i * 0.16, cos(i * 2.4) * 0.34], 0.09, i % 2 ? leaf : leaf2, 0xb8d25a)
  },
  barrack(m, l) {
    // A round hall under a cloth roof, shields on the wall, a yard to train in.
    const v = min(l, 12),
      h = 1.0 + 0.06 * v
    for (let i = 0; i < 18; i++) {
      const a = (i * TAU) / 18
      if (abs(Math.atan2(sin(a), cos(a))) < 0.3) continue
      stick(m, at(a, 1.18), at(a, 1.14, h), 0.2, 0.17, v > 8 ? (i % 2 ? stone : stone2) : i % 2 ? bark : bark2, 0.02, 2)
    }
    for (const y of [0.25, 0.75]) m.ring(0, h * y, 0, 1.32, 0.05, v > 6 ? steel2 : cord, 'y', 28)
    const top = h + 1.05 + 0.05 * v
    for (let i = 0; i < 16; i++) {
      const a = (i * TAU) / 16,
        b = ((i + 1) * TAU) / 16,
        c = i % 2 ? red : cream
      m.tri(at(a, 1.62, h - 0.08), at(b, 1.62, h - 0.08), at((a + b) / 2, 0.7, h + 0.62), c, c)
      m.tri(at(a, 1.62, h - 0.08), at((a + b) / 2, 0.7, h + 0.62), at(a - 0.196, 0.7, h + 0.62), c, c)
      m.tri(at(a - 0.196, 0.7, h + 0.62), at((a + b) / 2, 0.7, h + 0.62), [0, top, 0], c, c)
      m.ball(...at(a, 1.62, h - 0.1), 0.06, 0.09, 0.06, gold, 0, 6)
    }
    m.rod([0, top - 0.15, 0], [0, top + 0.6, 0], 0.045, 0.03, bark, 6)
    blade(m, [0, top + 0.56, 0], [0.55, top + 0.42, 0.1], 0.16, red, gold)
    m.ball(0, 0.42, 1.12, 0.34, 0.5, 0.12, dark, 0, 12)
    for (const s of [-1, 1]) stick(m, [s * 0.4, 0, 1.22], [s * 0.32, 0.98, 1.2], 0.07, 0.06, pale, 0.02, 2)
    for (let i = 0; i < min(6, 1 + floor(v / 2)); i++) {
      const a = (i % 2 ? -1 : 1) * (0.72 + 0.62 * floor(i / 2)),
        [x, , z] = at(a, 1.36)
      m.rod([x, h * 0.52, z], [x + sin(a) * 0.06, h * 0.52, z + cos(a) * 0.06], 0.25, 0.24, [0x3f7f8c, 0xe0b04e, red][i % 3], 16)
      m.ball(x + sin(a) * 0.08, h * 0.52, z + cos(a) * 0.08, 0.07, 0.07, 0.07, cream, 0, 8)
    }
    // Spears wait by the door.
    for (let i = 0; i < 2 + floor(v / 3); i++) (m.rod([0.62 + i * 0.12, 0, 1.36 - i * 0.07], [0.6 + i * 0.12, 0.86, 1.3 - i * 0.07], 0.022, 0.02, pale, 5), m.rod([0.6 + i * 0.12, 0.85, 1.3 - i * 0.07], [0.595 + i * 0.12, 1.06, 1.29 - i * 0.07], 0.04, 0.003, v > 5 ? steel : spine, 6))
    if (v > 3) (stick(m, [-0.85, 0, 1.42], [-0.85, 0.75, 1.42], 0.05, 0.045, bark, 0.01, 2), m.ball(-0.85, 0.82, 1.42, 0.2, 0.28, 0.16, 0xc7a052, 0, 11), m.ring(-0.85, 0.86, 1.58, 0.11, 0.025, red, 'z', 10))
  },
  sling(m, l) {
    // A forked twig that throws fruit stones.
    const v = min(l, 12)
    for (const s of [-1, 1]) {
      m.rod([s * 0.5, 0.18, -1.0], [s * 0.5, 0.2, 0.95], 0.14, 0.12, bark, 9)
      stick(m, [s * 0.5, 0.2, -0.65], [s * 0.44, 1.35, 0.1], 0.1, 0.08, bark2, 0.02, 2)
      stick(m, [s * 0.5, 0.2, 0.75], [s * 0.44, 1.35, 0.1], 0.1, 0.08, bark2, 0.02, 2)
      m.ring(s * 0.44, 1.35, 0.1, 0.13, 0.05, v > 7 ? gold : cord, 'x', 12)
      for (const z of [-0.75, 0.7]) (m.rod([s * 0.62, 0.28, z], [s * 0.76, 0.28, z], 0.3, 0.3, v > 5 ? steel2 : pale, 16), m.ring(s * 0.76, 0.28, z, 0.2, 0.04, dark, 'x', 14))
    }
    for (const z of [-0.8, 0.2, 0.8]) m.rod([-0.6, 0.24, z], [0.6, 0.24, z], 0.09, 0.09, bark, 8)
    m.rod([-0.55, 1.35, 0.1], [0.55, 1.35, 0.1], 0.07, 0.07, v > 5 ? steel : bark, 9)
    for (let i = 0; i < 3 + floor(v / 3); i++) m.ball(1.05 + 0.18 * (i % 2), 0.17 + (i > 2 ? 0.22 : 0), -0.35 + 0.27 * (i % 3), 0.19, 0.16, 0.15, i % 2 ? 0x9a5a34 : 0xb8703f, i, 10)
    if (v > 4) for (let i = 0; i < 5; i++) m.rod([-0.5 + i * 0.25, 0.25, 0.98], [-0.52 + i * 0.26, 0.5, 1.36], 0.06, 0.004, spine, 6)
  },
  slingArm(m, l) {
    // Turns around its axle, spoon at the back.
    const v = min(l, 12)
    stick(m, [0, 0.06, 0.55], [0, 0, -1.45], 0.12, 0.075, v > 8 ? steel2 : pale, 0, 4)
    m.ball(0, 0.02, 0.62, 0.32, 0.36, 0.3, v > 5 ? stone : 0x7b5a38, 0, 12)
    cord3(m, 0, -0.1, 0.62, 0.32, 'y', 3)
    m.rod([0, -0.02, -1.5], [0, 0.1, -1.5], 0.16, 0.26, v > 8 ? gold : bark2, 14)
    m.ball(0, 0.17, -1.5, 0.21, 0.18, 0.18, 0xb8703f, 0, 12)
    for (let i = 0; i < 3 + floor(v / 3); i++) m.ring(0, 0.03, 0.2 - i * 0.22, 0.12, 0.03, v > 7 ? gold : cord, 'z', 10)
  },
  lens(m, l) {
    const v = min(l, 14)
    for (let i = 0; i < 3; i++) stick(m, at(i * 2.094 + 0.5, 0.95), at(i * 2.094 + 0.5, 0.16, 1.35), 0.1, 0.075, steel2, 0.02, 3)
    m.ring(0, 0.5, 0, 0.66, 0.04, gold, 'y', 22)
    m.rod([0, 1.25, 0], [0, 1.5, 0], 0.22, 0.17, gold, 14)
    for (let i = 0; i < 6; i++) m.ball(...at(i * 1.05, 0.95, 0.1), 0.17, 0.14, 0.17, i % 2 ? stone : stone2, i, 8)
    if (v > 9) for (let i = 0; i < 3; i++) (m.ball(...at(i * 2.094 + 1.55, 0.72, 0.3), 0.11, 0.24, 0.11, 0xa8e0d8, 0, 8))
  },
  lensHead(m, l) {
    const v = min(l, 14),
      r = 0.72 + 0.02 * v
    for (const s of [-1, 1]) m.rod([0, 0, 0], [s * r * 0.7, 0.42, 0], 0.07, 0.05, steel2, 8)
    m.ring(0, 0.85, 0, r, 0.09, gold, 'z', 30)
    m.ball(0, 0.85, 0, r * 0.97, r * 0.97, 0.09, 0xbfe6e0, 0, 22)
    for (let i = 0; i < 8; i++) m.rod([sin(i * 0.785) * r, 0.85 + cos(i * 0.785) * r, 0], [sin(i * 0.785) * (r + 0.24), 0.85 + cos(i * 0.785) * (r + 0.24), 0], 0.06, 0.01, i % 2 ? gold : steel, 7)
  },
  bulb(m) {
    stick(m, [0, 0, 0], [0.1, 1.15, 0], 0.05, 0.03, bark, 0.08)
    m.rod([0.1, 1.13, 0], [0.32, 1.1, 0], 0.028, 0.02, bark, 5)
    m.ball(0.32, 0.86, 0, 0.17, 0.2, 0.17, lit, 0, 12)
    for (const y of [0.78, 0.86, 0.94]) m.ring(0.32, y, 0, 0.168, 0.014, red, 'y', 14)
    for (const y of [0.67, 1.05]) m.ring(0.32, y, 0, 0.08, 0.025, dark, 'y', 10)
  },
  flag(m) {
    stick(m, [0, 0, 0], [0, 2.1, 0], 0.055, 0.035, bark2, 0.03)
    m.ball(0, 2.14, 0, 0.07, 0.07, 0.07, gold, 0, 9)
    for (let i = 0; i < 4; i++) pebble(m, i * 1.6, 0.13, 0.05, 0.09)
  },
  seat(m) {
    for (const s of [-1, 1]) (m.rod([s * 0.55, 0, 0], [s * 0.55, 0.36, 0], 0.2, 0.18, pale, 14), m.ring(s * 0.55, 0.3, 0, 0.19, 0.02, bark, 'y', 14))
    for (const z of [-0.14, 0.12]) m.rod([-0.82, 0.44, z], [0.8, 0.45, z], 0.11, 0.1, z > 0 ? 0xe4c48c : 0xd8b478, 9)
    m.ball(0.86, 0.45, 0.12, 0.15, 0.13, 0.13, red, 0, 10)
  },
  pot(m) {
    m.rod([0, 0, 0], [0, 0.42, 0], 0.26, 0.36, 0x4d8790, 16)
    m.ring(0, 0.42, 0, 0.36, 0.05, 0x6fb0b8, 'y', 18)
    m.ball(0, 0.4, 0, 0.32, 0.06, 0.32, soil, 0, 12)
    for (let i = 0; i < 5; i++) {
      const p = at(i * 1.3, 0.16, 0.4),
        q = at(i * 1.3, 0.3, 0.8 + 0.16 * (i % 3))
      stick(m, p, q, 0.022, 0.016, leaf, 0.03, 2)
      blade(m, p, at(i * 1.3 + 0.6, 0.42, 0.66), 0.07, leaf2, 0xb8d25a)
      for (let k = 0; k < 7; k++) blade(m, q, [q[0] + sin(k * 0.9) * 0.18, q[1] + 0.05, q[2] + cos(k * 0.9) * 0.18], 0.06, [0xe87fa0, 0xf4d06a, 0xb79be0][i % 3], 0xfff0e0)
      m.ball(q[0], q[1] + 0.03, q[2], 0.05, 0.04, 0.05, lit, 0, 8)
    }
  },
  scaffold(m) {
    // Four poles and a rope: scaled to the size of the work.
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) (stick(m, [x, 0, z], [x * 0.93, 1.25, z * 0.93], 0.045, 0.035, pale, 0.02, 2), m.ring(x * 0.96, 0.7, z * 0.96, 0.06, 0.02, cord, 'y', 8))
    for (const y of [0.42, 0.98]) for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) m.rod([a[0] * 0.98, y, a[1] * 0.98], [b[0] * 0.98, y + 0.05, b[1] * 0.98], 0.028, 0.028, bark2, 6)
    m.rod([-1, 0.05, 1], [0.93, 1.2, 0.93], 0.03, 0.03, bark2, 6)
  },
  peg(m) {
    // The edge of the camp: a twig, a knot of red wool.
    stick(m, [0, -0.2, 0], [0.05, 0.62, 0], 0.045, 0.03, bark2, 0.03, 3)
    m.ring(0.03, 0.42, 0, 0.055, 0.026, red, 'y', 9)
    for (const s of [-1, 1]) blade(m, [0.03, 0.42, 0.03], [0.03 + s * 0.12, 0.2, 0.09], 0.035, red, 0xe8683a)
  },
}
export const heights = { bench: 1.9, store: 2.9, hearth: 1.5, nest: 1.9, plot: 1.3, mush: 1.5, aphid: 2.1, hive: 2.1, forge: 3.2, wall: 1.9, trap: 0.7, turret: 2.6, lamp: 2.6, barrack: 3, sling: 2.4, lens: 3.2, bulb: 1.4, flag: 2.4, seat: 0.8, pot: 1.3 }
export const drawn = (l) => min(l, 12)
export const headAt = { turret: (l) => 1.0 + 0.09 * min(l, 12), sling: () => 1.35, lens: () => 1.5 }
const cache = new Map()
// Seen from a distance, the same piece costs a third of the triangles.
export function shape(name, l = 1, far = false) {
  const key = name + ':' + drawn(l) + (far ? ':far' : '')
  if (!cache.has(key)) {
    const m = new Model()
    coarse(far ? (name === 'wall' || name === 'store' ? 0.34 : 0.45) : name === 'wall' ? 0.75 : 1, () => draw[name](m, drawn(l)))
    const g = m.mesh().geometry
    cache.set(key, g)
  }
  return cache.get(key)
}

/* ---------- Goods lying in the wild ---------- */
const found = {
  petal(m) {
    for (let i = 0; i < 5; i++) for (let k = 0; k < 2; k++) blade(m, [0.05 * i - 0.1, 0.05 + 0.05 * i, 0], [sin(i * 1.4 + k * 0.4) * (0.5 - 0.03 * i), 0.16 + 0.07 * i + k * 0.03, cos(i * 1.4 + k * 0.4) * (0.5 - 0.03 * i)], 0.2, i % 2 ? 0xe87fa0 : 0xf6b6c4, 0xfff0ea)
  },
  pit(m) {
    for (const [x, z, y, a] of [[0, 0, 0.2, 0.2], [0.38, 0.18, 0.18, 1], [-0.2, 0.36, 0.17, -0.6]]) {
      m.ball(x, y, z, 0.26, 0.19, 0.18, 0x9a5a34, a * 0.4, 14)
      for (let i = 0; i < 6; i++) m.ring(x, y, z, 0.185 - 0.01 * abs(i - 2.5), 0.012, i % 2 ? 0x6e3a20 : 0xb87848, i % 2 ? 'x' : 'z', 12)
    }
  },
  reed(m) {
    for (let i = 0; i < 7; i++) m.rod([-0.62 + 0.05 * (i % 3), 0.1 + 0.12 * floor(i / 3), -0.17 + 0.14 * (i % 3)], [0.6 - 0.05 * (i % 2), 0.12 + 0.12 * floor(i / 3), -0.15 + 0.14 * (i % 3)], 0.075, 0.062, i % 2 ? 0xa9b85a : 0xc9c474, 9)
    for (const x of [-0.3, 0.3]) m.ring(x, 0.2, 0, 0.25, 0.03, cord, 'x', 14)
  },
  metal(m) {
    m.ring(-0.1, 0.09, 0, 0.3, 0.06, steel, 'y', 20)
    m.rod([-0.35, 0.07, 0.3], [0.5, 0.12, 0.12], 0.045, 0.012, steel2, 8)
    m.rod([-0.36, 0.06, 0.3], [-0.41, 0.06, 0.31], 0.11, 0.11, steel, 12)
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047
      m.rod([0.22 + sin(a) * 0.13, 0.2, -0.22 + cos(a) * 0.13], [0.22 + sin(a + 1.047) * 0.13, 0.2, -0.22 + cos(a + 1.047) * 0.13], 0.06, 0.06, 0xb98a52, 7)
    }
  },
  stone(m) {
    for (const [x, y, z, r] of [[0, 0.2, 0, 0.3], [0.38, 0.14, 0.12, 0.21], [-0.26, 0.13, 0.28, 0.2], [0.1, 0.43, 0.06, 0.19]]) m.ball(x, y, z, r * 1.15, r * 0.78, r, y > 0.3 ? 0xb9b3a4 : stone, x * 2, 11)
  },
  glow(m) {
    for (let i = 0; i < 5; i++) toadstool(m, 0.28 * sin(i * 2.4) * (i ? 1 : 0), 0, 0.28 * cos(i * 2.4) * (i ? 1 : 0), 0.52 - 0.06 * i, 0.2 - 0.02 * i, 0x5fe0d0, false)
  },
  glass(m) {
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4,
        r = i ? 0.24 : 0,
        h = 0.62 - 0.07 * i
      m.rod([sin(a) * r, 0, cos(a) * r], [sin(a) * r * 1.5, h, cos(a) * r * 1.5], 0.11, 0.02, i % 2 ? 0x9ad8c8 : 0x6fb8a8, 5)
    }
  },
  sugar(m) {
    // Rock sugar: rounded crystals, piled.
    for (const [x, y, z, r] of [[0, 0.19, 0, 0.24], [0.36, 0.14, 0.1, 0.17], [-0.3, 0.13, 0.2, 0.17], [0.06, 0.45, 0.02, 0.17], [-0.12, 0.12, -0.3, 0.14]])
      for (let k = 0; k < 4; k++) m.ball(x + 0.4 * r * sin(k * 1.57 + x), y, z + 0.4 * r * cos(k * 1.57 + x), r * 0.72, r * 0.86, r * 0.72, k % 2 ? 0xfaf2ea : 0xe8dcd4, 0, 5)
  },
}
export function treasure(type) {
  const m = new Model()
  found[type](m)
  return m.mesh()
}

/* ---------- The house grows with its heart ----------
   Drawn around the axis of the stump. Every second level adds a storey made of
   something found, the others hang a cabin on the trunk. */
// The storeys stand high above the eyes: they need fewer sides than what is at hand.
export const crown = (h) => coarse(0.62, () => storeys(h))
function storeys(h) {
  const m = new Model()
  const floors = 1 + min(7, floor(h / 2))
  let y = 6.09,
    x = 0,
    r = 1.98
  const H = 1.33
  for (let i = 0; i < floors; i++) {
    const lean = i ? 0.11 * sin(i * 2.3) : 0
    x += lean
    const kind = i === 0 ? 'wood' : ['reel', 'thimble', 'cork', 'jar', 'shell', 'reel', 'thimble'][(i - 1) % 7]
    if (kind === 'wood') m.rod([x, y, 0], [x, y + H, 0], r, r * 1.04, 0xbc6c31, 20)
    if (kind === 'reel') {
      const c = i > 4 ? [0x4d8790, 0x3c6f78] : [0xc4452a, 0xa8371f]
      m.rod([x, y, 0], [x, y + 0.14, 0], r * 1.12, r * 1.12, pale, 22)
      m.rod([x, y + 0.1, 0], [x, y + H - 0.1, 0], r * 0.88, r * 0.88, c[0], 22)
      for (let k = 0; k < 13; k++) m.ring(x, y + 0.2 + k * 0.078, 0, r * 0.9, 0.05, c[k % 2], 'y', 24)
      m.rod([x, y + H - 0.14, 0], [x, y + H, 0], r * 1.12, r * 1.12, pale, 22)
    }
    if (kind === 'thimble') {
      m.rod([x, y, 0], [x, y + H, 0], r, r * 0.86, steel2, 24)
      m.ring(x, y + 0.06, 0, r * 1.01, 0.09, steel, 'y', 26)
      for (let j = 0; j < 4; j++) for (let k = 0; k < 16; k++) m.ball(...at(((k + j * 0.5) * TAU) / 16, r * (0.985 - 0.04 * j), y + 0.34 + j * 0.24, x), 0.075, 0.075, 0.075, 0x56666a, 0, 5)
    }
    if (kind === 'cork') {
      m.rod([x, y, 0], [x, y + H, 0], r, r * 0.97, 0xc99a62, 22)
      for (let k = 0; k < 22; k++) m.ball(...at(k * 2.4, r * 0.98, y + 0.15 + ((k * 0.618) % 1) * 1.05, x), 0.09, 0.05 + 0.04 * (k % 3), 0.06, 0x8f6236, 0, 6)
    }
    if (kind === 'jar') {
      m.rod([x, y, 0], [x, y + H, 0], r * 0.94, r * 0.94, lit, 22)
      for (let k = 0; k < 10; k++) m.rod(at(k * 0.628, r * 0.97, y, x), at(k * 0.628, r * 0.97, y + H, x), 0.07, 0.07, dark, 6)
      for (const q of [0.05, 0.5, 0.95]) m.ring(x, y + H * q, 0, r * 0.98, 0.06, gold, 'y', 24)
    }
    if (kind === 'shell') {
      m.ball(x, y + H * 0.5, 0, r * 1.12, H * 0.62, r * 1.12, 0xa86f3c, 0, 20)
      for (let k = 0; k < 12; k++) for (let q = 0; q < 5; q++) {
        const f = (q) => at(k * 0.5236 + 0.1 * sin(q * 2 + k), r * 1.13 * sin(0.5 + q * 0.43), y + H * 0.5 - H * 0.6 * cos(0.5 + q * 0.43), x)
        m.rod(f(q), f(q + 1), 0.05, 0.05, 0x7b4a26, 5)
      }
    }
    if (kind !== 'jar') {
      pane(m, x, y + H * 0.55, r * (kind === 'shell' ? 1.1 : kind === 'reel' ? 0.94 : 0.97), 0.36 * (r / 1.98) ** 0.4)
      for (const a of [2.1, -2.1]) pane(m, x + sin(a) * r * 0.97, y + H * 0.55, cos(a) * r * 0.97, 0.26 * (r / 1.98) ** 0.4, a)
    }
    y += H
    // A walkway between two storeys.
    if (i < floors - 1) {
      m.ring(x, y + 0.02, 0, r * 1.14, 0.1, dark, 'y', 26)
      const n = Math.round(r * 9)
      for (let k = 0; k < n; k++) {
        const a = (k * TAU) / n
        m.rod(at(a, r * 0.8, y + 0.05, x), at(a, r * 1.32, y + 0.05, x), 0.085, 0.085, k % 2 ? 0xc27839 : pale, 6)
        if (k % 2) m.rod(at(a, r * 1.27, y + 0.05, x), at(a, r * 1.27, y + 0.42, x), 0.032, 0.028, bark, 5)
      }
      m.ring(x, y + 0.42, 0, r * 1.27, 0.03, cord, 'y', 26)
      r *= 0.87
      y += 0.1
    }
  }
  // The bottle cap roof, its fringe, the chimney.
  const k = r / 1.98
  m.rod([x, y - 0.06, 0], [x, y + 1.45 * (0.6 + 0.4 * k), 0], r * 1.38, r * 0.26, 0x39684a, 18)
  m.ring(x, y - 0.03, 0, r * 1.36, 0.105, 0x9ca640, 'y', 20)
  for (let i = 0; i < 16; i++) m.ball(...at((i * TAU) / 16, r * 1.38, y - 0.08, x), 0.12, 0.16, 0.12, i % 2 ? 0x4a7d58 : 0x9ca640, 0, 7)
  const tip = y + 1.45 * (0.6 + 0.4 * k)
  m.ball(x, tip, 0, 0.56 * k + 0.05, 0.36 * k + 0.05, 0.56 * k + 0.05, 0xbe7934, 0, 12)
  m.rod([x + r * 0.55, y + 0.2, r * 0.3], [x + r * 0.55, tip + 0.35, r * 0.3], 0.3 * k + 0.05, 0.27 * k + 0.05, 0x8e4822, 10)
  m.rod([x + r * 0.55, tip + 0.3, r * 0.3], [x + r * 0.55, tip + 0.46, r * 0.3], 0.4 * k + 0.05, 0.42 * k + 0.05, 0xc27839, 10)
  // A mast for the ribbon.
  stick(m, [x, tip, 0], [x + 0.05, tip + 1.3, 0], 0.05, 0.03, bark2, 0.03, 3)
  m.ball(x + 0.05, tip + 1.34, 0, 0.09, 0.09, 0.09, gold, 0, 9)
  /* Cabins hung on the trunk. The stairs and the door keep their side free. */
  const cabins = min(6, floor((h - 1) / 2))
  for (let i = 0; i < cabins; i++) {
    const a = [-1.15, -2.2, 3.55, -1.7, -0.75, -2.85][i],
      Y = [2.5, 3.1, 2.3, 4.9, 4.75, 5.0][i],
      [cx, , cz] = at(a, 3.25)
    for (const s of [-0.22, 0.22]) stick(m, at(a + s * 0.6, 2.5, Y - 1.0), at(a + s, 3.55, Y - 0.42), 0.12, 0.09, bark, 0, 2)
    m.rod([cx, Y - 0.5, cz], [cx, Y - 0.4, cz], 0.92, 0.95, pale, 16)
    if (i % 3 === 0) {
      m.ball(cx, Y + 0.12, cz, 0.72, 0.66, 0.72, 0xa86f3c, 0, 16)
      m.ball(cx, Y + 0.56, cz, 0.84, 0.42, 0.84, 0x6b3c1d, 0, 14)
      stick(m, [cx, Y + 0.9, cz], [cx + 0.1, Y + 1.2, cz], 0.08, 0.05, dark, 0.03, 2)
    } else if (i % 3 === 1) {
      m.rod([cx, Y - 0.42, cz], [cx, Y + 0.45, cz], 0.5, 0.42, cream, 14)
      m.ball(cx, Y + 0.45, cz, 0.98, 0.55, 0.98, red, 0, 18)
      for (let q = 0; q < 9; q++) m.ball(cx + sin(q * 2.4) * 0.6, Y + 0.86 - 0.02 * q, cz + cos(q * 2.4) * 0.6, 0.12, 0.08, 0.12, 0xf6ead0, 0, 7)
    } else {
      m.rod([cx, Y - 0.42, cz], [cx, Y + 0.5, cz], 0.62, 0.6, 0x4d8790, 18)
      for (let q = 0; q < 5; q++) m.ring(cx, Y - 0.25 + q * 0.17, cz, 0.63, 0.035, q % 2 ? 0x3c6f78 : 0x6fb0b8, 'y', 18)
      m.rod([cx, Y + 0.46, cz], [cx, Y + 1.05, cz], 0.85, 0.1, 0xd9a441, 14)
    }
    pane(m, cx + sin(a) * 0.62, Y + 0.08, cz + cos(a) * 0.62, 0.24, a)
  }
  // The dead stump is alive after all: new shoots, more of them each time.
  for (let i = 0; i < min(9, h - 1); i++) {
    const a = 2.0 + i * 2.4,
      p = at(a, 2.35, 5.9),
      L = 1.0 + 0.16 * min(h, 14) + 0.3 * sin(i * 3),
      q = at(a, 2.7 + 0.35 * L, 5.9 + L)
    stick(m, p, q, 0.12, 0.035, bark2, 0.12, 5)
    for (let k = 1; k < 8; k++) {
      const t = 0.2 + k * 0.115,
        c = p.map((v, j) => v + (q[j] - v) * t),
        b = a + k * 2.4
      blade(m, c, [c[0] + sin(b) * 0.52, c[1] + 0.2, c[2] + cos(b) * 0.52], 0.17, k % 2 ? leaf : leaf2, 0xc8dc6c)
    }
  }
  // Past the twelfth ring, each one is marked in gold.
  for (let i = 0; i < min(12, h - 12); i++) m.ring(0, 0.95 + i * 0.2, 0, 3.12 - i * 0.045, 0.045, gold, 'y', 40)
  const mesh = m.mesh()
  mesh.userData.mast = [x + 0.05, tip + 1.28, 0]
  mesh.userData.chimney = [x + r * 0.55, tip + 0.5, r * 0.3]
  return mesh
}
export function ribbon(w = 0.9, h = 0.34, color = 0xd2502f) {
  const g = new T.PlaneGeometry(w, h, 10, 2).translate(w / 2, 0, 0)
  const m = new T.Mesh(g, new T.MeshLambertMaterial({ color, side: T.DoubleSide }))
  const rest = g.attributes.position.array.slice()
  m.userData.wave = (t, k = 1) => {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = rest[i * 3],
        u = x / w
      p.setXYZ(i, x * (1 - 0.06 * u), rest[i * 3 + 1] * (1 - 0.25 * u) - 0.1 * u * u, (0.13 * sin(t * 7 - x * 6) + 0.05 * sin(t * 11 - x * 9)) * u * k)
    }
    p.needsUpdate = true
    g.computeVertexNormals()
  }
  m.castShadow = true
  return m
}
