import { clamp, dist, isNear, nearest, sites, solids, landmarks, move, nest, shore } from './world.js'

// The thimble is both a visible piece of scenery and the anvil for the second phase.
export const thimble = landmarks[0]
export const arena = { x: sites[0].x, z: sites[0].z + 3 }
export const chargeLength = 5.5
export const windup = 1.4
export const protectedByShell = (b) => b.hp <= b.max / 2 && b.state !== 'stunned'

export function newGuardian() {
  return {
    ...arena,
    z: arena.z + 1.1,
    angle: Math.PI,
    hp: 240,
    max: 240,
    state: 'seek',
    left: 1.6,
    flash: 0,
    absent: 0,
    victims: [],
  }
}
export const impactRadius = 2
export const leapTime = 0.46
export function newWeaver() {
  return { ...newGuardian(), ...nest, kind: 'weaver', hp: 360, max: 360, cut: [false, false], y: 0 }
}
export function newHornet() {
  return {
    ...newGuardian(),
    ...shore,
    kind: 'hornet',
    hp: 480,
    max: 480,
    y: 2.4,
    dives: 0,
    state: 'soar',
    left: 1.55,
  }
}
const center = (b) => (b.kind === 'hornet' ? shore : b.kind === 'weaver' ? nest : arena)
export function resizeGuardian(g) {
  const b = g.boss
  if (!b) return
  const solo = b.kind === 'hornet' ? 480 : b.kind === 'weaver' ? 360 : 240
  const max = g.duo && g.players.every((p) => isNear(p, center(b), 12)) ? solo * 1.5 : solo
  if (max !== b.max) {
    // Preserve damage as a fraction. Joining repeatedly must not heal or kill the boss.
    b.hp = (b.hp / b.max) * max
    b.max = max
  }
}
export function hitGuardian(b, amount) {
  if (protectedByShell(b)) return
  b.hp = Math.max(b.state === 'stunned' ? 0 : b.max / 2, b.hp - amount)
  b.flash = 0.18
  if (b.kind === 'weaver' && b.hp === b.max / 2 && b.state !== 'stunned') raiseWeb(b)
}
function transition(b, state, left) {
  b.state = state
  b.left = left
}
export function advanceGuardian(g, players, dt) {
  const b = g.boss
  resizeGuardian(g)
  const target = nearest(b, players, (p) => p.hp > 0 && isNear(p, center(b), 12))
  b.flash = Math.max(0, b.flash - dt)
  if (!target) {
    b.absent += dt
    return
  }
  b.absent = 0
  b.left -= dt
  if (b.kind === 'hornet') return advanceHornet(b, target, players, dt)
  if (b.kind === 'weaver') return advanceWeaver(b, target, players, dt)
  if (b.state === 'retreat') {
    // Retrace the last rush to give players time to line up the next one.
    const d = dist(b, b.start)
    if (d <= 6 * dt) {
      Object.assign(b, b.start)
      transition(b, 'seek', 1.25)
    } else {
      b.x += ((b.start.x - b.x) * 6 * dt) / d
      b.z += ((b.start.z - b.z) * 6 * dt) / d
    }
    return
  }
  if (b.state === 'stunned' || b.state === 'rest') {
    if (b.left <= 0 && b.state === 'stunned' && b.start) {
      transition(b, 'retreat', 0)
      return
    }
    if (b.left <= 0) transition(b, 'seek', 1.25)
    return
  }
  if (b.state === 'windup') {
    if (b.left <= 0) {
      b.victims = []
      b.start = { x: b.x, z: b.z }
      transition(b, 'charge', chargeLength / 10)
    }
    return
  }
  if (b.state === 'seek') {
    b.angle = Math.atan2(target.x - b.x, target.z - b.z)
    const gap = dist(b, target)
    if (gap > 4.25) {
      b.x += Math.sin(b.angle) * 2.65 * dt
      b.z += Math.cos(b.angle) * 2.65 * dt
    }
    if (b.left <= 0 && gap <= 5) transition(b, 'windup', windup)
  } else {
    const step = 10 * Math.min(dt, Math.max(0, b.left + dt))
    b.x += Math.sin(b.angle) * step
    b.z += Math.cos(b.angle) * step
    for (const [id, p] of players.entries()) {
      if (b.victims.includes(id) || p.hp <= 0 || !isNear(b, p, 1.56)) continue
      b.victims.push(id)
      if (p.inv > 0 || p.y > 1.18) continue
      // A direct hit knocks the fox out from under the shell, to the nearest side of the lane.
      const dx = Math.cos(b.angle),
        dz = -Math.sin(b.angle)
      const offset = (p.x - b.x) * dx + (p.z - b.z) * dz
      const side = Math.abs(offset) < 0.01 ? (id ? 1 : -1) : Math.sign(offset)
      const push = 1.5 * side - offset
      move(p, dx * push, dz * push)
      p.hp = Math.max(0, p.hp - 14)
      p.inv = 0.7
      if (!p.hp) p.down = 4
    }
  }
  for (const obstacle of solids) {
    const d = dist(obstacle, b),
      r = obstacle.r + (obstacle === thimble ? 1.06 : 0.88)
    if (d > r) continue
    b.x = obstacle.x + ((b.x - obstacle.x) * r) / Math.max(0.001, d)
    b.z = obstacle.z + ((b.z - obstacle.z) * r) / Math.max(0.001, d)
    if (b.state === 'charge') {
      if (obstacle === thimble) {
        transition(b, 'stunned', 4)
        hitGuardian(b, 16)
        return 'stunned'
      }
      transition(b, 'rest', 0.8)
    }
  }
  if (b.state === 'charge' && b.left <= 0) transition(b, 'rest', 0.8)
  // Keep the fight in the clearing even when the players retreat.
  const radius = dist(b, arena)
  if (radius > 11.8) {
    const factor = clamp(11.8 / radius, 0, 1)
    b.x = arena.x + (b.x - arena.x) * factor
    b.z = arena.z + (b.z - arena.z) * factor
  }
}

