import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, act, tick, unplug, idle } from './src/game.js'
import { home, door, sites, dist, interaction, loot, move } from './src/world.js'

const run = (g, seconds, input = idle) => {
  for (let i = 0; i < seconds * 30; i++) tick(g, [input, idle], 1 / 30)
}
function visit(g, o, id = 0) {
  Object.assign(g.players[id], { x: o.x, z: o.z })
  act(g, id, 'use')
}

test('premier trajet, de la collecte au monte-charge', () => {
  const g = createGame()
  for (let i = 0; i < 4; i++) visit(g, loot[i])
  assert.deepEqual(g.bag, { wood: 8, fiber: 6, grain: 0 })
  act(g, 0, 'build:bench')
  assert.equal(g.built.bench, undefined)
  Object.assign(g.players[0], door)
  act(g, 0, 'build:bench')
  act(g, 0, 'build:lift')
  assert.equal(g.built.lift, undefined)
  visit(g, g.button)
  assert.deepEqual(g.button.held, [0])
  run(g, 6, { dx: -1, dz: 0 })
  assert.equal(g.button.home, true)
  act(g, 0, 'build:lift')
  act(g, 0, 'build:wall')
  assert.equal(g.wall, 120)
  assert.deepEqual(g.bag, { wood: 0, fiber: 1, grain: 0 })
  run(g, 21)
  assert.equal(g.bag.grain, 3)
})
test('un seul prélèvement et une seule dépense à deux', () => {
  const g = createGame()
  g.duo = true
  visit(g, loot[0])
  visit(g, loot[0], 1)
  assert.equal(g.bag.wood, 4)
  g.bag.fiber = 6
  for (const [id, p] of g.players.entries()) {
    Object.assign(p, door)
    act(g, id, 'build:bench')
  }
  assert.equal(g.bag.fiber, 4)
  const copy = JSON.parse(JSON.stringify(g))
  unplug(copy)
  assert.equal(copy.built.bench, true)
})
test('le départ du second laisse le bouton disponible', () => {
  const g = createGame()
  g.duo = true
  visit(g, g.button, 1)
  unplug(g)
  assert.deepEqual(g.button.held, [])
  visit(g, g.button)
  g.duo = true
  visit(g, g.button, 1)
  assert.equal(g.button.held.length, 2)
  unplug(g)
  run(g, 6, { dx: -1, dz: 0 })
  assert.equal(g.button.home, true)
})
test('les sept notes sont uniques et toutes les zones sont ouvertes', () => {
  const g = createGame()
  for (const s of sites) {
    visit(g, s)
    visit(g, s)
  }
  assert.deepEqual(g.notes, [0, 1, 2, 3, 4, 5, 6])
  const p = { x: 0, z: 0 }
  move(p, 60, 0)
  assert.equal(Math.hypot(p.x, p.z), 54)
  Object.assign(p, { x: home.x, z: home.z + 3.45 })
  move(p, 0, -0.2)
  assert.ok(dist(p, home) >= 3.4)
})
test('les monstres sortent la nuit, les vagues solo et duo totalisent les PV prévus', () => {
  for (const duo of [false, true]) {
    const g = createGame()
    g.duo = duo
    run(g, 10)
    assert.equal(g.enemies.length, 0)
    Object.assign(g.players[0], door)
    act(g, 0, 'night')
    run(g, 22)
    assert.equal(
      g.enemies.reduce((s, e) => s + e.hp, 0),
      duo ? 288 : 216,
    )
    g.hp = 0
    run(g, 1)
    assert.equal(g.day, 2)
    assert.equal(g.hp, 150)
    assert.equal(g.enemies.length, 0)
  }
})
test('un siège est gagnable seul à la fronde, puis le cycle repart', () => {
  const g = createGame()
  Object.assign(g.players[0], door)
  assert.equal(interaction(g, 0)[0], 'base')
  g.bag.grain = 40
  act(g, 0, 'night')
  for (let i = 0; i < 120 && g.day === 1; i++) {
    run(g, 0.5)
    act(g, 0, 'attack')
  }
  assert.equal(g.wins, 1)
  assert.equal(g.day, 2)
  assert.equal(g.bag.wood, 4)
})
