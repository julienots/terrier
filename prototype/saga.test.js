import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, restoreGame, act, tick, joinPartner } from './src/game.js'
import { validState } from './src/duo.js'
import { lands, cistern, props, bridges, riverPoints, landAt } from './src/lands.js'
import { dist, dew, blossoms, height, floor, soak, solids, move, waterLevel, worldRadius, obstacles, forage } from './src/world.js'
import { camps, sluices, goal, invite, rootsLeft, liberated, callLevel, stamina, targets, dens } from './src/saga.js'

const step = 1 / 30
// The hearts of the lands only answer a stump that has grown: give the camp and the tools that go with it.
function grown(g, heart = 12) {
  g.base.heart = heart
  g.built.heart = true
  for (const k in g.base.gear) g.base.gear[k] = heart - 2
  g.players[0].hp = stamina(g)
}
// A plain player: walks to the goal, jumps over waves, leaves the circles, strikes.
function bot(g, id = 0) {
  const p = g.players[id],
    f = g.saga.fight
  let [, target] = goal(g, p),
    reach = 1.5
  const near = g.enemies.filter((e) => e.wild && dist(e, p) < 9).sort((a, b) => dist(a, p) - dist(b, p))[0]
  if (f && !f.sealed) reach = 4
  else if (target.land !== undefined && f === null && /Racines/.test(goal(g, p)[0])) reach = 3.4
  if (near && !(f && f.open)) {
    target = near
    reach = 1.7
  }
  let dx = target.x - p.x,
    dz = target.z - p.z
  const d = Math.hypot(dx, dz) || 1
  if (d < reach) dx = dz = 0
  else {
    dx /= d
    dz /= d
    // Slide round trunks instead of pushing against them. Change side when stuck.
    p.side ??= 1
    p.log ??= { x: p.x, z: p.z, n: 0 }
    if (++p.log.n > 40) {
      if (dist(p, p.log) < 1.5) p.side = -p.side
      p.log = { x: p.x, z: p.z, n: 0 }
    }
    for (const o of obstacles.near(p.x, p.z, 1.3)) {
      if (o.x === target.x && o.z === target.z) continue
      const ox = (p.x - o.x) / (dist(p, o) || 1),
        oz = (p.z - o.z) / (dist(p, o) || 1)
      if (ox * dx + oz * dz < 0.1) {
        dx = -oz * p.side + ox * 0.25
        dz = ox * p.side + oz * 0.25
      }
    }
  }
  for (const h of f?.hz || []) {
    const r = dist(p, h)
    if (h.k === 'ring' && h.t > 0 && r - h.t * h.v < 2 && r - h.t * h.v > 0) act(g, id, 'jump')
    if (h.k === 'spot' && r < h.r + 0.6 && h.t < 0.2) {
      dx = (p.x - h.x) / (r || 1) || 1
      dz = (p.z - h.z) / (r || 1)
    }
    if (h.k === 'line' && h.t < 0) {
      dx = Math.cos(h.a)
      dz = -Math.sin(h.a)
    }
    if (h.k === 'arm' && h.t > 0) {
      const a = Math.atan2(p.x - h.x, p.z - h.z) - h.a
      if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) * r < 2.4) act(g, id, 'jump')
    }
  }
  const s = g.saga.thorn
  if (s && s.t > -0.45 && dist(p, s) < 5.2) act(g, id, 'jump')
  if (near?.s === 'wind' && near.t < 0.1) act(g, id, 'dodge')
  const key = invite(g, id)[0]
  if (['kindle', 'awaken', 'sluice', 'descend'].includes(key) && !near) act(g, id, 'use')
  if (p.cool === 0 && (near ? dist(near, p) < 2.8 : targets(g).some((t) => dist(t, p) - t.girth < 2.8))) act(g, id, 'attack')
  return { dx, dz, run: true }
}
function play(g, done, limit) {
  let t = 0,
    falls = 0,
    down = false
  while (!done(g) && t < limit) {
    tick(g, g.duo ? [bot(g, 0), bot(g, 1)] : [bot(g)], step)
    if (g.players[0].down && !down) falls++
    down = !!g.players[0].down
    t += step
    assert.ok(Number.isFinite(g.players[0].x + g.players[0].hp))
    assert.ok(g.enemies.length < 20)
  }
  return { t, falls }
}

