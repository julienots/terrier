import { interpolateDuo, openChannel, validState } from './src/duo.js'
import { leafBoat } from './src/mare.js'
import { weaver } from './src/potager.js'
import { Group } from 'three'
import { outerGarden } from './src/landscape.js'
import { wildlife } from './src/life.js'
import { Model, resource, critter, poseCritter } from './src/models.js'
import { mushroom, daisy, underbrush } from './src/botany.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, restoreGame, act, tick, unplug, joinPartner, idle } from './src/game.js'
import {
  home,
  door,
  dock,
  mooring,
  cork,
  shore,
  lake,
  sites,
  dist,
  interaction,
  loot,
  move,
  valves,
  springs,
  outposts,
  regions,
  worldRadius,
  innerLoot,
  solids,
  packet,
  clip,
  nest,
  spools,
  launchFlower,
  canBuild,
  available,
  maxHealth,
  quest,
} from './src/world.js'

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
test('trois notes sont protégées et les quatre autres restent en libre accès', () => {
  const g = createGame()
  for (const s of sites) {
    visit(g, s)
    visit(g, s)
  }
  assert.deepEqual(g.notes, [3, 4, 5, 6])
  const p = { x: 0, z: 0 }
  move(p, 105, 0)
  assert.equal(Math.hypot(p.x, p.z), 105)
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

function hunt(duo = false) {
  const g = createGame()
  g.duo = duo
  visit(g, valves[1], duo ? 1 : 0)
  visit(g, valves[0])
  Object.assign(g.players[0], { x: -10, z: 9 })
  if (duo) Object.assign(g.players[1], { x: -12, z: 10 })
  act(g, 0, 'summon')
  return g
}
test('les anciennes sauvegardes gardent leur note, leur sac et leurs travaux', () => {
  const g = createGame()
  g.version = 1
  g.notes = [0, 5]
  g.bag.wood = 16
  g.built.bench = true
  delete g.valves
  delete g.boss
  delete g.purified
  g.duo = true
  const h = restoreGame(g)
  assert.deepEqual(h.notes, [0, 5])
  assert.equal(h.duo, false)
  assert.equal(h.bag.wood, 16)
  assert.ok(h.built.bench)
  assert.deepEqual(h.valves, [false, false])
  assert.equal(h.version, 6)
})
test('les vannes sont communes, seul l’hôte à portée de la cloche décide de la nuit', () => {
  const g = createGame()
  g.duo = true
  visit(g, valves[1], 1)
  Object.assign(g.players[0], sites[0])
  act(g, 0, 'summon')
  assert.equal(g.boss, null)
  visit(g, valves[0])
  Object.assign(g.players[1], sites[0])
  act(g, 1, 'summon')
  act(g, 0, 'summon')
  assert.equal(g.boss, null)
  Object.assign(g.players[0], sites[0])
  act(g, 0, 'summon')
  assert.equal(g.boss.max, 360)
  assert.equal(g.time, 720)
})
test('charge, collision avec le dé, attaque pendant l’ouverture, victoire sans siège', () => {
  const g = hunt()
  assert.equal(g.boss.max, 240)
  run(g, 1.8)
  assert.equal(g.boss.state, 'windup')
  run(g, 1.64)
  assert.equal(g.boss.state, 'stunned')
  assert.equal(g.players[0].hp, 86)
  assert.equal(g.boss.hp, 224)
  assert.ok(dist(g.boss, g.players[0]) > 1.45)
  // Get back in line with the thimble as she retreats.
  for (let i = 0; i < 80 && g.boss; i++) {
    if (g.boss.state === 'retreat') Object.assign(g.players[0], sites[0])
    act(g, 0, 'attack')
    run(g, 0.5)
  }
  assert.equal(g.boss, null)
  assert.ok(g.purified)
  assert.equal(g.wins, 0)
  assert.deepEqual(g.notes, [0])
  assert.equal(g.day, 2)
  assert.equal(g.enemies.length, 0)
  act(g, 0, 'summon')
  assert.equal(g.boss, null)
})
test('la coque bloque les tirs et le départ du second préserve les PV relatifs', () => {
  const g = hunt(true)
  g.bag.grain = 8
  g.boss.hp = 180
  act(g, 0, 'attack')
  assert.equal(g.bag.grain, 8)
  assert.equal(g.boss.hp, 180)
  unplug(g)
  assert.equal(g.boss.hp, 120)
  assert.equal(g.boss.max, 240)
  run(g, 2)
  const h = restoreGame(JSON.parse(JSON.stringify(g)))
  assert.equal(h.boss.state, 'windup')
  run(h, 1.5)
  assert.equal(h.boss.state, 'stunned')
  act(h, 0, 'attack')
  assert.equal(h.boss.hp, 92)
})
test('abandon du combat sans perdre les vannes ni accorder la victoire', () => {
  const g = hunt()
  Object.assign(g.players[0], sites[1])
  run(g, 6.1)
  assert.equal(g.boss, null)
  assert.deepEqual(g.valves, [true, true])
  assert.equal(g.purified, false)
  assert.equal(g.wins, 0)
  assert.equal(g.day, 2)
})
test('le Cœur II exige les deux victoires et son coût ne peut être débité deux fois', () => {
  const g = createGame()
  g.built.bench = true
  g.bag.wood = 24
  g.bag.fiber = 20
  Object.assign(g.players[0], door)
  const upgrade = () => act(g, 0, 'build:heart')
  upgrade()
  assert.ok(!g.built.heart)
  g.wins = 1
  upgrade()
  assert.ok(!g.built.heart)
  g.valves = [true, true]
  g.purified = true
  g.notes = [0]
  assert.equal(quest(g, g.players[0])[1], door)
  upgrade()
  upgrade()
  assert.equal(g.hp, 400)
  assert.equal(maxHealth(g), 400)
  assert.equal(g.bag.wood, 12)
  assert.equal(g.bag.fiber, 10)
  act(g, 0, 'night')
  run(g, 1)
  assert.equal(g.enemies.length, 4)
  g.enemies = []
  run(g, 21)
  assert.equal(g.wave, 2)
  g.enemies = []
  run(g, 21)
  assert.equal(g.wave, 3)
  assert.equal(g.enemies.length, 5)
})
test('la samare décolle sur les fleurs et se replie à l’atterrissage', () => {
  const g = createGame(),
    p = g.players[0]
  Object.assign(p, springs[0])
  act(g, 0, 'jump')
  run(g, 1)
  assert.ok(!p.glide && p.y === 0)
  g.built.heart = true
  for (const flower of springs) {
    Object.assign(p, flower)
    assert.equal(interaction(g, 0)[1], 'Décoller')
  }
  Object.assign(p, springs[0])
  act(g, 0, 'use')
  run(g, 1, { dx: 1, dz: 0 })
  assert.ok(p.y > 7 && p.glide)
  assert.ok(p.x > 6)
  run(g, 6)
  assert.equal(p.y, 0)
  assert.equal(p.glide, false)
})

test('une esquive latérale évite les dégâts sans détourner la charge déjà annoncée', () => {
  const g = hunt()
  run(g, 2.4)
  assert.equal(g.boss.state, 'windup')
  act(g, 0, 'dodge')
  run(g, 0.4)
  assert.ok(Math.abs(g.players[0].x - sites[0].x) > 2)
  run(g, 0.85)
  assert.equal(g.players[0].hp, 100)
  assert.equal(g.boss.state, 'stunned')
})
test('un invité ne peut pas décider de la dépense du Cœur II', () => {
  const g = createGame()
  g.duo = true
  g.built.bench = true
  g.valves = [true, true]
  g.purified = true
  g.wins = 1
  g.bag.wood = 12
  g.bag.fiber = 10
  Object.assign(g.players[1], door)
  act(g, 1, 'build:heart')
  assert.equal(g.built.heart, undefined)
  assert.equal(g.bag.wood, 12)
  assert.equal(g.bag.fiber, 10)
})

test('du jardin neuf au premier vol en solo, uniquement par les commandes du jeu', () => {
  const g = createGame()
  const p = g.players[0]
  const press = (what) => act(g, 0, what)
  function walk(target) {
    for (let i = 0; i < 600; i++) {
      const d = dist(p, target)
      if (d < 0.01) return
      const step = Math.min(d / 5.7, 1 / 30)
      tick(g, [{ dx: (target.x - p.x) / d, dz: (target.z - p.z) / d }], step)
    }
    assert.fail('Cible inaccessible ' + JSON.stringify(target))
  }
  function gather(...indices) {
    for (const i of indices) {
      walk(loot[i])
      assert.equal(interaction(g, 0)[2], i)
      press('use')
    }
  }
  gather(0, 1, 2, 11, 3, 4)
  walk(g.button)
  press('use')
  walk(door)
  assert.ok(g.button.home)
  for (const plan of ['bench', 'lift', 'wall']) press('build:' + plan)
  assert.ok(g.built.wall && g.built.lift)
  press('night')
  for (let n = 0; n < 150 && g.day === 1; n++) {
    run(g, 0.5)
    press('attack')
  }
  assert.equal(g.wins, 1)
  gather(0, 1, 2, 11)
  for (const valve of valves) {
    walk(valve)
    assert.equal(interaction(g, 0)[0], 'valve')
    press('use')
  }
  gather(3, 4, 9, 5)
  walk(sites[0])
  assert.equal(interaction(g, 0)[0], 'bell')
  press('summon')
  for (let n = 0; n < 120 && g.boss; n++) {
    if (g.boss.state === 'retreat') walk(sites[0])
    press('attack')
    run(g, 0.5)
  }
  assert.ok(g.purified)
  walk(door)
  press('build:heart')
  assert.ok(g.built.heart)
  walk(springs[0])
  press('use')
  run(g, 1, { dx: 1, dz: 0 })
  assert.ok(p.glide && p.y > 6)
})

function checkGeometry(geometry) {
  const { position, normal, color } = geometry.attributes
  assert.ok(position.count > 0)
  for (const attribute of [normal, color, position]) {
    assert.equal(attribute.count, position.count)
    assert.ok(attribute.array.every(Number.isFinite))
  }
  assert.ok(geometry.index.array.every((i) => i < position.count))
}
test('les trois types de ressources ont un modèle valide au loin comme de près', () => {
  for (const type of ['wood', 'grain', 'fiber']) {
    const near = resource(type).geometry,
      far = resource(type, true).geometry
    checkGeometry(near)
    checkGeometry(far)
    if (type !== 'fiber') assert.ok(far.index.count < near.index.count)
  }
})
test('les pétales, les lamelles et les feuilles ne produisent pas de sommet invalide', () => {
  const field = new Model()
  daisy(field, 2, 1, -1, 4, true)
  mushroom(field, 1, 1, 3, 2, true)
  underbrush(
    () => field,
    (x, z) => Math.abs(x + z) % 4,
  )
  checkGeometry(field.mesh().geometry)
})

function secondChapter() {
  const g = createGame()
  Object.assign(g.players[0], door)
  g.hp = 400
  g.valves = [true, true]
  g.purified = true
  g.notes = [0]
  g.wins = 1
  g.built = { bench: true, heart: true, wall: true }
  return g
}
function startWeb() {
  const g = secondChapter()
  g.plot.ribbon = g.plot.clip = true
  Object.assign(g.players[0], sites[1])
  act(g, 0, 'weave')
  return g
}
test('du Cœur II à la récolte, à pied et en samare, même sans munitions', () => {
  const g = secondChapter(),
    p = g.players[0]
  const press = (cmd) => act(g, 0, cmd)
  const walk = (target) => {
    for (let i = 0; i < 600; i++) {
      const d = dist(p, target)
      if (d < 0.1) return
      tick(g, [{ dx: (target.x - p.x) / d, dz: (target.z - p.z) / d }], 1 / 60)
    }
    assert.fail('Cible inaccessible ' + JSON.stringify(target))
  }
  assert.equal(quest(g, p)[1], packet)
  walk(packet)
  press('use')
  assert.equal(quest(g, p)[1], launchFlower)
  walk(launchFlower)
  press('use')
  run(g, 0.5)
  assert.equal(quest(g, p)[1], clip)
  run(g, 6)
  assert.ok(g.plot.clip && !p.glide)
  assert.equal(quest(g, p)[1], sites[1])
  walk(sites[1])
  press('weave')
  assert.equal(g.boss.max, 360)
  let pairs = 0
  for (let i = 0; i < 80 && g.boss; i++) {
    if (g.boss.state === 'web') {
      for (const post of spools) {
        walk(post)
        assert.equal(interaction(g, 0)[0], 'cut')
        press('use')
      }
      pairs++
      walk(nest)
      assert.equal(g.boss.state, 'stunned')
    }
    press('attack')
    run(g, 0.5)
  }
  assert.ok(g.plot.cleared)
  assert.equal(pairs, 2)
  assert.equal(g.bag.humus, 5)
  assert.deepEqual(g.notes, [0, 1])
  assert.equal(g.wins, 1)
  assert.equal(g.day, 2)
  assert.equal(g.wave, 0)
  assert.equal(quest(g, p)[1].type, 'wood')
  walk(quest(g, p)[1])
  press('use')
  walk(door)
  press('build:garden')
  press('build:garden')
  assert.ok(g.built.garden)
  assert.equal(g.bag.humus, 3)
  assert.equal(g.bag.wood, 0)
  run(g, 59)
  assert.equal(g.bag.grain, 0)
  const loaded = restoreGame(JSON.parse(JSON.stringify(g)))
  run(loaded, 1)
  assert.equal(loaded.bag.grain, 6)
  assert.equal(loaded.bag.humus, 2)
  run(loaded, 181)
  assert.equal(loaded.bag.grain, 18)
  assert.equal(loaded.bag.humus, 0)
  const soil = loot.find((v) => v.type === 'humus')
  visit(loaded, soil)
  assert.equal(loaded.bag.humus, 2)
  assert.ok(!available(loaded, soil))
  run(loaded, 91)
  assert.ok(available(loaded, soil))
  assert.equal(loaded.bag.grain, 24)
})
test('un départ au bord de la fleur rejoint la pince, le passage à pied ne suffit pas', () => {
  for (let i = 0; i < 12; i++) {
    const g = secondChapter()
    visit(g, packet)
    visit(g, clip)
    run(g, 0.25)
    assert.ok(!g.plot.clip)
    visit(g, { x: launchFlower.x + 1.65 * Math.sin(i), z: launchFlower.z + 1.65 * Math.cos(i) })
    run(g, 2)
    assert.ok(g.plot.clip)
  }
})
test('la mèche exige le vol et le fanal exige la présence de l’hôte', () => {
  const g = secondChapter()
  g.duo = true
  visit(g, sites[1])
  act(g, 0, 'weave')
  assert.equal(g.boss, null)
  assert.ok(canBuild(g, 'garden'))
  assert.ok(loot.slice(0, innerLoot).filter((v) => v.type === 'humus').every((v) => !available(g, v)))
  visit(g, door)
  g.plot.ribbon = g.plot.clip = true
  visit(g, sites[1], 1)
  act(g, 1, 'weave')
  act(g, 0, 'weave')
  assert.equal(g.boss, null)
  visit(g, sites[1])
  act(g, 0, 'weave')
  assert.equal(g.boss.max, 540)
  g.boss.hp = 405
  unplug(g)
  assert.equal(g.boss.hp, 270)
  visit(g, door)
  run(g, 6.1)
  assert.equal(g.boss, null)
  assert.ok(!g.plot.cleared && g.plot.clip)
  assert.deepEqual(g.notes, [0])
  assert.equal(g.day, 2)
})
test('le bond de la Fileuse reste annoncé, inflige 16 dégâts et peut être esquivé', () => {
  for (const dodge of [true, false]) {
    const g = startWeb(),
      p = g.players[0]
    run(g, 1.7)
    assert.equal(g.boss.state, 'windup')
    const at = { ...g.boss.landing }
    assert.ok(dist(at, g.boss) <= 4 && dist(at, p) < 0.01)
    if (dodge) act(g, 0, 'dodge')
    run(g, 1.5)
    assert.equal(g.boss.state, 'rest')
    assert.ok(dist(at, g.boss) < 0.001)
    assert.equal(p.hp, dodge ? 100 : 84)
  }
})
test('une sauvegarde 0.3 conserve la note du potager sans la dupliquer, même après une reprise entre deux fils', () => {
  const old = secondChapter()
  old.version = 2
  delete old.plot
  old.notes = [0, 1, 5]
  old.bag.grain = 9
  const g = restoreGame(old)
  assert.deepEqual(g.notes, [0, 1, 5])
  assert.equal(quest(g, g.players[0])[1], packet)
  g.plot.ribbon = g.plot.clip = true
  visit(g, sites[1])
  act(g, 0, 'weave')
  g.boss.hp = 183
  act(g, 0, 'attack')
  assert.equal(g.boss.hp, 180)
  run(g, 1)
  act(g, 0, 'attack')
  assert.equal(g.bag.grain, 8)
  visit(g, spools[0])
  const h = restoreGame(JSON.parse(JSON.stringify(g)))
  assert.equal(quest(h, h.players[0])[1], spools[1])
  visit(h, spools[1])
  run(h, 0.5)
  assert.ok(h.boss.state === 'stunned' && h.boss.left > 5.9)
  h.boss.hp = 8
  act(h, 0, 'attack')
  assert.ok(h.plot.cleared)
  assert.deepEqual(h.notes, [0, 1, 5])
  visit(h, sites[1])
  act(h, 0, 'weave')
  assert.equal(h.boss, null)
})
test('la Fileuse et les mottes ont une géométrie valide à chaque pose', () => {
  checkGeometry(resource('humus').geometry)
  const spider = weaver(() => new Group())
  for (const state of ['leap', 'windup', 'rest', 'web', 'stunned']) {
    spider.userData.pose({ state, y: state === 'leap' ? 2.7 : 0, flash: 0.1 }, 1.6)
    spider.updateMatrixWorld()
    spider.traverse((o) => {
      if (o.isMesh) checkGeometry(o.geometry)
      assert.ok(o.matrixWorld.elements.every(Number.isFinite))
    })
  }
})

test('un jardin 0.4 reprend sans perdre les cultures, le stock ou la place de Sureau', () => {
  const g = secondChapter()
  g.version = 3
  delete g.boat
  g.plot = { ribbon: true, clip: true, cleared: true, growth: 29 }
  g.built.garden = true
  g.bag.humus = 3
  const h = restoreGame(JSON.parse(JSON.stringify(g)))
  assert.deepEqual(h.bag, g.bag)
  assert.deepEqual(h.plot, g.plot)
  assert.deepEqual(h.players, g.players)
  assert.equal(quest(h, h.players[0])[1], dock)
  assert.deepEqual(h.boat.crew, [])
  assert.equal(h.version, 6)
})
test('un passager propulse le radeau, le pilote peut partir et revenir sans perdre le miroir', () => {
  const g = createGame(),
    p = g.players[0]
  Object.assign(p, dock)
  joinPartner(g)
  assert.ok(dist(p, g.players[1]) < 2)
  act(g, 1, 'use')
  assert.ok(g.boat.released)
  act(g, 1, 'use')
  act(g, 0, 'use')
  assert.deepEqual(g.boat.crew, [1, 0])
  const forward = { dx: 1, dz: 0 }
  for (let i = 0; i < 30; i++) tick(g, [forward, forward], 1 / 30)
  assert.ok(g.boat.paddling && g.boat.speed > 4.99)
  assert.ok(g.boat.x > mooring.x + 4.4)
  assert.ok(validState(g))
  const h = restoreGame(JSON.parse(JSON.stringify(g)))
  assert.deepEqual(h.boat.crew, [0])
  const x = g.boat.x
  unplug(g)
  assert.deepEqual(g.boat.crew, [0])
  assert.equal(g.boat.paddling, false)
  run(g, 2, forward)
  assert.ok(g.boat.x > x + 5.4)
  assert.ok(dist(g.boat, cork) < 2.2)
  act(g, 0, 'use')
  assert.ok(g.boat.mirror)
  act(g, 0, 'use')
  assert.equal(g.boat.crew.length, 0)
  const left = { ...g.players[1] }
  joinPartner(g)
  assert.deepEqual(g.players[1], left)
  visit(g, dock)
  assert.ok(dist(g.boat, mooring) < 0.01)
  assert.ok(g.boat.mirror)
})
test('la feuille reste sur la mare et personne ne peut la rappeler avec un équipage', () => {
  const g = createGame()
  visit(g, dock)
  act(g, 0, 'use')
  run(g, 10, { dx: 1, dz: 0 })
  assert.ok(lake(g.boat.x, g.boat.z) <= 5.951)
  joinPartner(g)
  visit(g, dock, 1)
  assert.deepEqual(g.boat.crew, [0])
  assert.ok(dist(g.boat, mooring) > 10)
  act(g, 0, 'jump')
  act(g, 0, 'dodge')
  run(g, 0.2)
  assert.equal(g.players[0].y, 0)
  assert.equal(g.players[0].dash, 0)
  checkGeometry(leafBoat().geometry)
})
function basinReady() {
  const g = secondChapter()
  g.built.garden = g.plot.cleared = g.boat.released = g.boat.mirror = true
  g.notes = [0, 1]
  g.bag.humus = 2
  Object.assign(g.players[0], sites[2])
  return g
}
test('le Bourdon attend les deux étapes et seul l’hôte peut l’appeler', () => {
  const g = basinReady()
  joinPartner(g)
  act(g, 1, 'buzz')
  assert.equal(g.boss, null)
  g.boat.mirror = false
  act(g, 0, 'buzz')
  assert.equal(g.boss, null)
  g.boat.mirror = true
  g.built.garden = false
  act(g, 0, 'buzz')
  assert.equal(g.boss, null)
  g.built.garden = true
  act(g, 0, 'buzz')
  assert.equal(g.boss.max, 720)
  run(g, 3.3)
  assert.equal(g.players[0].hp, 82)
  assert.equal(g.players[1].hp, 82)
  unplug(g)
  assert.equal(g.boss.max, 480)
  run(g, 7)
  assert.equal(g.boss.state, 'mirror')
  joinPartner(g)
  act(g, 1, 'use')
  assert.equal(g.boss.state, 'stunned')
  assert.equal(g.boss.left, 5)
  assert.ok(validState(g))
})
test('traversée en solo et duel du Bourdon sans munitions', () => {
  const g = basinReady(),
    p = g.players[0]
  g.bag.humus = 0
  g.boat.released = g.boat.mirror = false
  visit(g, dock)
  act(g, 0, 'use')
  run(g, 4, { dx: 1, dz: 0 })
  act(g, 0, 'use')
  act(g, 0, 'use')
  assert.ok(g.boat.mirror)
  assert.deepEqual(g.boat.crew, [])
  visit(g, sites[2])
  act(g, 0, 'buzz')
  let turns = 0
  for (let i = 0; i < 60 * 90 && g.boss; i++) {
    const b = g.boss
    if (b.state === 'windup' && b.left < 0.24) act(g, 0, 'dodge')
    if (b.state === 'mirror' || b.state === 'stunned') {
      const target = b.state === 'mirror' ? sites[2] : shore
      const d = dist(p, target)
      if (d < 1.6) {
        if (b.state === 'mirror') turns++
        act(g, 0, b.state === 'mirror' ? 'use' : 'attack')
      }
      tick(g, [d < 1.6 ? idle : { dx: target.x - p.x, dz: target.z - p.z }], 1 / 60)
    } else tick(g, [idle], 1 / 60)
  }
  assert.equal(g.boss, null)
  assert.ok(turns >= 3)
  assert.ok(g.boat.cleared)
  assert.equal(g.bag.grain, 18)
  assert.deepEqual(g.notes, [0, 1, 2])
  assert.equal(g.day, 2)
})
test('le canal Android sépare les rôles et ignore les événements périmés et les données de balisage', () => {
  let token
  globalThis.window = {
    TerrierAndroid: {
      openDuo(s) {
        token = s
      },
      sendDuo() {},
      closeDuo() {},
    },
  }
  try {
    const messages = [],
      errors = []
    const host = openChannel(
      true,
      '',
      (m) => messages.push(m),
      (e) => errors.push(e),
    )
    for (const run of [true, 'true', false]) {
      window.terrierDuo(
        token,
        'message',
        JSON.stringify({ type: 'input', data: { dx: 0, dz: -1, run } }),
      )
      assert.deepEqual(messages.pop(), { type: 'input', data: { dx: 0, dz: -1, run: run === true } })
    }
    const stale = token
    window.terrierDuo(token, 'message', JSON.stringify({ type: 'connected' }))
    window.terrierDuo(token, 'message', JSON.stringify({ type: 'state', game: {} }))
    assert.deepEqual(messages, [])
    window.terrierDuo(token, 'connected', '')
    window.terrierDuo(token, 'message', JSON.stringify({ type: 'action', what: 'use' }))
    assert.deepEqual(messages, [{ type: 'connected' }, { type: 'action', what: 'use' }])
    host.close()
    const guest = openChannel(
      true,
      '00001000000',
      (m) => messages.push(m),
      (e) => errors.push(e),
    )
    const g = basinReady()
    joinPartner(g)
    const packet = () => JSON.stringify({ type: 'state', game: g })
    window.terrierDuo(stale, 'message', packet())
    window.terrierDuo(token, 'message', JSON.stringify({ type: 'action', what: 'use' }))
    assert.equal(messages.length, 2)
    window.terrierDuo(token, 'message', packet())
    assert.equal(messages[2].game.bag.humus, 2)
    g.bag.wood = '<img src=x>'
    window.terrierDuo(token, 'message', packet())
    assert.deepEqual(errors, ['version'])
    guest.close()
  } finally {
    delete globalThis.window
  }
})

test('quatre sentiers franchissent la vieille lisière et mènent à un feu dès le départ', () => {
  assert.equal(regions.length, 11)
  assert.equal(worldRadius, 540)
  assert.equal(springs.length, 16)
  for (const s of springs.slice(8)) {
    assert.ok(Math.hypot(s.x, s.z) > 54)
    assert.ok(solids.every((o) => dist(o, s) > o.r + 1))
  }
  for (const v of outposts) {
    const g = createGame(),
      p = g.players[0]
    const dx = Math.sign(v.x),
      dz = Math.sign(v.z)
    Object.assign(p, { x: 52 * dx, z: 52 * dz })
    run(g, 2.7, { dx, dz, run: true })
    assert.ok(dist(p, v) < 1, v.name)
    assert.equal(interaction(g, 0)[0], 'light')
    act(g, 0, 'use')
    assert.ok(g.lights[v.id])
    assert.equal(interaction(g, 0)[0], 'returnHome')
    assert.ok(p.reach > 0)
    act(g, 0, 'use')
    assert.ok(dist(p, door) < 2)
  }
  const p = { x: 0, z: 0 }
  move(p, 620, 620)
  assert.ok(Math.abs(Math.hypot(p.x, p.z) - worldRadius) < 1e-6)
})
test('les feux partagent les gains une seule fois et le retour ne déplace que le renard qui le demande', () => {
  const g = createGame()
  joinPartner(g)
  const [a, b] = g.players
  visit(g, outposts[0])
  visit(g, outposts[0], 1)
  assert.ok(dist(b, door) < 2)
  assert.equal(dist(a, outposts[0]), 0)
  assert.deepEqual(g.bag, { wood: 3, grain: 6, fiber: 0 })
  for (const v of outposts.slice(1)) visit(g, v, v.id % 2)
  assert.deepEqual(g.lights, [true, true, true, true])
  assert.deepEqual(g.bag, { wood: 12, grain: 24, fiber: 0 })
  assert.ok(validState(g))
  const h = restoreGame(structuredClone(g))
  assert.deepEqual(h.lights, g.lights)
  g.lights[1] = 'oui'
  assert.equal(validState(g), false)
})
test('la version 0.5 conserve ses notes, sa position et ses ressources quand les feux apparaissent', () => {
  const old = basinReady()
  old.version = 4
  old.plot.ribbon = old.plot.clip = old.boat.cleared = true
  old.notes = [0, 1, 2, 3]
  old.taken[14] = 42
  delete old.lights
  for (const p of old.players) {
    delete p.hustle
    delete p.reach
  }
  const g = restoreGame(old),
    p = g.players[0]
  assert.equal(g.version, 6)
  assert.equal(g.taken[14], 42)
  assert.equal(dist(p, sites[2]), 0)
  assert.deepEqual(g.notes, [0, 1, 2, 3])
  assert.deepEqual(g.lights, [false, false, false, false])
  assert.equal(p.hustle + p.reach, 0)
  assert.ok(outposts.includes(quest(g, p)[1]))
  for (const v of outposts) visit(g, v)
  assert.ok(sites.includes(quest(g, p)[1]))
})
test('le sprint accélère progressivement les deux renards à terre et respecte les limites en charge et dans l’eau', () => {
  const g = createGame()
  joinPartner(g)
  const input = { dx: 0, dz: 1, run: true }
  tick(g, [input, input], 1 / 30)
  assert.ok(g.players.every((p) => p.speed > 1 && p.speed < 9.3))
  for (let i = 0; i < 20; i++) tick(g, [input, input], 1 / 30)
  assert.ok(g.players.every((p) => Math.abs(p.speed - 9.3) < 0.02))
  g.button.held = [0]
  Object.assign(g.players[1], { x: 21, z: 11 })
  for (let i = 0; i < 20; i++) tick(g, [input, input], 1 / 30)
  assert.ok(Math.abs(g.players[0].speed - 2.1) < 0.02)
  assert.ok(Math.abs(g.players[1].speed - 2.4) < 0.02)
  run(g, 0.5)
  assert.equal(g.players[0].hustle, 0)
})
test('le vent des quatre feux accélère la samare et la pince reste accessible', () => {
  const g = secondChapter(),
    p = g.players[0]
  g.lights.fill(true)
  g.plot.ribbon = true
  Object.assign(p, launchFlower)
  act(g, 0, 'jump')
  run(g, 0.7)
  assert.ok(Math.abs(p.speed - 11) < 0.1)
  run(g, 1.5)
  assert.ok(g.plot.clip)
})
test('les articulations des intrus, des insectes et des nouveaux lieux suivent le temps', () => {
  const scene = new Group(),
    glow = (group) => {
      const sprite = new Group()
      group.add(sprite)
      return sprite
    }
  const g = createGame(),
    p = g.players[0]
  const landscape = outerGarden(scene, glow),
    life = wildlife(scene, glow)
  for (const spider of [true, false]) {
    const body = critter(spider).clone()
    scene.add(body)
    assert.equal(body.children.length, spider ? 8 : 2)
    poseCritter(body, spider, 0, 0)
    const start = body.children[0].quaternion.clone()
    poseCritter(body, spider, 0.4, 1)
    assert.ok(!body.children[0].quaternion.equals(start))
  }
  for (const v of outposts) {
    visit(g, v)
    landscape(g, p, 0)
    life(g, p, 0, 0)
    const site = scene.children[2 * v.id]
    assert.ok(site.visible)
    const before = site.children.map((n) => n.quaternion.clone())
    landscape(g, p, 0.42)
    life(g, p, 0.42, 1)
    if (v.id !== 1) assert.ok(site.children.some((n, i) => !n.quaternion.equals(before[i])))
    scene.updateMatrixWorld(true)
    scene.traverse((n) => assert.ok(n.matrixWorld.elements.every(Number.isFinite)))
  }
})

test('le rendu invité lisse le déplacement, prend le virage court et applique le retour instantanément', () => {
  const a = createGame()
  joinPartner(a)
  const b = structuredClone(a)
  Object.assign(a.players[0], { x: 1, angle: 3.1 })
  Object.assign(b.players[0], { x: 2, angle: -3.1, dash: 0.83, steps: 2 })
  Object.assign(a.players[1], outposts[3])
  Object.assign(b.players[1], door)
  const frame = interpolateDuo(a, b, 0.5)
  assert.equal(frame.players[0].x, 1.5)
  assert.ok(Math.abs(frame.players[0].angle - Math.PI) < 1e-5)
  assert.equal(frame.players[0].dash, 0.83)
  assert.equal(frame.players[0].steps, 1)
  assert.equal(dist(frame.players[1], door), 0)
  assert.equal(b.players[0].x, 2)
  assert.equal(interpolateDuo(a, b, 1.1), b)
})

test('un feu reste accessible pendant le siège et respecte le transport, le vol et les duels', () => {
  const g = secondChapter(),
    p = g.players[0]
  visit(g, outposts[3])
  g.button.held = [0]
  assert.equal(interaction(g, 0)[0], 'drop')
  g.button.held = []
  p.y = 1
  assert.equal(interaction(g, 0)[0], 'jump')
  p.y = 0
  g.boss = { state: 'windup' }
  assert.notEqual(interaction(g, 0)[0], 'returnHome')
  g.boss = null
  g.time = 730
  assert.equal(interaction(g, 0)[0], 'returnHome')
  act(g, 0, 'use')
  assert.ok(dist(p, door) < 1)
  assert.equal(g.time, 730)
})
test('les ressources et les seize décollages restent hors des obstacles', () => {
  for (const item of [...loot, ...springs]) assert.ok(solids.every((o) => dist(o, item) >= o.r + 0.36))
  for (const point of springs) {
    const g = secondChapter(),
      p = g.players[0]
    Object.assign(p, point)
    act(g, 0, 'jump')
    run(g, 0.3)
    assert.ok(p.glide && p.y > 3)
  }
})
test('les insectes battent des ailes le jour et les lucioles prennent le relais la nuit', () => {
  const scene = new Group(),
    g = createGame(),
    p = g.players[0]
  const lights = []
  const update = wildlife(scene, (parent) => {
    const glow = new Group()
    lights.push(glow)
    parent.add(glow)
    return glow
  })
  update(g, p, 0, 0)
  const insect = scene.children.find((n) => n.visible && n.children.length === 2)
  assert.ok(insect)
  const wing = insect.children[0].rotation.z
  const start = insect.position.clone()
  update(g, p, 0.1, 0)
  assert.ok(start.distanceTo(insect.position) > 0.01)
  assert.notEqual(wing, insect.children[0].rotation.z)
  assert.ok(lights.every((n) => !n.visible))
  update(g, p, 0.2, 1)
  assert.equal(insect.visible, false)
  assert.ok(lights.some((n) => n.visible))
})