function raiseWeb(b) {
  b.start = { x: b.x, z: b.z, y: b.y }
  b.cut = [false, false]
  transition(b, 'reel', 0.8)
}
export function cutThread(b, i) {
  if (b.state !== 'web' || b.cut[i]) return
  b.cut[i] = true
  if (b.cut.every(Boolean)) {
    transition(b, 'fall', 0.45)
    return true
  }
  return false
}
// Hold the same landing point from warning to impact, even if the target dodges.
function advanceWeaver(b, target, players, dt) {
  if (b.state === 'web') return
  if (b.state === 'reel') {
    const k = clamp(1 - b.left / 0.8, 0, 1)
    b.x = b.start.x + (nest.x - b.start.x) * k
    b.z = b.start.z + (nest.z - b.start.z) * k
    b.y = b.start.y + (3 - b.start.y) * k
    if (b.left <= 0) transition(b, 'web', 0)
    return
  }
  if (b.state === 'fall') {
    b.y = 3 * (1 - clamp(1 - b.left / 0.45, 0, 1) ** 2)
    if (b.left <= 0) {
      transition(b, 'stunned', 6)
      return 'stunned'
    }
    return
  }
  if (b.state === 'stunned') {
    if (b.left <= 0) raiseWeb(b)
    return
  }
  if (b.state === 'rest') {
    if (b.left <= 0) transition(b, 'seek', 0.8)
    return
  }
  if (b.state === 'seek') {
    b.angle = Math.atan2(target.x - b.x, target.z - b.z)
    if (b.left <= 0) {
      const d = Math.min(4, dist(b, target))
      b.start = { x: b.x, z: b.z }
      b.landing = { x: b.x + Math.sin(b.angle) * d, z: b.z + Math.cos(b.angle) * d }
      transition(b, 'windup', 1)
    }
    return
  }
  if (b.state === 'windup') {
    if (b.left <= 0) transition(b, 'leap', leapTime)
    return
  }
  const k = clamp(1 - b.left / leapTime, 0, 1)
  b.x = b.start.x + (b.landing.x - b.start.x) * k
  b.z = b.start.z + (b.landing.z - b.start.z) * k
  b.y = 2.7 * Math.sin(Math.PI * k)
  if (b.left > 0) return
  b.y = 0
  for (const p of players) {
    if (!p.hp || p.inv > 0 || p.y > 1.18 || !isNear(p, b, impactRadius)) continue
    p.hp = Math.max(0, p.hp - 16)
    p.inv = 0.7
    if (!p.hp) p.down = 4
  }
  transition(b, 'rest', 1.45)
}

export function reflect(b) {
  if (b.state !== 'mirror') return
  transition(b, 'stunned', 5)
  b.y = 0
}
function advanceHornet(b, target, players, dt) {
  if (b.state === 'stunned' || b.state === 'mirror') {
    if (b.left <= 0) {
      b.dives = 0
      transition(b, 'soar', 1.55)
    }
    return
  }
  if (b.state === 'soar') {
    b.y = Math.min(2.4, b.y + dt * 4)
    b.angle = Math.atan2(target.x - b.x, target.z - b.z)
    if (b.left <= 0) {
      b.start = { x: b.x, z: b.z }
      b.landing = { x: target.x, z: target.z }
      transition(b, 'windup', 1.2)
    }
    return
  }
  if (b.state === 'windup') {
    if (b.left <= 0) transition(b, 'dive', 0.32)
    return
  }
  if (b.state === 'dive') {
    const k = clamp(1 - b.left / 0.32, 0, 1)
    b.x = b.start.x + (b.landing.x - b.start.x) * k
    b.z = b.start.z + (b.landing.z - b.start.z) * k
    b.y = 2.4 * (1 - k * k)
    if (b.left > 0) return
    for (const p of players) {
      if (!p.hp || p.inv > 0 || p.y > 1.18 || !isNear(p, b, impactRadius)) continue
      p.hp = Math.max(0, p.hp - 18)
      p.inv = 0.7
      if (!p.hp) p.down = 4
    }
    b.dives++
    b.start = { x: b.x, z: b.z }
    transition(b, b.dives === 3 ? 'return' : 'soar', 1.15)
    return
  }
  if (b.state === 'return') {
    const k = clamp(1 - b.left / 1.15, 0, 1)
    b.x = b.start.x + (shore.x - b.start.x) * k
    b.z = b.start.z + (shore.z - b.start.z) * k
    b.y = k * 2.35
    b.angle = Math.PI
    if (b.left <= 0) transition(b, 'mirror', 9)
  }
}