test('chaque lieu des huit terres est au sec, dégagé et atteignable', () => {
  assert.equal(lands.length, 8)
  assert.equal(dew.length, 64)
  for (const c of camps) {
    assert.ok(height(c.x, c.z) > waterLevel + 0.5, c.name)
    assert.equal(obstacles.near(c.x, c.z, 1).length, 0, c.name)
  }
  for (const l of lands) {
    assert.ok(height(l.heart.x, l.heart.z) > waterLevel + 0.5, l.name)
    for (const r of l.roots) assert.ok(height(r.x, r.z) > waterLevel + 0.4 && !obstacles.near(r.x, r.z, 1).length, l.name)
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6
      assert.equal(soak(l.heart.x + 10 * Math.sin(a), l.heart.z + 10 * Math.cos(a)), 0, l.name + ' ' + i)
    }
    assert.equal(landAt(l.x, l.z).id, l.id)
  }
  for (const v of sluices) assert.equal(obstacles.near(v.x, v.z, 1).length, 0)
  for (const d of dew) assert.ok(Math.hypot(d.x, d.z) < worldRadius)
  assert.ok(blossoms.length > 24)
})
test('le relief ne présente ni marche ni trou, les ponts dominent la rivière', () => {
  for (let i = 0; i < 6000; i++) {
    const a = i * 2.4,
      d = 530 * Math.sqrt(i / 6000),
      x = d * Math.sin(a),
      z = d * Math.cos(a)
    const h = height(x, z)
    assert.ok(Number.isFinite(h) && h > -9 && h < 22)
    assert.ok(Math.abs(height(x + 0.1, z) - h) < 0.6, x + ' ' + z)
  }
  for (const b of bridges) {
    assert.equal(floor(b.x, b.z), b.y)
    const p = { x: b.x - Math.sin(b.angle) * 26, z: b.z - Math.cos(b.angle) * 26, y: 0 }
    for (let i = 0; i < 260; i++) move(p, Math.sin(b.angle) * 0.2, Math.cos(b.angle) * 0.2)
    assert.ok((p.x - b.x) * Math.sin(b.angle) + (p.z - b.z) * Math.cos(b.angle) > 18)
  }
  const mid = riverPoints[22]
  assert.equal(soak(mid[0], mid[1]), 1)
})
test('la nage porte le renard, les palmes l’accélèrent', () => {
  const g = createGame(),
    p = g.players[0]
  const run = (n) => {
    Object.assign(p, { x: 345, z: 0, vx: 0, vz: 0, hp: 100 })
    for (let i = 0; i < n; i++) tick(g, [{ dx: 0, dz: -1, run: true }], step)
    return p.speed
  }
  assert.ok(Math.abs(run(60) - 3.4) < 0.05)
  assert.ok(p.swim)
  g.saga.freed[2] = true
  assert.ok(run(60) > 6.2)
})
for (const l of lands)
  test('la terre « ' + l.name + ' » se libère en solo par les seules commandes du jeu', () => {
    const g = createGame()
    // Test each land at the difficulty of the middle of the adventure.
    lands.filter((o) => o.id !== l.id && o.id % 2).forEach((o) => (g.saga.freed[o.id] = true))
    grown(g, callLevel(g))
    Object.assign(g.players[0], { x: l.camp.x * 0.93, z: l.camp.z * 0.93 })
    const { t, falls } = play(g, () => g.saga.freed[l.id], 900)
    assert.ok(g.saga.freed[l.id], 'racines ' + g.saga.roots[l.id] + ' t ' + t + ' cœur ' + g.saga.fight?.hp + ' p ' + g.players[0].x + ' ' + g.players[0].z)
    assert.ok(g.saga.camps[l.id])
    if (process.env.LOG) console.log(l.label, Math.round(t) + ' s', falls, 'chutes')
  })
