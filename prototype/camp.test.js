// The camp: building, workshops, crew, sieges, two players. Only the orders a player really has.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, restoreGame, act, tick, joinPartner, idle } from './src/game.js'
import { validState } from './src/duo.js'
import { home, door, dist, loot, isNight, sites } from './src/world.js'
import { camps } from './src/saga.js'
import { atHome, busy, cap, count, guardMax, hands, heartMax, lack, lanes, load, mustered, packRoom, ready, reachOf, refusal, solidity, best, canPlace } from './src/base.js'
import { kinds, price, heartPrice, heartNights, heartGift, goods, gear, gearPrice, perks, beasts, ceiling, rare, crafts, troops, radius } from './src/plans.js'
import { campaign } from './campbot.js'

const run = (g, seconds, inputs = [idle, idle]) => {
  for (let i = 0; i < seconds * 30; i++) tick(g, inputs, 1 / 30)
}
const rich = (g, n = 9000) => Object.keys(goods).forEach((k) => (g.bag[k] = n))
function camp(heart = 1) {
  const g = createGame()
  g.base.seed = 7
  g.base.heart = heart
  g.hp = heartMax(g)
  Object.assign(g.players[0], door)
  Object.assign(g.players[1], { x: door.x + 1.5, z: door.z })
  rich(g)
  return g
}
// First free place on growing rings, on the side asked for.
function put(g, k, side = 0, from = 5.6) {
  for (let i = 0; i < 400; i++) {
    const a = side + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.21,
      r = from + Math.floor(i / 29) * 1.7
    const x = home.x + Math.sin(a) * r,
      z = home.z + Math.cos(a) * r
    if (refusal(g, k, x, z, a)) continue
    act(g, 0, `put:${k}:${Math.round(x * 10)}:${Math.round(z * 10)}:${Math.round(a * 100)}`)
    return g.base.items[g.base.items.length - 1]
  }
  assert.fail('Aucune place pour ' + k)
}
const finish = (g) => g.base.items.forEach((v) => ((v.b = 0), (v.h = solidity(g, v))))
function fortress(heart, l = heart) {
  const g = camp(heart),
    side = lanes(g)[0]
  put(g, 'bench', side + 3)
  for (const k of ['turret', 'sling', 'lens', 'lamp']) while (!canPlace(g, k)) put(g, k, side, 5.4)
  while (!canPlace(g, 'wall')) put(g, 'wall', side, 8.2)
  for (const v of g.base.items) v.l = l
  finish(g)
  g.base.rev++
  return g
}

