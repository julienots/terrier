// Putting a piece down: it floats in front of the fox, turns to face outside and finds its place.
import { home } from './world.js'
import { kinds, price } from './plans.js'
import { refusal, canPlace, wallHalf, lack } from './base.js'
const { sin, cos, atan2, hypot, round, PI } = Math
export function makePlacing() {
  const s = { on: false, k: '', l: 1, turn: 0, moving: 0, x: 0, z: 0, a: 0, ok: false, why: '', still: 0 }
  // One tenth of a unit is what the order carries, so the drawing uses the same steps.
  const tenth = (v) => round(v * 10) / 10
  function chain(g, x, z, a) {
    // A palisade reaches for the free end of its neighbour.
    let best = null,
      close = 1.9
    for (const v of g.base.items) {
      if (v.k !== 'wall' || v.i === s.moving) continue
      for (const e of [-1, 1]) {
        const ex = v.x + cos(v.a) * wallHalf * e,
          ez = v.z - sin(v.a) * wallHalf * e
        for (const f of [-1, 1]) {
          const nx = ex + cos(a) * wallHalf * f,
            nz = ez - sin(a) * wallHalf * f,
            d = hypot(nx - x, nz - z)
          if (d < close) ((close = d), (best = [nx, nz]))
        }
      }
    }
    return best
  }
  return Object.assign(s, {
    start(k, v = null) {
      Object.assign(s, { on: true, k, l: v ? v.l : 1, moving: v ? v.i : 0, turn: v ? v.a - atan2(v.x - home.x, v.z - home.z) : 0 })
    },
    stop() {
      s.on = false
    },
    rotate(n) {
      s.turn += (n * PI) / 12
    },
    aim(g, p, yaw) {
      const r = kinds[s.k].r,
        d = (s.k === 'wall' ? 1.5 : r) + 1.7
      let x = p.x - sin(yaw) * d,
        z = p.z - cos(yaw) * d
      let a = atan2(x - home.x, z - home.z) + s.turn
      if (s.k === 'wall') {
        const at = chain(g, x, z, a)
        if (at) [x, z] = at
      }
      x = tenth(x)
      z = tenth(z)
      a = round(atan2(sin(a), cos(a)) * 100) / 100
      const no = s.moving ? '' : canPlace(g, s.k)
      let why = no === 'Il manque' ? 'Il manque des matières' : no || refusal(g, s.k, x, z, a, s.moving)
      // A step aside is often enough, a little more in front of the door and the trunk.
      const slack = { 'Place occupée': 1.2, 'Laisse la porte libre': 3.2, 'Trop près du tronc': 2.4 }[why]
      if (slack)
        search: for (let q = 0.4; q <= slack + 0.01; q += 0.4)
          for (let i = 0; i < 12; i++) {
            const X = tenth(x + sin((i * PI) / 6) * q),
              Z = tenth(z + cos((i * PI) / 6) * q)
            if (refusal(g, s.k, X, Z, a, s.moving)) continue
            x = X
            z = Z
            why = ''
            break search
          }
      Object.assign(s, { x, z, a, why, ok: !why })
      return s
    },
    order: () => (s.moving ? 'shift:' + s.moving : 'put:' + s.k) + ':' + round(s.x * 10) + ':' + round(s.z * 10) + ':' + round(s.a * 100),
    // Palisades, traps and lamps come in rows: the plan stays in the paw.
    again: (g) => !s.moving && ['wall', 'trap', 'bulb', 'flag', 'pot', 'lamp', 'seat'].includes(s.k) && !lack(g, price(s.k, 1)).length && !['Maximum atteint'].includes(canPlace(g, s.k)),
  })
}
