import {
  newGuardian,
  newWeaver,
  newHornet,
  reflect,
  cutThread,
  resizeGuardian,
  advanceGuardian,
  protectedByShell,
  hitGuardian,
} from './guardian.js'
import {
  door,
  outposts,
  mooring,
  isSpring,
  launchFlower,
  clip,
  fullyOpen,
  floor,
  sites,
  stock,
  loot,
  dist,
  clamp,
  isNear,
  isNight,
  nearest,
  yard,
  treasures,
  move,
  lake,
  soak,
} from './world.js'
import {
  newSaga,
  mergeSaga,
  advanceSaga,
  targets,
  strike,
  power,
  stamina,
  canRide,
  outside,
  invite,
  useSaga,
  travel,
  refuge,
  fell,
} from './saga.js'
import { newBase, mergeBase, advanceBase, advanceSiege, nightfall, daybreak, order, pick, blade, gain, spill, shot, swift, syncYard, heartMax, packRoom, load, atHome } from './base.js'
import { heartHealth } from './plans.js'
function player(x) {
  return {
    x,
    z: 9,
    angle: Math.PI,
    hp: 100,
    speed: 0,
    y: 0,
    vy: 0,
    glide: false,
    riding: false,
    cool: 0,
    dash: 0,
    hit: 0,
    inv: 0,
    down: 0,
    steps: 0,
    hustle: 0,
    reach: 0,
    vx: 0,
    vz: 0,
    combo: 0,
    ride: false,
    calm: 0,
    pack: {},
    stow: 0,
  }
}
export function createGame() {
  return {
    version: 7,
    saga: newSaga(),
    base: newBase(),
    lights: [false, false, false, false],
    boat: {
      ...mooring,
      angle: Math.PI / 2,
      crew: [],
      released: false,
      mirror: false,
      cleared: false,
      paddling: false,
      speed: 0,
    },
    plot: { ribbon: false, clip: false, cleared: false, growth: 0 },
    valves: [false, false],
    purified: false,
    boss: null,
    players: [player(0), player(-1.6)],
    duo: false,
    day: 1,
    time: 0,
    hp: heartHealth(1),
    bag: { wood: 0, fiber: 0, grain: 12 },
    built: {},
    button: { x: 11, z: 5, home: false, held: [] },
    taken: {},
    notes: [],
    enemies: [],
    nextEnemy: 1,
    wave: 0,
    wins: 0,
    ping: null,
    arrows: [],
    last: null,
    signal: 0,
  }
}
export function restoreGame(data) {
  if (![1, 2, 3, 4, 5, 6, 7].includes(data?.version) || data.players?.length !== 2) return
  const g = { ...createGame(), ...data, version: 7, saga: mergeSaga(data.saga) }
  g.base = mergeBase(data.base, g)
  if (!data.base) g.hp = heartMax(g)
  g.hp = clamp(g.hp, 1, heartMax(g))
  if (!data.base) g.enemies = []
  for (const k of ['wall', 'shot', 'worker', 'quiet']) delete g[k]
  g.built = { heart: g.base.heart > 1, lift: !!g.built?.lift }
  // Keep the old note and home, even when upgrading an existing garden.
  g.players = g.players.map((p) => ({ ...player(p.x), ...p, pack: { ...p.pack } }))
  unplug(g)
  return g
}
export const idle = { dx: 0, dz: 0 }
export function notify(g, msg, tone = 0) {
  g.signal++
  g.last = { msg, tone }
}
export function joinPartner(g) {
  const [host, guest] = g.players
  g.duo = true
  if (!g.visited) {
    Object.assign(guest, { x: host.x, z: host.z, angle: host.angle })
    move(guest, Math.cos(host.angle) * 1.6, -Math.sin(host.angle) * 1.6)
    g.visited = true
  }
  resizeGuardian(g)
}
export function unplug(g) {
  g.duo = false
  disembark(g, 1)
  g.ping = null
  resizeGuardian(g)
  g.button.held = g.button.held.filter((id) => id !== 1)
}
function disembark(g, id) {
  const b = g.boat
  if (!b.crew.includes(id)) return
  const p = g.players[id]
  b.crew = b.crew.filter((v) => v !== id)
  b.speed = 0
  b.paddling = false
  move(p, 2 * Math.cos(b.angle), -2 * Math.sin(b.angle))
}
function navigate(g, inputs, dt) {
  const b = g.boat
  if (!b.crew.length) return
  const [pilot, mate] = b.crew
  const { dx, dz } = inputs[pilot] || idle,
    row = inputs[mate] || idle
  b.paddling = mate !== undefined && Math.hypot(row.dx, row.dz) > 0.15
  const power = Math.min(1, Math.hypot(dx, dz)) || 0
  if (power > 0.05) {
    const delta = Math.atan2(dx, dz) - b.angle
    const turn = (Math.PI * dt) / 2
    b.angle += clamp(Math.atan2(Math.sin(delta), Math.cos(delta)), -turn, turn)
  }
  b.speed += (power * (b.paddling ? 5 : 3) - b.speed) * Math.min(1, dt * 9)
  const x = Math.sin(b.angle),
    z = Math.cos(b.angle)
  b.x += x * dt * b.speed
  b.z += z * dt * b.speed
  const radius = lake(b.x, b.z)
  if (radius > 5.95) {
    b.x = 26 + ((b.x - 26) * 5.95) / radius
    b.z = 17 + ((b.z - 17) * 5.95) / radius
  }
  b.crew.forEach((v, i) => {
    const forward = i ? -0.59 : 0.59,
      side = i ? 0.44 : -0.44
    Object.assign(g.players[v], {
      x: b.x + x * forward + z * side,
      z: b.z + z * forward - x * side,
      angle: b.angle,
      speed: 0,
    })
  })
}
// The sling has its own upgrades: only the gifts of the lands are shared with the needle.
const power1 = (g) => blade(g)
function aim(p, target) {
  p.angle = Math.atan2(target.x - p.x, target.z - p.z)
}
function damage(g, e, v) {
  if (e === g.boss) {
    hitGuardian(e, v)
    if (!e.hp) endHunt(g, true)
    return
  }
  e.hp -= v
  e.flash = 0.2
  if (e.hp <= 0) {
    g.enemies.splice(g.enemies.indexOf(e), 1)
    fell(g, e)
  }
}
function land(g, target, v) {
  if (target.girth) strike(g, target, v)
  else damage(g, target, v)
}
function shoot(g, p, target, v) {
  // Two shots for one seed.
  p.half = !p.half
  if (p.half) p.pack?.grain > 0 ? p.pack.grain-- : g.bag.grain--
  g.arrows.push({ x: p.x, z: p.z, tx: target.x, tz: target.z, t: 0.24, high: p.high })
  land(g, target, v)
}
export function act(g, id, what) {
  const p = g.players[id]
  if (!p || (id && !g.duo) || p.down > 0 || typeof what !== 'string') return
  if (g.boat.crew.includes(id) && (what === 'jump' || what === 'dodge')) return
  if (what === 'attack') {
    if (p.cool > 0 || g.button.held.includes(id) || p.ride) return
    // Three linked cuts. The last one lands harder and throws small foes back.
    p.combo = p.calmHit > 0 ? ((p.combo || 0) + 1) % 3 : 0
    p.calmHit = 0.95
    p.cool = 0.45
    p.hit = 0.32
    const far = outside(p)
    const gap = (o) => dist(p, o) - (o.girth || 0) - (o.wide || 0)
    let e = g.boss || nearest(p, g.enemies)
    if (far) for (const o of targets(g)) if (!e || gap(o) < gap(e)) e = o
    if (g.boss && protectedByShell(g.boss)) return
    const might = power(g),
      finish = p.combo === 2 && !g.boss ? 1.7 : 1,
      ammo = g.bag.grain > 0 || p.pack?.grain > 0
    if (e && gap(e) <= 2.85 && !(e.kind === 'hornet' && e.y > 1.4)) {
      aim(p, e)
      land(g, e, (g.notes.length === 7 ? 24 : 12) * might * finish)
      if (!e.girth && e.s && e.hp > 0) e.grudge = 3
      if (!e.girth && e.s && !e.big && e.kind !== 'brute' && e.kind !== 'pede' && e.hp > 0) {
        const a = p.angle,
          k = finish > 1 ? 1.7 : 0.45
        move(e, Math.sin(a) * k, Math.cos(a) * k)
        if (finish > 1 || e.kind === 'imp') Object.assign(e, { s: 'stun', t: finish > 1 ? 0.75 : 0.3 })
      }
    } else if (e && gap(e) <= 16 && ammo && !(e.girth && e.root === undefined && !e.open && e.sealed)) {
      aim(p, e)
      shoot(g, p, e, (15 * shot(g) * might) / power1(g))
    }
  } else if (what === 'dodge' && p.dash === 0 && !g.button.held.includes(id)) {
    if (
      g.boss &&
      (g.boss.state === 'windup' ||
        g.boss.state === 'charge' ||
        g.boss.state === 'leap' ||
        g.boss.state === 'dive') &&
      p.speed < 0.05
    )
      p.angle = g.boss.angle + ((id ? -1 : 1) * Math.PI) / 2
    p.dash = 0.85
    p.inv = 0.45
  } else if (what === 'jump' && !g.button.held.includes(id)) {
    if (p.y === 0) {
      const launch = isSpring(p) && (g.built.heart || outside(p))
      p.vy = launch ? 16.5 : g.saga.freed[4] ? 9.4 : 6.6
      p.glide = !!launch && !!g.built.heart
      if (p.ride && !launch) p.vy = 8.6
      if (launch) p.ride = false
      p.riding =
        !!launch && g.plot.ribbon && !g.plot.clip && !isNight(g) && isNear(p, launchFlower, 1.66)
      if (p.riding) aim(p, clip)
    } else if (g.built.heart) {
      p.glide = !p.glide
      p.riding = false
    }
  } else if (
    what === 'weave' &&
    !id &&
    !isNight(g) &&
    g.built.heart &&
    g.plot.clip &&
    !g.plot.cleared &&
    isNear(p, sites[1]) &&
    !g.button.held.length &&
    !p.y
  ) {
    g.time = 720
    g.boss = newWeaver()
    aim(p, g.boss)
    resizeGuardian(g)
    notify(g, 'Sors du cercle avant le bond !', 196)
  } else if (
    what === 'summon' &&
    !id &&
    !isNight(g) &&
    !g.purified &&
    fullyOpen(g) &&
    isNear(p, sites[0]) &&
    !g.button.held.length
  ) {
    g.time = 720
    g.boss = newGuardian()
    resizeGuardian(g)
    notify(g, 'Attire sa charge contre le dé !', 196)
  } else if (
    what === 'buzz' &&
    !id &&
    !isNight(g) &&
    g.plot.cleared &&
    g.boat.mirror &&
    !g.boat.cleared &&
    !g.button.held.length &&
    isNear(p, sites[2]) &&
    !p.y
  ) {
    g.time = 720
    g.boss = newHornet()
    resizeGuardian(g)
    aim(p, g.boss)
    notify(g, 'Esquive trois piqués, puis tourne le miroir !', 220)
  } else if (what === 'ride') {
    if (p.ride) p.ride = false
    else if (canRide(g) && !p.y && !g.button.held.includes(id) && !g.boat.crew.includes(id) && !g.boss && !g.saga.fight && !soak(p.x, p.z)) {
      p.ride = true
      p.dash = 0
    }
  } else if (what.startsWith('travel:')) {
    travel(g, id, Number(what.slice(7)))
  } else if (what === 'ping') {
    g.ping = { x: p.x, z: p.z, t: 12, id }
    notify(g, (id ? 'Brume' : 'Sureau') + ' t’appelle', 660)
  } else if (what === 'use') {
    const [key, , k] = invite(g, id)
    if (
      [
        'gather',
        'light',
        'handle',
        'ribbon',
        'cut',
        'mirror',
        'reflect',
        'valve',
        'note',
        'carry',
        'kindle',
        'sluice',
      ].includes(key)
    )
      p.reach = 0.46
    useSaga(g, id, key, k)
    if (key === 'light') {
      g.lights[k] = true
      gain(g, 'grain', 12)
      gain(g, 'wood', 12)
      notify(
        g,
        g.lights.every(Boolean)
          ? 'Quatre feux ! Vol en samare accéléré'
          : outposts[k].label + ' · +12 bois · +12 graines · ' + g.lights.filter(Boolean).length + '/4',
        784,
      )
    }
    if (key === 'returnHome') {
      Object.assign(p, {
        x: door.x + id,
        z: door.z + 0.72,
        angle: Math.PI,
        speed: 0,
        vx: 0,
        vz: 0,
        hustle: 0,
        dash: 0,
      })
      notify(g, (id ? 'Brume' : 'Sureau') + ' rejoint la souche', 587)
    }
    if (key === 'jump') act(g, id, key)
    const boat = g.boat
    if (key === 'handle') {
      boat.released = true
      notify(g, 'Radeau détaché ! Monte à bord.', 659)
    }
    if (key === 'recall') {
      Object.assign(boat, mooring, { angle: Math.PI / 2 })
      notify(g, 'Radeau au ponton', 392)
    }
    if (key === 'boat') {
      boat.crew.push(id)
      p.dash = 0
      p.hustle = 0
      navigate(g, [], 0)
      notify(
        g,
        id === boat.crew[0]
          ? 'Pilote · Dirige la feuille au joystick'
          : 'À deux ! Le passager rame au joystick.',
        587,
      )
    }
    if (key === 'land') {
      disembark(g, id)
      notify(g, boat.crew.length ? 'Le renard à bord prend la barre.' : 'À pied !', 330)
    }
    if (key === 'mirror') {
      boat.mirror = true
      notify(g, 'Miroir récupéré ! Rejoins la soucoupe au sud.', 880)
    }
    if (key === 'reflect') {
      reflect(g.boss)
      notify(g, 'Ébloui ! Frappe maintenant.', 880)
    }
    if (key === 'ribbon') {
      g.plot.ribbon = true
      notify(g, 'Décolle sur la fleur orange et lâche le joystick.', 660)
    }
    if (key === 'cut') {
      const falling = cutThread(g.boss, k)
      notify(g, falling ? 'La Fileuse tombe !' : 'Encore un fil à couper', falling ? 784 : 523)
    }
    if (key === 'valve') {
      g.valves[k] = true
      notify(g, fullyOpen(g) ? 'Eau rétablie ! Sonne le dé.' : 'Première vanne ouverte  ·  1/2', 523)
    }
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
      const type = loot[k].type
      if (!atHome(g, p) && load(p) >= packRoom(g)) notify(g, 'Sac plein  ·  rentre à la souche', 147)
      else {
        g.taken[k] = treasures.includes(type) ? 420 : 100
        pick(g, id, type, stock[type][1])
      }
    }
  } else if (what === 'night' && atHome(g, p, 3) && !g.boss && !g.saga.fight) {
    // After a lost siege the next night is calm: the foxes may sleep through it.
    if (g.base.rest) g.time = 960
    else if (!isNight(g)) g.time = 720
  } else order(g, id, what)
}
function deliver(g) {
  g.button = { ...door, held: [], home: true }
  g.built.lift = true
  notify(g, 'Monte-charge en marche  ·  ateliers et porteurs +25 %', 659)
}
function endHunt(g, won) {
  const hornet = g.boss.kind === 'hornet'
  const weaver = g.boss.kind === 'weaver'
  g.boss = null
  if (hornet) {
    if (won) {
      g.boat.cleared = true
      if (!g.notes.includes(2)) g.notes.push(2)
      gain(g, 'grain', 30)
      gain(g, 'humus', 12)
      gain(g, 'shard', 2)
    }
    resetDay(g)
    notify(
      g,
      won
        ? 'Mare libérée  ·  +30 graines  ·  +2 éclats de lune'
        : 'Le Bourdon s’éloigne. Le miroir reste en place.',
      won ? 880 : 147,
    )
    return
  }
  if (weaver) {
    if (won) {
      g.plot.cleared = true
      if (!g.notes.includes(1)) g.notes.push(1)
      gain(g, 'humus', 14)
      gain(g, 'shard', 1)
    }
    resetDay(g)
    notify(
      g,
      won
        ? 'Potager libéré  ·  +14 humus  ·  +1 éclat de lune'
        : 'La Fileuse se retire. Rallume le fanal pour réessayer.',
      won ? 880 : 147,
    )
    return
  }
  if (won) {
    g.purified = true
    gain(g, 'shard', 1)
    if (!g.notes.includes(0)) g.notes.push(0)
  }
  resetDay(g)
  notify(
    g,
    won
      ? 'Clairière purifiée  ·  La note du dé résonne !'
      : 'La Baveuse se retire. Les vannes restent ouvertes.',
    won ? 784 : 147,
  )
}
function dawn(g, won) {
  if (won) g.wins++
  const text = daybreak(g, won)
  resetDay(g)
  notify(g, text, won ? 880 : 147)
}
function resetDay(g) {
  g.players.forEach((p) => {
    p.hp = stamina(g)
    p.down = 0
  })
  g.enemies = g.enemies.filter((e) => e.wild)
  g.wave = 0
  g.time = 0
  g.day++
  g.taken = {}
  g.arrows = []
}
export function tick(g, inputs, dt) {
  const players = g.players.slice(0, g.duo ? 2 : 1)
  syncYard(g)
  g.time += dt
  if (g.ping && (g.ping.t -= dt) <= 0) g.ping = null
  for (const key in g.taken) if ((g.taken[key] -= dt) <= 0) delete g.taken[key]
  navigate(g, inputs, dt)
  for (const [id, p] of players.entries()) {
    for (const k of ['cool', 'dash', 'inv', 'hit', 'down', 'reach', 'calmHit']) p[k] = Math.max(0, (p[k] || 0) - dt)
    if (p.hp > 0) p.spilt = p.help = 0
    if (!p.hp) {
      p.hustle = 0
      p.speed = 0
      if (!p.spilt) {
        p.spilt = 1
        spill(g, p)
        if (!g.duo) p.down = Math.min(p.down, 3.4)
      }
      // The other fox can pull a fallen friend back on its feet.
      const mate = players[1 - id]
      p.help = mate && mate.hp > 0 && dist(mate, p) < 2.3 ? (p.help || 0) + dt : 0
      if (p.help > 1.8) {
        Object.assign(p, { hp: Math.ceil(stamina(g) / 2), down: 0, inv: 2.5, help: 0 })
        notify(g, (id ? 'Brume' : 'Sureau') + ' se relève', 784)
        continue
      }
      if (p.down === 0) Object.assign(p, player(door.x + id), { z: door.z + 1, inv: 3, pack: p.pack }, refuge(g, p), { hp: stamina(g) })
      continue
    }
    if (g.boat.crew.includes(id)) continue
    const input = inputs[id] || idle
    let dx = clamp(Number(input.dx) || 0, -1, 1),
      dz = clamp(Number(input.dz) || 0, -1, 1)
    // A tailwind carries an idle glider to the clip. Touch controls can still steer.
    if (p.riding && Math.hypot(dx, dz) < 0.1) {
      dx = clip.x - p.x
      dz = clip.z - p.z
    }
    const mag = Math.hypot(dx, dz)
    const carriers = g.button.held,
      hauling = carriers.includes(id)
    if (mag > 0.05 && p.hit < 0.15) p.angle = Math.atan2(dx, dz)
    const oldX = p.x,
      oldZ = p.z
    const depth = soak(p.x, p.z),
      swim = depth > 0.92 && !p.y,
      wet = depth > 0 && !p.y
    if (swim || g.button.held.includes(id)) p.ride = false
    const sprint = input.run === true && mag > 0.72 && !hauling && !wet && !p.glide && p.hit === 0
    p.hustle += clamp((sprint ? 1 : 0) - p.hustle, -dt * 6, dt * 4)
    const speed = p.glide
      ? g.lights.every(Boolean)
        ? 11
        : 8.5
      : hauling
        ? carriers.length === 2
          ? 4
          : 2.1
        : p.ride
          ? 9.5 + p.hustle * 7
          : swim
            ? g.saga.freed[2]
              ? 6.4
              : 3.4
            : wet
              ? g.saga.freed[2]
                ? 4.6
                : 2.4
              : (5.7 + p.hustle * (g.saga.freed[6] ? 5.6 : 3.6)) * swift(g)
    // A little inertia: the fox leans into a start and slides out of a stop.
    const grip = 1 - Math.exp(-dt * (p.ride ? 5 : p.glide ? 7 : p.y ? 7 : swim ? 5 : mag > 0.05 ? 15 : 20))
    p.vx = (p.vx || 0) + ((dx * speed) / Math.max(1, mag) - (p.vx || 0)) * grip
    p.vz = (p.vz || 0) + ((dz * speed) / Math.max(1, mag) - (p.vz || 0)) * grip
    if (mag < 0.05 && Math.hypot(p.vx, p.vz) < 0.06) p.vx = p.vz = 0
    if (p.dash > 0.63 && !p.ride) {
      p.vx = Math.sin(p.angle) * 13
      p.vz = Math.cos(p.angle) * 13
    }
    yard.bump = null
    move(p, p.vx * dt, p.vz * dt)
    // A palisade is no wall for its builders: one push and the fox hops over.
    if (yard.bump?.wall && mag > 0.5 && !p.y && !hauling && !p.ride) {
      p.vy = 7.4
      p.y = 0.02
    }
    p.swim = swim
    if (hauling && carriers.length === 2 && dist(p, players[1 - id]) > 2.8) {
      p.x = oldX
      p.z = oldZ
    }
    p.speed = Math.hypot(p.x - oldX, p.z - oldZ) / dt
    if (!p.y) p.steps += p.speed * dt * (2.7 - 0.64 * p.hustle)
    p.vy -= 17 * dt
    if (p.glide) p.vy = Math.max(-1.85, p.vy)
    const drop = p.y > 0 ? floor(oldX, oldZ) - floor(p.x, p.z) : 0
    p.y = Math.max(0, p.y + p.vy * dt + drop)
    if (p.riding && p.y > 2 && isNear(p, clip, 1.65) && !isNight(g)) {
      p.riding = false
      if (!g.plot.clip) {
        g.plot.clip = true
        notify(g, 'Pince ouverte ! Allume le fanal près de la carotte.', 880)
      }
    }
    if (p.y === 0) {
      p.riding = false
      p.vy = 0
      p.glide = false
    }
  }
  const b = g.button
  if (b.held.length) {
    const p = players[b.held[0]],
      other = players[b.held[1]]
    b.x = other ? (p.x + other.x) / 2 : p.x + Math.sin(p.angle) * 1.25
    b.z = other ? (p.z + other.z) / 2 : p.z + Math.cos(p.angle) * 1.25
    if (isNear(p, door, 2.7)) deliver(g)
  }
  g.arrows = g.arrows.filter((a) => (a.t -= dt) > 0)
  advanceSaga(g, players, dt)
  advanceBase(g, players, dt)
  if (!isNight(g)) return
  if (g.boss) {
    const event = advanceGuardian(g, players, dt)
    if (event === 'stunned') notify(g, 'Étourdie ! Attaque maintenant.', 659)
    if (!g.boss.hp) endHunt(g, true)
    else if (g.time >= 960 || players.every((p) => !p.hp) || g.boss.absent >= 6) endHunt(g, false)
    return
  }
  if (g.base.rest) {
    if (g.time >= 960) {
      daybreak(g)
      resetDay(g)
      notify(g, 'Jour ' + g.day + '  ·  La souche a dormi', 659)
    }
    return
  }
  if (g.night !== g.day) {
    g.night = g.day
    nightfall(g)
  }
  const end = advanceSiege(g, players, dt)
  if (end) dawn(g, end === 'won')
}