test('premier jour : ramasser, rapporter, bâtir', () => {
  const g = createGame(),
    p = g.players[0]
  Object.assign(p, { x: 60, z: 60 })
  const near = loot.filter((v) => v.type === 'wood' && dist(v, home) > 25).slice(0, 3)
  for (const v of near) {
    Object.assign(p, { x: v.x, z: v.z })
    act(g, 0, 'use')
  }
  assert.ok(p.pack.wood >= 12)
  assert.equal(g.bag.wood, 0)
  const carried = p.pack.wood
  Object.assign(p, door)
  tick(g, [idle, idle], 1 / 30)
  assert.equal(load(p), 0)
  assert.equal(g.bag.wood, carried)
  g.bag.fiber = 10
  put(g, 'bench', 3)
  assert.equal(g.bag.wood, carried - 8)
  assert.equal(g.bag.fiber, 6)
  assert.ok(!ready(g.base.items[0]))
  run(g, 9)
  assert.ok(ready(g.base.items[0]))
})
test('le sac a une limite, une chute en laisse la moitié sur place', () => {
  const g = createGame(),
    p = g.players[0]
  Object.assign(p, { x: 70, z: 70 })
  p.pack = { wood: packRoom(g) }
  const log = loot.find((v) => v.type === 'fiber' && dist(v, home) > 40)
  Object.assign(p, { x: log.x, z: log.z })
  act(g, 0, 'use')
  assert.equal(load(p), packRoom(g))
  const all = load(p)
  p.hp = 0
  tick(g, [idle, idle], 1 / 30)
  assert.equal(g.base.drops.length, 1)
  assert.equal(g.base.drops[0].b.wood + (p.pack.wood || 0) + g.bag.wood, all)
})
test('une pièce refuse les mauvaises places et ne coûte alors rien', () => {
  const g = camp(1)
  const before = { ...g.bag }
  const order = (k, x, z) => act(g, 0, `put:${k}:${Math.round(x * 10)}:${Math.round(z * 10)}:0`)
  order('wall', home.x + 6, home.z)
  assert.equal(g.base.items.length, 0, 'un établi est exigé')
  order('bench', home.x + 1, home.z)
  order('bench', door.x, door.z)
  order('bench', home.x + 40, home.z)
  order('forge', home.x + 6, home.z)
  order('nimporte', home.x + 6, home.z)
  act(g, 0, 'put:bench:NaN:1:2')
  act(g, 0, 'put:__proto__:60:0:0')
  assert.equal(g.base.items.length, 0)
  assert.deepEqual(g.bag, before)
  const v = put(g, 'bench', 3)
  order('wall', v.x, v.z)
  assert.equal(g.base.items.length, 1)
  Object.assign(g.players[0], { x: 80, z: 80 })
  act(g, 0, 'scrap:' + v.i)
  assert.equal(g.base.items.length, 1, 'rien ne se démonte de loin')
})
test('déplacer, améliorer, réparer et démonter une pièce', () => {
  const g = camp(3)
  const v = put(g, 'bench', 3)
  finish(g)
  act(g, 0, 'raise:' + v.i)
  assert.equal(v.l, 2)
  act(g, 0, 'raise:' + v.i)
  assert.equal(v.l, 2, 'un chantier à la fois')
  finish(g)
  act(g, 0, 'raise:' + v.i)
  finish(g)
  act(g, 0, 'raise:' + v.i)
  assert.equal(v.l, 3, 'le niveau suit celui du Cœur')
  v.h = 1
  const wood = g.bag.wood
  act(g, 0, 'mend:' + v.i)
  assert.equal(v.h, solidity(g, v))
  assert.ok(g.bag.wood < wood)
  const spot = put(g, 'wall', 1)
  const at = { x: spot.x, z: spot.z }
  act(g, 0, 'scrap:' + spot.i)
  act(g, 0, `shift:${v.i}:${Math.round(at.x * 10)}:${Math.round(at.z * 10)}:50`)
  if (!refusal(g, 'bench', at.x, at.z, 0.5, v.i)) assert.ok(dist(v, at) < 0.08)
  const w = g.bag.wood
  g.bag.wood = 0
  act(g, 0, 'scrap:' + v.i)
  assert.equal(g.base.items.length, 0)
  assert.ok(g.bag.wood > 0 && w > 0)
})
test('la dépense est unique et les deux renards ont les mêmes droits', () => {
  const g = camp(1)
  joinPartner(g)
  Object.assign(g.players[1], door)
  Object.assign(g.bag, { wood: 45, fiber: 30 })
  g.wins = 1
  act(g, 1, 'heart')
  act(g, 0, 'heart')
  assert.equal(g.base.heart, 2)
  assert.deepEqual([g.bag.wood, g.bag.fiber], [5, 6])
  Object.assign(g.bag, { wood: 8, fiber: 4 })
  const a = home.x - 7,
    order = `put:bench:${Math.round(a * 10)}:${Math.round((home.z + 3) * 10)}:0`
  act(g, 1, order)
  act(g, 0, order)
  assert.equal(count(g, 'bench'), 1)
  assert.equal(g.bag.wood, 0)
})
test('chaque palier du Cœur ouvre quelque chose et reste payable', () => {
  let last = 0
  for (let h = 2; h <= 60; h++) {
    assert.ok(heartGift(h).length, String(h))
    assert.ok(heartNights(h) >= heartNights(h - 1))
    const cost = heartPrice(h),
      g = camp(h - 1)
    // The stores of the previous level must be able to hold the price of the next one.
    const stores = Math.max(1, kinds.store.max(h - 1))
    for (let i = 0; i < stores; i++) g.base.items.push({ i: i + 1, k: 'store', x: 0, z: 0, a: 0, l: h - 1, h: 1, b: 0 })
    for (const [k, n] of Object.entries(cost)) {
      assert.ok(goods[k], k)
      assert.ok(n <= cap(g), `Cœur ${h} : ${n} ${k} pour un plafond de ${cap(g)}`)
    }
    assert.ok(cost.wood > last)
    last = cost.wood
  }
})
test('toute matière demandée a une source', () => {
  const found = new Set([...loot.map((v) => v.type), ...Object.values(crafts).map((c) => c.to[0]), 'thorn', 'shard'])
  const asked = new Set()
  for (const k in kinds) for (const l of [1, 5, 12, 20]) Object.keys(price(k, l)).forEach((v) => asked.add(v))
  for (const k in gear) for (const l of [2, 6, 12]) Object.keys(gearPrice(k, l)).forEach((v) => asked.add(v))
  for (let h = 2; h < 30; h++) Object.keys(heartPrice(h)).forEach((v) => asked.add(v))
  for (const k of asked) assert.ok(found.has(k), k)
  for (const k of rare) assert.ok(loot.some((v) => v.type === k), k)
})
test('le nombre de pièces tient dans le périmètre', () => {
  const g = camp(14)
  let refused = 0
  for (const k of Object.keys(kinds).sort((a, b) => kinds[b].r - kinds[a].r))
    for (let n = 0; n < kinds[k].max(14); n++) {
      let ok = false
      for (let i = 0; i < 900 && !ok; i++) {
        const r = 5 + (radius(14) - 5.5) * Math.sqrt(i / 900),
          a = i * 2.39996
        const x = home.x + Math.sin(a) * r,
          z = home.z + Math.cos(a) * r
        if (refusal(g, k, x, z, a)) continue
        g.base.items.push({ i: g.base.next++, k, x, z, a, l: 1, h: 10, b: 0 })
        ok = true
      }
      if (!ok) refused++
    }
  assert.ok(refused < 25, refused + ' pièces sans place sur ' + (refused + g.base.items.length))
})
test('les ateliers transforment, s’arrêtent au plafond et obéissent à l’interrupteur', () => {
  const g = camp(4)
  for (const k of ['bench', 'plot', 'mush', 'aphid', 'hive']) put(g, k, 2)
  finish(g)
  Object.assign(g.bag, { fiber: 200, humus: 60, honey: 40, rope: 0, wax: 0, shroom: 0, grain: 0 })
  run(g, 130)
  for (const k of ['rope', 'wax', 'shroom', 'grain']) assert.ok(g.bag[k] > 0, k)
  const bench = g.base.items[0]
  act(g, 0, 'power:' + bench.i)
  const rope = g.bag.rope
  run(g, 40)
  assert.equal(g.bag.rope, rope)
  act(g, 0, 'power:' + bench.i)
  g.bag.rope = cap(g)
  run(g, 40)
  assert.equal(g.bag.rope, cap(g))
})
test('les porteurs ramassent le jour, réparent, et ne dépassent jamais les places', () => {
  const g = camp(3)
  put(g, 'bench', 3)
  put(g, 'nest', 2)
  finish(g)
  for (let i = 0; i < 9; i++) act(g, 0, 'job:wood:1')
  assert.equal(busy(g), hands(g))
  act(g, 0, 'job:petal:1')
  assert.ok(!g.base.jobs.petal, 'une terre inconnue ne donne rien')
  g.bag.wood = 0
  run(g, 60)
  assert.ok(g.bag.wood > 5)
  act(g, 0, 'job:wood:-1')
  act(g, 0, 'job:mend:1')
  const v = g.base.items[0]
  v.h = 10
  run(g, 20)
  assert.ok(v.h > 15)
})
test('la garnison se recrute, suit, tient un fanion et guérit à l’aube', () => {
  const g = camp(4)
  put(g, 'bench', 3)
  put(g, 'barrack', 2)
  finish(g)
  for (const k of Object.keys(troops)) act(g, 0, 'hire:' + k)
  assert.equal(g.base.guards.length, 2)
  act(g, 0, 'escort')
  Object.assign(g.players[0], { x: door.x + 3, z: door.z + 5 })
  run(g, 5)
  assert.ok(g.base.guards.every((t) => dist(t, g.players[0]) < 6))
  act(g, 0, 'rally')
  assert.equal(g.base.follow, -1)
  g.base.guards[0].hp = 0
  act(g, 0, 'night')
  run(g, 2)
  g.hp = 0
  run(g, 1)
  assert.ok(g.base.guards.every((t) => t.hp === guardMax(g, t)))
  act(g, 0, 'fire:' + g.base.guards[0].i)
  assert.equal(g.base.guards.length, 1)
})
test('une nuit défendue se gagne, durcit la suivante et sème des épines', () => {
  const g = fortress(3)
  g.base.threat = 4
  g.bag.thorn = 0
  act(g, 0, 'night')
  assert.ok(isNight(g))
  let most = 0
  for (let i = 0; i < 30 * 260 && g.day === 1; i++) {
    tick(g, [idle, idle], 1 / 30)
    if (i % 12 === 0) act(g, 0, 'attack')
    g.players[0].hp = Math.max(g.players[0].hp, 40)
    most = Math.max(most, mustered(g))
  }
  assert.equal(g.day, 2)
  assert.equal(g.wins, 1)
  assert.equal(g.base.threat, 5)
  assert.ok(most > 2 && g.bag.thorn > 0)
  assert.equal(mustered(g), 0)
})
test('une nuit perdue coûte sans rien effacer, puis laisse souffler', () => {
  const g = fortress(3)
  g.base.threat = 6
  const pieces = g.base.items.length
  Object.assign(g.bag, { wood: 100, fiber: 50, petal: 40 })
  act(g, 0, 'night')
  run(g, 3)
  g.hp = 0
  run(g, 1)
  assert.equal(g.day, 2)
  assert.equal(g.wins, 0)
  assert.equal(g.base.threat, 4)
  assert.deepEqual([g.bag.wood, g.bag.fiber, g.bag.petal], [80, 40, 40])
  assert.equal(g.hp, heartMax(g) / 2)
  assert.equal(g.base.items.length, pieces)
  assert.ok(g.base.rest)
  act(g, 0, 'night')
  run(g, 60)
  assert.equal(mustered(g), 0)
})
test('la menace ne dépasse jamais le palier de la souche', () => {
  const g = camp(2)
  g.base.threat = ceiling(2)
  act(g, 0, 'night')
  g.base.waves = 0
  g.wave = 0
  for (let i = 0; i < 30 * 250 && g.day === 1; i++) {
    tick(g, [idle, idle], 1 / 30)
    g.enemies = []
    g.base.queue = ''
  }
  assert.equal(g.wins, 1)
  assert.equal(g.base.threat, ceiling(2))
})
test('la nuit rouge amène un chef qui laisse un éclat de lune', () => {
  const g = fortress(6, 8)
  g.day = 5
  g.base.threat = 10
  const shard = g.bag.shard
  act(g, 0, 'night')
  let chief = null
  for (let i = 0; i < 30 * 260 && g.day === 5; i++) {
    tick(g, [idle, idle], 1 / 30)
    chief ??= g.enemies.find((e) => e.name)
    g.hp = heartMax(g)
    if (chief && g.time > 850) for (const e of [...g.enemies]) e.hp = Math.min(e.hp, 1)
    if (i % 12 === 0) act(g, 0, 'attack')
    g.players[0].hp = 90
  }
  assert.ok(chief && beasts[chief.kind])
  assert.ok(g.bag.shard > shard)
})
test('chaque bête marche jusqu’au Cœur, par chaque côté, avec ou sans palissade', () => {
  for (const kind of Object.keys(beasts)) {
    const g = createGame()
    g.base.seed = 11
    g.base.threat = beasts[kind].from
    Object.assign(g.players[0], { x: 90, z: 90 })
    act(g, 0, 'night')
    g.time = 721
    run(g, 0.1)
    g.base.waves = 0
    for (let i = 0; i < 4; i++) {
      const a = i * 1.571 + 0.4
      g.enemies.push({ id: 100 + i, kind, spider: kind === 'spider', x: home.x + Math.sin(a) * 19, z: home.z + Math.cos(a) * 19, hp: 1e5, max: 1e5, s: 'rise', t: 0.1, cool: 0, flash: 0, angle: 0 })
    }
    const full = g.hp
    let close = new Set()
    for (let i = 0; i < 30 * 60 && close.size < 4 && g.day === 1; i++) {
      tick(g, [idle, idle], 1 / 30)
      g.hp = Math.max(g.hp, 5)
      for (const e of g.enemies) if (dist(e, home) < 5.4) close.add(e.id)
    }
    assert.ok(close.size === 4, kind + ' ' + [...close])
    run(g, 8)
    assert.ok(g.hp < full, kind)
  }
})
test('sans personne, une base bâtie tient seule et une souche nue s’éteint sans finir la partie', () => {
  const away = (g) => {
    Object.assign(g.players[0], { x: camps[7].x, z: camps[7].z })
    g.time = 719
    for (let i = 0; i < 30 * 245 && g.day === 1; i++) tick(g, [idle, idle], 1 / 30)
    return g
  }
  const strong = fortress(4)
  strong.base.threat = 6
  away(strong)
  assert.equal(strong.wins, 1)
  const bare = away(createGame())
  assert.equal(bare.day, 2)
  assert.equal(bare.hp, 160)
  assert.ok(bare.base.rest)
})
test('rentrer d’un geste au crépuscule, jamais en plein combat', () => {
  const g = camp(2),
    p = g.players[0]
  Object.assign(p, { x: 120, z: 40 })
  g.time = 300
  act(g, 0, 'recall')
  assert.ok(!atHome(g, p))
  g.time = 560
  g.enemies = [{ id: 1, x: 121, z: 41, kind: 'imp', wild: true, hp: 9, max: 9, s: 'idle', t: 0, cool: 0, angle: 0, flash: 0 }]
  act(g, 0, 'recall')
  assert.ok(!atHome(g, p))
  g.enemies = []
  act(g, 0, 'recall')
  assert.ok(atHome(g, p))
})
test('l’équipement et les savoirs changent vraiment les chiffres', () => {
  const g = camp(4)
  const v = put(g, 'bench', 3)
  v.l = 4
  finish(g)
  const room = packRoom(g)
  for (const k in gear) act(g, 0, 'forge:' + k)
  for (const k in gear) assert.equal(g.base.gear[k], 2, k)
  assert.ok(packRoom(g) > room)
  const hard = solidity(g, v)
  for (const k in perks) act(g, 0, 'learn:' + k)
  for (const k in perks) assert.equal(g.base.perks[k], 1, k)
  assert.ok(solidity(g, v) > hard)
  act(g, 0, 'learn:constructor')
  act(g, 0, 'forge:constructor')
  assert.equal(Object.keys(g.base.perks).length, Object.keys(perks).length)
})
test('la sauvegarde rend le camp à l’identique, même en plein siège', () => {
  const g = fortress(5)
  g.base.threat = 14
  act(g, 0, 'night')
  run(g, 14)
  const h = restoreGame(JSON.parse(JSON.stringify(g)))
  assert.deepEqual(h.base.items, g.base.items)
  assert.equal(h.enemies.length, g.enemies.length)
  run(h, 5)
  assert.ok(isNight(h))
  assert.ok(best(h, 'turret') === 5)
})
test('à deux, le plus grand camp voyage dans un message compact et valide', () => {
  const g = fortress(14)
  joinPartner(g)
  for (const k of Object.keys(kinds)) for (let i = 0; i < 40 && !canPlace(g, k); i++) g.base.items.push({ i: g.base.next++, k, x: -13.7 - i / 3, z: 21.3, a: 2.13, l: 14, h: 1234, b: 0 })
  for (const k of rare) g.base.jobs[k] = 1
  g.base.items.forEach((v) => (v.h = 12345))
  g.base.threat = 40
  act(g, 0, 'night')
  let widest = 0
  for (let i = 0; i < 30 * 45; i++) {
    tick(g, [idle, idle], 1 / 30)
    g.hp = heartMax(g)
    if (i % 30 === 0) {
      const text = JSON.stringify({ type: 'state', game: g })
      widest = Math.max(widest, text.length)
      assert.ok(validState(JSON.parse(text).game))
    }
  }
  assert.ok(widest < 30000, String(widest))
  const bad = JSON.parse(JSON.stringify(g))
  bad.base.items[0].k = '<b>'
  assert.equal(validState(bad), false)
})
test('à deux, un renard à terre se relève grâce à l’autre et le départ de l’invité ne casse rien', () => {
  const g = fortress(4)
  joinPartner(g)
  const [a, b] = g.players
  Object.assign(b, { x: door.x + 2, z: door.z + 3, hp: 0, down: 12, pack: { wood: 6 } })
  Object.assign(a, { x: b.x + 9, z: b.z })
  run(g, 1)
  assert.equal(b.hp, 0)
  Object.assign(a, { x: b.x + 1, z: b.z })
  run(g, 2.2)
  assert.ok(b.hp > 40)
  g.base.follow = 1
  act(g, 0, 'night')
  run(g, 12)
  assert.ok(mustered(g) > 0)
  const h = restoreGame(JSON.parse(JSON.stringify(g)))
  assert.equal(h.duo, false)
  run(h, 5)
  assert.equal(h.base.items.length, g.base.items.length)
})
test('un joueur ordinaire fait grandir la souche pendant des jours sans impasse', () => {
  const { g, log } = campaign({ days: 12 })
  assert.ok(g.base.heart >= 4, 'palier ' + g.base.heart)
  assert.ok(g.base.heart <= 7, 'la croissance reste lente : ' + g.base.heart)
  assert.ok(log.filter((v) => v.lost).length <= 4)
  assert.ok(sites.length && lack(g, {}).length === 0)
})
