// A patient builder: walks, gathers, comes home, builds, fights. It only uses the orders a player has.
import { createGame, act, tick, idle } from './src/game.js'
import { invite, camps, outside } from './src/saga.js'
import { door, home, dist, nearest, isNight, obstacles, loot, available, stock, isNear, yard } from './src/world.js'
import { fetchFor, nextStep, canPlace, refusal, canRaise, canGrow, canForge, count, load, packRoom, atHome, hands, busy, jobs, barracks, reachOf, lack, lanes, solidity, heartMax, best, cap } from './src/base.js'
import { kinds, price, heartPrice, gear, gearPrice, perks, perkMax, heartNights, rare, crafts, troopPrice } from './src/plans.js'
const { sin, cos, hypot, atan2, PI, min, max, round, floor } = Math

export function campaign({ days = 10, dt = 1 / 15, skill = 0.75, duo = false, onDay, quick = true } = {}) {
  const g = createGame(),
    log = []
  g.base.seed = 7
  const p = g.players[0]
  let n = 5,
    clock = 0,
    falls = 0,
    was = p.hp,
    mark = { x: 0, z: 0, t: 0 },
    side = 1,
    detour = 0,
    think = 0,
    goalAt = null,
    lost = 0,
    day = 1,
    low = 1,
    broken = 0,
    hurt = 0,
    near2 = 99
  const luck = () => (n = (n * 16807) % 2147483647) / 2147483647
  const ring = { wall: 6.6, trap: 9, turret: 5.4, lamp: 6, sling: 5.2, lens: 5.4 }
  function spotFor(k) {
    const side = lanes(g)[0]
    for (let i = 0; i < 90; i++) {
      const guard = kinds[k].group === 'guard' && k !== 'barrack'
      const a = guard ? side + (i % 2 ? 1 : -1) * ceilHalf(i) * 0.24 : i * 2.4,
        r = guard ? min(ring[k] + floor(i / 22) * 1.8 + (k === 'wall' ? min(6, count(g, 'wall') * 0.12) : 0), reachOf(g) - 1.4) : 5.4 + (i % 7) * 1.1 + i * 0.12
      const x = home.x + sin(a) * r,
        z = home.z + cos(a) * r
      if (!refusal(g, k, x, z, a)) return [round(x * 10), round(z * 10), round(a * 100)]
    }
  }
  const ceilHalf = (i) => Math.ceil(i / 2)
  // Several purchases per visit, the heart first, then whatever is oldest.
  function shop() {
    const b = g.base
    for (let i = 0; i < 40; i++) {
      if (!canGrow(g)) {
        act(g, 0, 'heart')
        continue
      }
      const saving = b.heart > 1 && g.wins >= heartNights(b.heart + 1) - 1 ? heartPrice(b.heart + 1) : {}
      const spare = (cost) => Object.entries(cost).every(([k, v]) => (g.bag[k] || 0) - v >= (saving[k] || 0) * 0.6)
      let done = false
      for (const k in b.perks.none ? {} : perks) if ((g.bag.shard || 0) >= 1 + floor((b.perks[k] || 0) / 2) && (b.perks[k] || 0) < perkMax && !done) {
        const low = Object.keys(perks).sort((x, y) => (b.perks[x] || 0) - (b.perks[y] || 0))[0]
        act(g, 0, 'learn:' + low)
        done = true
      }
      if (done) continue
      const order = ['bench', 'wall', 'wall', 'turret', 'store', 'nest', 'barrack', 'plot', 'hearth', 'trap', 'aphid', 'lamp', 'hive', 'sling', 'mush', 'forge', 'lens', 'turret', 'store', 'wall', 'trap', 'nest', 'plot', 'barrack', 'lamp', 'sling', 'lens', 'aphid', 'hive', 'forge', 'mush']
      for (const k of order) {
        if (canPlace(g, k) || !spare(price(k, 1))) continue
        const at = spotFor(k)
        if (!at) continue
        const had = b.items.length
        act(g, 0, `put:${k}:${at.join(':')}`)
        if (b.items.length > had) {
          done = true
          break
        }
      }
      if (done) continue
      const tools = Object.keys(gear).filter((k) => !canForge(g, k) && spare(gearPrice(k, b.gear[k] + 1))).sort((x, y) => b.gear[x] - b.gear[y])
      if (tools.length) {
        act(g, 0, 'forge:' + tools[0])
        continue
      }
      const up = b.items.filter((v) => !canRaise(g, v) && spare(price(v.k, v.l + 1))).sort((x, y) => x.l - y.l + (x.k === 'bench' || x.k === 'store' ? -0.6 : 0) - (y.k === 'bench' || y.k === 'store' ? -0.6 : 0))
      if (up.length) {
        act(g, 0, 'raise:' + up[0].i)
        continue
      }
      break
    }
    while (busy(g) < hands(g)) {
      const all = jobs(g),
        k = all[floor(luck() * all.length)]
      act(g, 0, 'job:' + ((b.jobs.mend || 0) < 1 ? 'mend' : k) + ':1')
    }
    while (b.guards.length < barracks(g)) {
      const k = ['shield', 'archer', 'lancer'][b.guards.length % 3],
        had = b.guards.length
      act(g, 0, 'hire:' + k)
      if (b.guards.length === had) break
    }
    if (b.items.some((v) => v.h < solidity(g, v)) || g.hp < heartMax(g)) act(g, 0, 'mendall')
  }
  while (g.day <= days) {
    clock += dt
    if (isNight(g)) {
      low = min(low, g.hp / heartMax(g))
      if (clock % 2 < dt) {
        const posts = g.base.items.filter((v) => kinds[v.k].group === 'guard')
        hurt = max(hurt, posts.reduce((n, v) => n + 1 - v.h / solidity(g, v), 0) / (posts.length || 1))
        near2 = min(near2, ...g.enemies.filter((e) => !e.wild).map((e) => dist(e, home)))
      }
    }
    broken = max(broken, g.base.broken || 0)
    if (p.hp <= 0 && was > 0) falls++
    was = p.hp
    if (g.day !== day) {
      day = g.day
      log.push({ day, h: g.base.heart, t: g.base.threat, wins: g.wins, falls, lost: g.base.lost, min: round(clock / 60), items: g.base.items.length, low: round(low * 100), hurt: round(hurt * 100), near: round(near2), broken, bytes: JSON.stringify(g).length, bag: { ...g.bag } })
      if (g.base.rest) lost++
      low = 1
      hurt = 0
      near2 = 99
      g.base.broken = broken = 0
      onDay?.(log[log.length - 1], g)
    }
    const night = isNight(g) && !g.base.rest,
      near = g.enemies.filter((e) => e.hp > 0 && dist(e, p) < 9).sort((a, b) => dist(a, p) - dist(b, p))[0]
    let dx = 0,
      dz = 0
    const go = (o) => {
      const d = dist(o, p) || 1
      dx += (o.x - p.x) / d
      dz += (o.z - p.z) / d
    }
    let foe = null,
      target = null
    if (p.hp > 0) {
      if (night && atHome(g, p, 14)) {
        foe = nearest(p, g.enemies, (e) => !e.wild && dist(e, home) < reachOf(g) + 9) || null
        if (foe) target = foe
        else if (dist(p, g.base.flag) > 3) target = g.base.flag
      } else if (near && dist(near, p) < 6) target = foe = near
      else {
        if ((think -= dt) <= 0 || !goalAt || (goalAt.type && !available(g, goalAt))) {
          think = 1.2
          if (atHome(g, p) && !night) shop()
          if (g.time > 585 || night) goalAt = { ...g.base.flag }
          else if (load(p) >= packRoom(g) * 0.96) goalAt = door
          else {
            const [text, at] = nextStep(g, p)
            goalAt = at
            // A free moment: chase what the next upgrades are missing.
            if (at === door || !at.type) {
              const b = g.base
              const wish = [
                ...Object.keys(gear).filter((k) => /manque/.test(canForge(g, k))).map((k) => gearPrice(k, b.gear[k] + 1)),
                ...b.items.filter((v) => /manque/.test(canRaise(g, v))).map((v) => price(v.k, v.l + 1)),
                ...Object.keys(kinds).filter((k) => kinds[k].group !== 'decor' && /manque/.test(canPlace(g, k))).map((k) => price(k, 1)),
              ]
              const next = wish.map((c) => fetchFor(g, p, c)).filter((v) => v && v[1].type)
              if (next.length) goalAt = next[g.day % next.length][1]
            }
            if (goalAt === door || !goalAt.type) {
              // Nothing special asked: keep the basics flowing towards the ceiling.
              const low = ['wood', 'fiber', 'grain', 'humus'].filter((k) => (g.bag[k] || 0) < cap(g) * 0.95).sort((a, b) => (g.bag[a] || 0) - (g.bag[b] || 0))
              goalAt = (low.length && nearest(p, loot, (v) => low.slice(0, 3).includes(v.type) && available(g, v))) || door
            }
          }
          if (g.time > 560 && !atHome(g, p) && !g.base.rest) act(g, 0, 'recall')
          // Long roads go through the lit lanterns.
          if (goalAt && dist(goalAt, p) > 140) {
            const c = nearest(goalAt, camps, (v) => g.saga.camps[v.id])
            const here = isNear(p, door, 4) || camps.some((v) => g.saga.camps[v.id] && isNear(p, v, 4))
            const best = goalAt === door ? -1 : c && dist(c, goalAt) + 40 < dist(p, goalAt) ? c.id : null
            if (best !== null && here) act(g, 0, 'travel:' + best)
            else if (best !== null && best >= 0 && atHome(g, p)) goalAt = door
          }
        }
        target = goalAt
        // Quiet camp and full stores: call the night.
        if (quick && atHome(g, p) && !night && g.time < 600 && g.time > 60 && goalAt === door && isNear(p, door, 3.5)) act(g, 0, 'night')
      }
    }
    if (target) {
      const reach = foe ? 1.5 + (foe.wide || 0) : 1.2
      if (dist(target, p) > reach) go(target)
    }
    if (p.hp < 90) act(g, 0, 'eat')
    if (foe && dist(foe, p) - (foe.wide || 0) < 2.7) act(g, 0, 'attack')
    else if (foe && dist(foe, p) < 14 && luck() < 0.2) act(g, 0, 'attack')
    if (foe && foe.s === 'wind' && foe.t < 0.2 && dist(foe, p) < 3 + (foe.wide || 0) && luck() < skill * 0.2) {
      p.angle = atan2(p.x - foe.x, p.z - foe.z)
      act(g, 0, 'dodge')
    }
    const can = invite(g, 0)
    if (can && (can[0] === 'gather' || can[0] === 'kindle') && !foe && p.hp > 0 && !(can[0] === 'gather' && load(p) >= packRoom(g)) && luck() < 0.5) act(g, 0, 'use')
    if (clock - mark.t > 0.8) {
      if ((dx || dz) && dist(mark, p) < 0.9 && !(foe && dist(foe, p) < 3)) {
        detour = 1.4
        side = -side
      }
      mark = { x: p.x, z: p.z, t: clock }
    }
    if (detour > 0) {
      detour -= dt
      const c = cos(1.2),
        s = side * sin(1.2)
      ;[dx, dz] = [dx * c - dz * s, dx * s + dz * c]
    }
    const l = hypot(dx, dz) || 1
    tick(g, [{ dx: dx / l, dz: dz / l, run: true }, idle], dt)
    if (g.hp === undefined || Number.isNaN(g.hp) || Number.isNaN(p.x)) throw new Error('état invalide au jour ' + g.day)
  }
  return { g, log, minutes: clock / 60, falls, lost }
}
