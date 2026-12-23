// A tireless player: joystick and buttons only, imperfect reflexes, from the first root to the last heart.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, act, tick, idle } from './src/game.js'
import { goal, invite, canRide, liberated, outside } from './src/saga.js'
import { lands, landAt, cistern } from './src/lands.js'

const { hypot, atan2, sin, cos, abs, sign } = Math
const gap = (a, b) => hypot(a.x - b.x, a.z - b.z)
// Freed lands send the player back to the camp: this one walks straight to the next heart.
function road(g, p) {
  const here = outside(p) && landAt(p.x, p.z),
    open = lands.filter((l) => !g.saga.freed[l.id])
  if (g.saga.fight || (here && !g.saga.freed[here.id])) return goal(g, p)[1]
  if (open.length) return open.sort((a, b) => gap(a.camp, p) - gap(b.camp, p))[0].camp
  return g.saga.camps[8] ? cistern : goal(g, p)[1]
}
function play(skill, seed) {
  let n = seed
  const luck = () => (n = (n * 16807) % 2147483647) / 2147483647
  const g = createGame()
  // Only the great quest is measured here: the camp has its own tests and its own robot.
  g.base.heart = 12
  g.built.heart = true
  for (const k in g.base.gear) g.base.gear[k] = 6
  const p = g.players[0],
    dt = 1 / 30,
    mark = { x: 0, z: 0, t: 0 }
  let time = 0,
    falls = 0,
    hp = p.hp,
    stuck = 0,
    side = 1,
    detour = 0,
    miss = 0,
    left = false
  while (time < 5400 && !g.saga.ended) {
    time += dt
    if (p.hp <= 0 && hp > 0) falls++
    hp = p.hp
    left ||= outside(p)
    const f = g.saga.fight,
      far = 112 / Math.max(1, Math.min(112, hypot(p.x, p.z))),
      // Only the great quest matters here, even when the road crosses the garden.
      t = left ? road(g, outside(p) ? p : { ...p, x: p.x * far, z: p.z * far }) : { x: p.x / 2 + 2, z: 140 }
    const near = g.enemies.filter((e) => e.hp > 0 && !p.ride && gap(e, p) < 6).sort((a, b) => gap(a, p) - gap(b, p))[0]
    let dx = 0,
      dz = 0,
      foe = null,
      jump = false,
      flee = null
    const go = (o) => {
      const d = gap(o, p) || 1
      dx += (o.x - p.x) / d
      dz += (o.z - p.z) / d
    }
    if (near && (!f || (gap(near, p) < 4.5 && !(f.open > 0)))) {
      foe = near
      if (gap(near, p) > 1.3) go(near)
    } else if (f && !f.sealed) {
      foe = f
      if (gap(f, p) > f.girth + 1.1) go(f)
    } else if (gap(t, p) > 1.7) go(t)
    // Read the ground: jump the waves, leave the discs, step off the lines.
    for (const h of f ? f.hz : []) {
      const d = gap(h, p),
        turn = atan2(p.x - h.x, p.z - h.z) - h.a
      if (h.k === 'ring' && h.t > -0.1 && d > h.t * h.v && d / h.v - h.t < 0.27) jump = true
      if (h.k === 'spot' && abs(h.t + 0.32) < 0.48 && d < h.r + 0.4) flee = h
      if (h.k === 'line' && h.t < 0.2 && cos(turn) > 0 && abs(d * sin(turn)) < h.r + 0.5) flee = { x: p.x - (sin(turn) < 0 ? -1 : 1) * cos(h.a), z: p.z + (sin(turn) < 0 ? -1 : 1) * sin(h.a) }
      if (h.k === 'arm' && h.t > -0.2 && d < h.r) {
        const o = atan2(sin(turn), cos(turn))
        if (o * sign(h.v) > 0 && abs(o) * d < 2.2) jump = true
      }
    }
    const thorn = g.saga.thorn
    if (thorn && gap(thorn, p) < 4.9 && thorn.t > -0.32) jump = true
    if (!jump && !flee) miss = 0
    else if (miss <= 0) miss = luck() < skill ? 0.0001 : 0.9
    const react = (jump || flee) && miss < 0.5
    if (react && jump && !p.y) act(g, 0, 'jump')
    if (react && flee) {
      const d = gap(flee, p) || 1
      dx = (p.x - flee.x) / d
      dz = (p.z - flee.z) / d
    }
    // Walk around whatever stops us.
    if (time - mark.t > 0.8) {
      const moved = gap(mark, p)
      if ((dx || dz) && moved < 0.9 && !react && !(foe && gap(foe, p) < (foe.girth || 0) + 2)) {
        detour = 1.1 + stuck * 0.35
        stuck = Math.min(stuck + 1, 8)
        if (stuck % 2 === 0) side = -side
      } else if (moved > 3) stuck = 0
      Object.assign(mark, { x: p.x, z: p.z, t: time })
    }
    if (detour > 0) {
      detour -= dt
      const c = cos(1.35),
        s = side * sin(1.35)
      ;[dx, dz] = [dx * c - dz * s, dx * s + dz * c]
    }
    const can = invite(g, 0)?.[0]
    if (['kindle', 'awaken', 'descend', 'sluice'].includes(can) && !(near && gap(near, p) < 5) && (can !== 'awaken' || p.hp > 80)) {
      if (p.ride) act(g, 0, 'ride')
      act(g, 0, 'use')
    }
    if (p.ride ? gap(t, p) < 9 : canRide(g) && !f && !near && gap(t, p) > 40 && left) act(g, 0, 'ride')
    if (!p.ride && (foe ? gap(foe, p) < (foe.girth || 0.5) + 2.2 : !f && t.id !== undefined && gap(t, p) < 4)) act(g, 0, 'attack')
    const long = hypot(dx, dz) || 1
    tick(g, [{ dx: dx / long, dz: dz / long, run: true }, idle], dt)
  }
  return { g, minutes: time / 60, falls }
}
for (const [name, skill, seed] of [
  ['précis', 0.85, 1],
  ['distrait', 0.5, 4],
])
  test('un joueur ' + name + ' termine toute la grande quête sans impasse', () => {
    const { g, minutes, falls } = play(skill, seed)
    assert.equal(liberated(g), 8)
    assert.ok(g.saga.ended, 'la Ronce mère résiste encore')
    assert.ok(falls < 30, falls + ' chutes')
    assert.ok(minutes > 12 && minutes < 80, minutes + ' minutes')
  })
