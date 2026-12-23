import test from 'node:test'
import assert from 'node:assert/strict'
import { moves, curve, Actor } from './src/moves.js'

// Shaking off water is the one gesture that must be brutal.
test('chaque geste part du repos, y revient et reste continu', () => {
  for (const [name, m] of Object.entries(moves))
    for (const [channel, keys] of Object.entries(m)) {
      if (!Array.isArray(keys)) continue
      keys.forEach((k, i) => assert.ok(!i || k[0] > keys[i - 1][0], `${name}.${channel} goes back in time`))
      if (!['L', 'R', 'B'].includes(channel))
        for (const t of [0, m.time]) assert.ok(Math.abs(curve(keys, t, 1)) < 1e-6, `${name}.${channel} is not at rest at ${t}`)
      for (let t = 0; t < m.time; t += 1 / 60) for (let c = 1; c < keys[0].length; c++) assert.ok(Math.abs(curve(keys, t + 1 / 60, c) - curve(keys, t, c)) < (name === 'shake' ? 1 : 0.35), `${name}.${channel} jumps at ${t.toFixed(2)}`)
    }
})
test('un geste cède tout de suite la place et ne casse jamais la pose', () => {
  const a = new Actor()
  const clean = (p) => Object.values(p).flat().every((v) => typeof v === 'string' || Number.isFinite(v))
  for (const name of Object.keys(moves)) {
    a.play(name)
    for (let i = 0; i < 20; i++) assert.ok(clean(a.update(1 / 30, 1)), name)
  }
  for (let i = 0; i < 15; i++) a.update(1 / 30, 0)
  assert.equal(a.name, '')
  assert.equal(a.update(1 / 30, 0).w, 0)
})
