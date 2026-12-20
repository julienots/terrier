import {
  door,
  sites,
  stock,
  loot,
  dist,
  clamp,
  isNear,
  isNight,
  nearest,
  interaction,
  canBuild,
  plans,
  move,
  lake,
} from './world.js'
function player(x) {
  return {
    x,
    z: 9,
    angle: Math.PI,
    hp: 100,
    speed: 0,
    y: 0,
    vy: 0,
    cool: 0,
    dash: 0,
    hit: 0,
    inv: 0,
    down: 0,
    steps: 0,
  }
}
export function createGame() {
  return {
    version: 1,
    players: [player(0), player(-1.6)],
    duo: false,
    day: 1,
    time: 0,
    hp: 300,
    wall: 0,
    bag: { wood: 0, fiber: 0, grain: 0 },
    built: {},
    button: { x: 11, z: 5, home: false, held: [] },
    taken: {},
    notes: [],
    enemies: [],
    nextEnemy: 1,
    wave: 0,
    shot: 0,
    worker: 0,
    wins: 0,
    ping: null,
    arrows: [],
    last: null,
    signal: 0,
  }
}
export const idle = { dx: 0, dz: 0 }
export function notify(g, msg, tone = 0) {
  g.signal++
  g.last = { msg, tone }
}
export function unplug(g) {
  g.duo = false
  g.button.held = g.button.held.filter((id) => id !== 1)
}
function aim(p, target) {
  p.angle = Math.atan2(target.x - p.x, target.z - p.z)
}
function damage(g, e, v) {
  e.hp -= v
  e.flash = 0.2
  if (e.hp <= 0) {
    g.enemies.splice(g.enemies.indexOf(e), 1)
    g.bag.grain++
  }
}
function shoot(g, p, target, v) {
  g.bag.grain--
  g.arrows.push({ x: p.x, z: p.z, tx: target.x, tz: target.z, t: 0.24, high: p.high })
  damage(g, target, v)
}
export function act(g, id, what) {
  const p = g.players[id]
  if (!p || (id && !g.duo) || p.down > 0 || typeof what !== 'string') return
  if (what === 'attack') {
    if (p.cool > 0 || g.button.held.includes(id)) return
    p.cool = 0.45
    p.hit = 0.32
    const e = nearest(p, g.enemies)
    if (e && isNear(p, e, 2.85)) {
      aim(p, e)
      damage(g, e, g.notes.length === 7 ? 24 : 12)
    } else if (e && isNear(p, e, 16) && g.bag.grain) {
      aim(p, e)
      shoot(g, p, e, 16)
    }
  } else if (what === 'dodge' && p.dash === 0 && !g.button.held.includes(id)) {
    p.dash = 0.85
    p.inv = 0.45
  } else if (what === 'jump' && p.y === 0 && !g.button.held.includes(id)) {
    p.vy = 6.6
  } else if (what === 'ping') {
    g.ping = { x: p.x, z: p.z, t: 12 }
    notify(g, (id ? 'Brume' : 'Sureau') + ' t’appelle', 660)
  } else if (what === 'use') {
    const [key, , k] = interaction(g, id)
    if (key === 'jump') act(g, id, key)
    if (key === 'carry') {
      g.button.held.push(id)
      notify(
        g,
        g.button.held.length === 2 ? 'À deux, on va plus vite !' : 'Rejoins la porte de la souche',
        392,
      )
    }
    if (key === 'drop') {
      g.button.held = g.button.held.filter((i) => i !== id)
      if (isNear(p, door, 3)) deliver(g)
    }
    if (key === 'note') {
      g.notes.push(k)
      notify(
        g,
        g.notes.length === 7
          ? 'Sept notes ! Dégâts doublés au contact'
          : sites[k].name + '  ·  ' + g.notes.length + '/7',
        sites[k].tone,
      )
    }
    if (key === 'gather') {
      const type = loot[k].type,
        [label, amount] = stock[type]
      g.taken[k] = 90
      g.bag[type] += amount
      notify(g, '+ ' + amount + '  ' + label, 550)
    }
  } else if (what === 'night' && !id && isNear(p, door, 3) && !isNight(g)) {
    g.time = 720
  } else if (what.startsWith('build:') && isNear(p, door, 3)) {
    const key = what.slice(6)
    if (canBuild(g, key)) return
    const plan = plans.find((pl) => pl.id === key)
    for (const [key, n] of Object.entries(plan.price)) g.bag[key] -= n
    if (key === 'repair') {
      g.hp = Math.min(300, g.hp + 50)
      if (g.built.wall) g.wall = Math.min(120, g.wall + 50)
    } else g.built[key] = true
    if (key === 'wall') g.wall = 120
    notify(g, key === 'repair' ? 'Réparation terminée' : plan.name + ' en place !', 784)
  }
}
function deliver(g) {
  g.button = { ...door, held: [], home: true }
  notify(g, 'Bouton livré à la souche', 659)
}
function wave(g) {
  const n = g.wave === 0 ? 2 : 3
  for (let i = 0; i < n + Number(g.duo); i++) {
    const spider = i >= n || (g.wave === 1 && i < 2)
    const hp = spider ? 36 : 48
    const x = door.x + Math.sin((i - 1) * 0.92) * 10
    g.enemies.push({
      id: g.nextEnemy++,
      x,
      z: door.z + 12 + i,
      angle: Math.PI,
      spider,
      hp,
      max: hp,
      cool: 0,
      flash: 0,
    })
  }
  notify(g, 'Siège  ·  Vague ' + ++g.wave + ' sur 2', 165)
}
function dawn(g) {
  const won = g.hp > 0
  if (won) {
    g.wins++
    g.bag.wood += 4
  }
  g.hp = won ? Math.min(300, g.hp + 75) : 150
  g.players.forEach((p) => {
    p.hp = 100
    p.down = 0
  })
  g.enemies = []
  g.wave = 0
  g.time = 0
  g.day++
  g.taken = {}
  notify(g, won ? 'Souche sauvée !  +4 bois' : 'La souche repousse à l’aube', won ? 880 : 147)
}
export function tick(g, inputs, dt) {
  const players = g.players.slice(0, g.duo ? 2 : 1)
  g.time += dt
  if (g.ping && (g.ping.t -= dt) <= 0) g.ping = null
  for (const key in g.taken) if ((g.taken[key] -= dt) <= 0) delete g.taken[key]
  for (const [id, p] of players.entries()) {
    for (const k of ['cool', 'dash', 'inv', 'hit', 'down']) p[k] = Math.max(0, p[k] - dt)
    if (!p.hp) {
      p.speed = 0
      if (p.down === 0) Object.assign(p, player(door.x + id), { z: door.z + 1, inv: 3 })
      continue
    }
    const input = inputs[id] || idle
    let dx = clamp(Number(input.dx) || 0, -1, 1),
      dz = clamp(Number(input.dz) || 0, -1, 1)
    const mag = Math.hypot(dx, dz)
    const carriers = g.button.held,
      hauling = carriers.includes(id)
    if (mag > 0.05 && p.hit < 0.15) p.angle = Math.atan2(dx, dz)
    const oldX = p.x,
      oldZ = p.z
    const speed = hauling ? (carriers.length === 2 ? 4 : 2.1) : lake(p.x, p.z) < 8 ? 2.4 : 5.7
    if (p.dash > 0.63) move(p, Math.sin(p.angle) * dt * 13, Math.cos(p.angle) * dt * 13)
    else move(p, (dx * dt * speed) / Math.max(1, mag), (dz * dt * speed) / Math.max(1, mag))
    if (hauling && carriers.length === 2 && dist(p, players[1 - id]) > 2.8) {
      p.x = oldX
      p.z = oldZ
    }
    p.speed = Math.hypot(p.x - oldX, p.z - oldZ) / dt
    p.steps += p.speed * dt * 2.7
    p.vy -= 17 * dt
    p.y = Math.max(0, p.y + p.vy * dt)
    if (p.y === 0) p.vy = 0
  }
  const b = g.button
  if (b.held.length) {
    const p = players[b.held[0]],
      other = players[b.held[1]]
    b.x = other ? (p.x + other.x) / 2 : p.x + Math.sin(p.angle) * 1.25
    b.z = other ? (p.z + other.z) / 2 : p.z + Math.cos(p.angle) * 1.25
    if (isNear(p, door, 2.7)) deliver(g)
  }
  if (g.built.lift && (g.worker += dt) > 20) {
    g.bag.grain += 3
    g.worker = 0
  }
  g.arrows = g.arrows.filter((a) => (a.t -= dt) > 0)
  if (!isNight(g)) return
  if (!g.wave || (g.wave === 1 && g.time >= 741)) wave(g)
  g.shot = Math.max(0, g.shot - dt)
  if (g.built.turret && g.bag.grain && g.shot === 0) {
    const from = { x: -0.55, z: 2.8, high: true }
    const e = nearest(from, g.enemies)
    if (e && isNear(from, e, 10)) {
      shoot(g, from, e, 14)
      g.shot = 2
    }
  }
  for (const e of g.enemies) {
    e.cool -= dt
    e.flash = Math.max(e.flash - dt, 0)
    const p = nearest(e, players, (v) => v.hp > 0 && !v.inv)
    const chase = p && isNear(e, p, 4)
    const target = chase ? p : g.wall ? { x: -3, z: 5.5 } : door
    aim(e, target)
    if (!isNear(e, target, 1.35)) {
      const step = dt * (e.spider ? 2.7 : 1.55)
      e.x += Math.sin(e.angle) * step
      e.z += Math.cos(e.angle) * step
    } else if (e.cool <= 0) {
      e.cool = e.spider ? 1.5 : 2
      const val = e.spider ? 12 : 8
      if (chase) {
        p.hp = Math.max(0, p.hp - val)
        p.inv = 0.65
        if (!p.hp) {
          p.down = 4
          b.held = b.held.filter((id) => g.players[id] !== p)
        }
      } else if (g.wall) g.wall = Math.max(0, g.wall - val)
      else g.hp = Math.max(0, g.hp - val)
    }
  }
  if (!g.hp || g.time >= 960 || (g.wave === 2 && !g.enemies.length)) dawn(g)
}
