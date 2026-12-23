// The painted map of the estate, drawn once from the real ground.
import { height, wilds } from './world.js'
import { lands, landWeights, waterLevel, worldRadius, pondShape, riverGap, roads, propDiscs, hash } from './lands.js'
const { hypot, min, max, floor } = Math
export const span = worldRadius + 26
let sheet
const w = new Float64Array(8)
/* Works in slices, so the loading screen stays alive. */
export async function drawChart(pause, size = 460) {
  if (sheet) return sheet
  const c = document.createElement('canvas')
  c.width = c.height = size
  const x2 = c.getContext('2d'),
    img = x2.createImageData(size, size),
    h = new Float32Array(size * size),
    unit = (span * 2) / size
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const x = -span + (i + 0.5) * unit,
        z = -span + (j + 0.5) * unit
      h[j * size + i] = hypot(x, z) < span ? height(x, z) : 40
    }
    if (j % 46 === 45) await pause(j / size)
  }
  const tints = lands.map((l) => [((l.color >> 16) & 255) * 0.62 + 62, ((l.color >> 8) & 255) * 0.62 + 62, (l.color & 255) * 0.62 + 42])
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const k = j * size + i,
        x = -span + (i + 0.5) * unit,
        z = -span + (j + 0.5) * unit,
        d = hypot(x, z)
      const at = h[k],
        dx = h[j * size + min(size - 1, i + 1)] - h[j * size + max(0, i - 1)],
        dz = h[min(size - 1, j + 1) * size + i] - h[max(0, j - 1) * size + i]
      landWeights(x, z, w)
      const inner = max(0, min(1, (118 - d) / 26))
      let r = 0,
        g = 0,
        b = 0,
        sum = 0
      for (let n = 0; n < 8; n++) {
        const v = w[n] * w[n]
        sum += v
        r += tints[n][0] * v
        g += tints[n][1] * v
        b += tints[n][2] * v
      }
      const rest = max(0, 0.16 - sum),
        all = sum + rest
      r = (r + rest * 158) / all
      g = (g + rest * 164) / all
      b = (b + rest * 112) / all
      r += (142 - r) * inner
      g += (168 - g) * inner
      b += (92 - b) * inner
      const paper = (hash(i, j, 3) - 0.5) * 9 + (hash(floor(i / 4), floor(j / 4), 4) - 0.5) * 7
      let light = 1 + max(-0.3, min(0.3, (dx + dz) * -0.055))
      // Ink lines every few units of height.
      const s = 3.2,
        line = floor(at / s) !== floor((at + max(Math.abs(dx), Math.abs(dz)) * 0.5) / s)
      if (line) light *= 0.88
      const wet = (at < waterLevel && (pondShape(x, z) < 1.2 || riverGap(x, z) < 16)) || hypot((x - 26) * 0.85, z - 17) < 8.4
      if (wet) {
        const deep = d < 60 ? 0.4 : min(1, (waterLevel - at) / 3)
        r = 112 - 52 * deep
        g = 168 - 44 * deep
        b = 172 - 26 * deep
        light = 1
      }
      const edge = max(0, min(1, (d - worldRadius + 8) / 10))
      const o = k * 4
      img.data[o] = (r * light + paper) * (1 - edge) + 74 * edge
      img.data[o + 1] = (g * light + paper) * (1 - edge) + 58 * edge
      img.data[o + 2] = (b * light + paper) * (1 - edge) + 40 * edge
      img.data[o + 3] = 255 * max(0, min(1, (worldRadius + 15 - d) / 3))
    }
  x2.putImageData(img, 0, 0)
  await pause(1)
  const p = (x, z) => [(x + span) / unit, (z + span) / unit]
  x2.lineJoin = x2.lineCap = 'round'
  for (const pass of [0, 1])
    for (const road of roads) {
      x2.beginPath()
      road.forEach((q, i) => {
        const [a, b] = p(q[0], q[1])
        i ? x2.lineTo(a, b) : x2.moveTo(a, b)
      })
      x2.strokeStyle = pass ? '#f3e0aa' : '#7d5f3a'
      x2.lineWidth = pass ? 1.7 : 3
      x2.stroke()
    }
  // Trees are small brush strokes; the great objects are drawn from their real outline.
  for (const t of wilds) {
    const [a, b] = p(t.x, t.z),
      r = max(1.6, (t.r || 1) * 1.05)
    x2.fillStyle = '#29432a55'
    x2.beginPath()
    x2.arc(a + 0.8, b + 1, r, 0, 7)
    x2.fill()
    x2.fillStyle = hash(t.x, t.z, 6) > 0.5 ? '#4a6a3b' : '#5b7a41'
    x2.beginPath()
    x2.arc(a, b, r, 0, 7)
    x2.fill()
  }
  x2.fillStyle = '#6a4a30'
  for (const o of propDiscs()) {
    const [a, b] = p(o.x, o.z)
    x2.beginPath()
    x2.arc(a, b, max(1.3, o.r / unit), 0, 7)
    x2.fill()
  }
  sheet = c.toDataURL('image/webp', 0.86)
  return sheet
}
export const chart = () => sheet