test('la Ronce mère tombe après l’ouverture répétée des trois vannes, puis le jardin reste libre', () => {
  const g = createGame()
  g.saga.freed.fill(true)
  grown(g)
  Object.assign(g.players[0], { x: 95, z: -398 })
  const { t, falls } = play(g, () => g.saga.ended, 900)
  assert.ok(g.saga.ended, 'reste ' + g.saga.fight?.hp + ' à ' + g.players[0].x + ' ' + g.players[0].z)
  assert.equal(g.saga.fight, null)
  if (process.env.LOG) console.log('Ronce mère', Math.round(t) + ' s', falls)
  assert.ok(goal(g, g.players[0])[1], 'le jardin garde toujours un but')
})
test('à deux, l’état partagé reste valide et compact pendant tout un combat', () => {
  const g = createGame()
  joinPartner(g)
  grown(g, 3)
  const l = lands[0]
  g.saga.roots[0] = [0, 0, 0]
  g.saga.camps[0] = true
  g.players.forEach((p, i) => Object.assign(p, { x: l.heart.x + 4 + i, z: l.heart.z + 3 }))
  act(g, 1, 'use')
  assert.equal(g.saga.fight.kind, 'heart')
  let widest = 0
  for (let i = 0; i < 1800 && g.saga.fight; i++) {
    tick(g, [bot(g, 0), bot(g, 1)], step)
    if (i % 15 === 0) {
      const text = JSON.stringify({ type: 'state', game: g })
      widest = Math.max(widest, text.length)
      assert.ok(validState(JSON.parse(text).game))
    }
  }
  assert.ok(widest < 20000, String(widest))
})
test('une sauvegarde 0.6 garde tout et reçoit la grande quête', () => {
  const old = createGame()
  old.version = 5
  delete old.saga
  old.notes = [0, 3]
  old.bag.wood = 31
  old.taken[20] = 12
  const g = restoreGame(JSON.parse(JSON.stringify(old)))
  assert.equal(g.version, 7)
  assert.equal(g.bag.wood, 31)
  assert.equal(liberated(g), 0)
  assert.equal(rootsLeft(g, 3), 3)
  g.saga.freed[1] = true
  g.saga.dew = Array.from({ length: 16 }, (_, i) => i)
  const h = restoreGame(JSON.parse(JSON.stringify(g)))
  assert.equal(stamina(h), 135)
})
test('le voyage part d’un fanal allumé, arrive au suivant et refuse le reste', () => {
  const g = createGame(),
    p = g.players[0]
  Object.assign(p, { x: camps[0].x + 1, z: camps[0].z })
  act(g, 0, 'travel:3')
  assert.ok(dist(p, camps[0]) < 2)
  act(g, 0, 'use')
  assert.ok(g.saga.camps[0])
  g.saga.camps[3] = true
  act(g, 0, 'travel:3')
  assert.ok(dist(p, camps[3]) < 3)
  act(g, 0, 'travel:-1')
  assert.ok(Math.hypot(p.x, p.z) < 8)
  act(g, 0, 'travel:3')
  assert.ok(dist(p, camps[3]) < 3)
})
test('la monture s’appelle après la Prairie et se renvoie au même bouton', () => {
  const g = createGame(),
    p = g.players[0]
  act(g, 0, 'ride')
  assert.equal(p.ride, false)
  g.saga.freed[0] = true
  Object.assign(p, { x: 0, z: 120 })
  act(g, 0, 'ride')
  for (let i = 0; i < 60; i++) tick(g, [{ dx: 1, dz: 0, run: true }], step)
  assert.ok(p.speed > 15)
  act(g, 0, 'ride')
  assert.equal(p.ride, false)
})
test('objets, fleurs et ressources du grand monde restent hors des obstacles', () => {
  assert.ok(props.length > 60)
  for (const d of dens) assert.ok(height(d.x, d.z) > waterLevel)
  for (const b of blossoms) assert.equal(obstacles.near(b.x, b.z, 1).length, 0)
  assert.ok(solids.length > 1500)
  assert.ok(forage.near(lands[0].x, lands[0].z, 60).length > 5)
})
