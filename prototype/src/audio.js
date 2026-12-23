// Every sound of the garden is computed here. Nothing is downloaded or sampled.
const { sin, cos, PI, max, min, exp, floor, pow, random, abs, tanh } = Math
const TAU = PI * 2
const rate = 32000
const hz = (midi) => 440 * pow(2, (midi - 69) / 12)
const clamp = (v, a, b) => max(a, min(b, v))

/* ---- small tools to draw waves ---- */
const low = (hzCut, rate) => {
  let y = 0
  const k = 1 - exp((-TAU * hzCut) / rate)
  return (x) => (y += (x - y) * k)
}
const band = (f, q, rate) => {
  // Two-pole resonator, normalised so that noise comes out at a steady level.
  let a = 0,
    b = 0
  const r = exp((-PI * f) / q / rate),
    c = 2 * r * cos((TAU * f) / rate),
    g = (1 - r * r) * 0.9
  return (x) => {
    const y = g * x + c * a - r * r * b
    b = a
    a = y
    return y
  }
}
const noise = () => random() * 2 - 1

const steps = {
  // grit frequency, body frequency, length, number of small cracks, level
  grass: [2600, 95, 0.17, 5, 0.5],
  leaves: [3400, 90, 0.24, 13, 0.62],
  soil: [900, 82, 0.13, 3, 0.62],
  sand: [1900, 70, 0.21, 9, 0.48],
  stone: [2300, 210, 0.08, 2, 0.6],
  wood: [1100, 165, 0.12, 2, 0.75],
}
function drawings() {
  const make = (seconds, draw) => {
    const d = new Float32Array(floor(seconds * rate))
    draw(d)
    return d
  }
  const list = {}
  for (const k in steps) {
    const [grit, body, long, cracks, level] = steps[k]
    for (let v = 0; v < 4; v++)
      list['step.' + k + v] = make(long + 0.05, (d) => {
        const f = band(grit * (0.85 + 0.3 * random()), 1.3, rate),
          at = Array.from({ length: cracks }, () => random() * long * 0.6)
        for (let i = 0; i < d.length; i++) {
          const t = i / rate
          let e = 0
          for (const a of at) if (t > a) e += exp(-(t - a) * 130)
          d[i] = level * (f(noise()) * (e * 1.5 + exp(-t * 34)) * 2.2 + 0.55 * sin(TAU * body * t * (1 - t)) * exp(-t * 46))
        }
      })
  }
  for (let v = 0; v < 4; v++)
    list['step.water' + v] = make(0.42, (d) => {
      const f = band(700 + 500 * random(), 1.4, rate),
        drops = Array.from({ length: 6 }, () => [random() * 0.25, 500 + random() * 1300])
      for (let i = 0; i < d.length; i++) {
        const t = i / rate
        let s = f(noise()) * exp(-t * 15) * (1 - exp(-t * 90)) * 1.7
        for (const [a, p] of drops) if (t > a) s += 0.13 * sin(TAU * p * (t - a) * (1 + 4 * (t - a))) * exp(-(t - a) * 38)
        d[i] = s
      }
    })
  for (let v = 0; v < 3; v++)
    list['swing' + v] = make(0.3, (d) => {
      let a = 0,
        b = 0
      for (let i = 0; i < d.length; i++) {
        const t = i / d.length,
          f = 700 + 2100 * sin(PI * pow(t, 0.7)) * (1 + v * 0.16)
        const k = 2 * sin((PI * f) / rate)
        b += k * a
        const h = noise() - b - 0.5 * a
        a += k * h
        d[i] = a * pow(sin(PI * pow(t, 0.6)), 2) * 0.36
      }
    })
  list.hit = make(0.26, (d) => {
    const f = band(1500, 0.9, rate)
    for (let i = 0; i < d.length; i++) {
      const t = i / rate
      d[i] = tanh(1.5 * (sin(TAU * (150 * t - 130 * t * t)) * exp(-t * 21) + f(noise()) * exp(-t * 44) * 2.3)) * 0.7
    }
  })
  list.kill = make(0.7, (d) => {
    const f = band(420, 1.1, rate),
      g = band(2700, 2, rate)
    for (let i = 0; i < d.length; i++) {
      const t = i / rate
      d[i] = 0.7 * (f(noise()) * exp(-t * 8) * 1.9 + g(noise()) * exp(-t * 17) + sin(TAU * (240 * t - 190 * t * t)) * exp(-t * 11) * 0.6)
    }
  })
  list.hurt = make(0.4, (d) => {
    for (let i = 0; i < d.length; i++) {
      const t = i / rate
      d[i] = tanh(2.2 * sin(TAU * (118 * t - 60 * t * t)) * exp(-t * 11) + noise() * exp(-t * 60) * 0.6) * 0.62
    }
  })
  // A small animal yawn: a breath, then a squeak that slides down.
  list.yawn = make(1.5, (d) => {
    const f = band(900, 2.4, rate),
      g = band(2300, 4, rate)
    let a = 0
    for (let i = 0; i < d.length; i++) {
      const t = i / rate,
        u = i / d.length,
        open = sin(PI * pow(u, 0.8)) ** 1.5
      a += (TAU * (330 + 260 * sin(PI * pow(u, 0.55)) - 150 * u + 7 * sin(t * 34))) / rate
      const v = sin(a) + 0.5 * sin(2 * a) + 0.24 * sin(3 * a),
        n = noise()
      d[i] = open * (0.16 * v * sin(PI * min(1, u * 1.35)) ** 2 + 0.36 * f(n + v * 0.25) + 0.12 * g(n))
    }
  })
  // Wet fur and ears flapping, faster then slower.
  list.ruffle = make(1.1, (d) => {
    const f = band(1300, 0.8, rate),
      g = low(420, rate)
    let a = 0
    for (let i = 0; i < d.length; i++) {
      const u = i / d.length,
        n = noise()
      a += (TAU * (8 + 7 * sin(PI * u))) / rate
      const flap = pow(0.5 + 0.5 * sin(a), 3)
      d[i] = sin(PI * pow(u, 0.7)) * (0.12 + flap) * (f(n) * 0.9 + g(n) * 1.3)
    }
  })
  list.dash = make(0.36, (d) => {
    const f = low(1700, rate),
      g = low(500, rate)
    for (let i = 0; i < d.length; i++) {
      const t = i / d.length,
        n = f(noise())
      d[i] = (n - g(n)) * pow(sin(PI * pow(t, 0.55)), 1.6) * 1.25
    }
  })
  list.boom = make(1.6, (d) => {
    const f = low(260, rate)
    for (let i = 0; i < d.length; i++) {
      const t = i / rate
      d[i] = tanh(1.7 * (sin(TAU * (34 * t + 3.4 * (1 - exp(-t * 16)))) * exp(-t * 3.1) + f(noise()) * exp(-t * 5) * 2.4)) * 0.85
    }
  })
  list.spike = make(0.55, (d) => {
    const f = band(1100, 1.2, rate),
      at = Array.from({ length: 11 }, () => random() * 0.16)
    for (let i = 0; i < d.length; i++) {
      const t = i / rate
      let e = 0
      for (const a of at) if (t > a) e += exp(-(t - a) * 70)
      d[i] = tanh(f(noise()) * e * 2.2 + sin(TAU * (90 * t - 50 * t * t)) * exp(-t * 14)) * 0.7
    }
  })
  list.crack = make(1.3, (d) => {
    const f = band(760, 1.3, rate),
      g = band(2100, 1.6, rate),
      at = Array.from({ length: 26 }, () => pow(random(), 1.8) * 0.8)
    for (let i = 0; i < d.length; i++) {
      const t = i / rate
      let e = 0
      for (const a of at) if (t > a) e += exp(-(t - a) * 95)
      d[i] = tanh((f(noise()) + g(noise()) * 0.7) * e * 1.9 + sin(TAU * (70 * t - 18 * t * t)) * exp(-t * 5)) * 0.8
    }
  })
  list.pulse = make(0.6, (d) => {
    for (let i = 0; i < d.length; i++) {
      const t = i / rate,
        u = max(0, t - 0.17)
      d[i] = 0.8 * (sin(TAU * 49 * t) * exp(-t * 17) + (u ? 0.75 * sin(TAU * 43 * u) * exp(-u * 15) : 0))
    }
  })
  list.chirr = make(0.34, (d) => {
    const f = band(1900, 5, rate)
    for (let i = 0; i < d.length; i++) {
      const t = i / rate
      d[i] = f(noise() + sin(TAU * 74 * t)) * (0.5 + 0.5 * sin(TAU * 37 * t)) * sin((PI * i) / d.length) * 3
    }
  })
  list.growl = make(0.62, (d) => {
    const f = band(330, 3, rate),
      g = band(840, 4, rate)
    for (let i = 0; i < d.length; i++) {
      const t = i / rate,
        p = 62 + 22 * sin(t * 9)
      const s = ((t * p) % 1) * 2 - 1 + noise() * 0.5
      d[i] = tanh((f(s) + g(s) * 0.5) * 2.6) * sin((PI * i) / d.length) * 0.62
    }
  })
  list.gather = make(0.24, (d) => {
    const f = band(2100, 1.5, rate)
    for (let i = 0; i < d.length; i++) {
      const t = i / rate
      d[i] = 0.55 * (f(noise()) * exp(-t * 32) * 1.5 + sin(TAU * (330 * t + 700 * t * t)) * exp(-t * 19) * 0.5)
    }
  })
  list.kindle = make(1.5, (d) => {
    const f = low(1300, rate),
      at = Array.from({ length: 16 }, () => 0.1 + random() * 1.2)
    for (let i = 0; i < d.length; i++) {
      const t = i / rate
      let e = 0
      for (const a of at) if (t > a) e += exp(-(t - a) * 420)
      d[i] = f(noise()) * (1 - exp(-t * 14)) * exp(-t * 2.8) * 1.5 + noise() * e * 0.35
    }
  })
  // Work in the camp: a mallet on wood, a peg driven home, a shot, a stone that lands.
  for (let v = 0; v < 3; v++)
    list['knock' + v] = make(0.22, (d) => {
      const f = 410 + v * 62,
        g = band(1500 + 260 * v, 1.4, rate)
      for (let i = 0; i < d.length; i++) {
        const t = i / rate
        d[i] = 0.62 * (sin(TAU * f * t) * exp(-t * 46) + 0.55 * sin(TAU * f * 2.71 * t) * exp(-t * 78) + g(noise()) * exp(-t * 95) * 1.7)
      }
    })
  list.plant = make(0.5, (d) => {
    const f = low(620, rate),
      g = band(1700, 1.1, rate)
    for (let i = 0; i < d.length; i++) {
      const t = i / rate
      d[i] = tanh(1.5 * (sin(TAU * (88 * t - 46 * t * t)) * exp(-t * 15) + f(noise()) * exp(-t * 19) * 1.8 + g(noise()) * exp(-t * 11) * 0.34)) * 0.75
    }
  })
  list.pop = make(0.16, (d) => {
    const f = band(1250, 1.2, rate)
    for (let i = 0; i < d.length; i++) {
      const t = i / rate
      d[i] = 0.75 * (sin(TAU * (520 * t - 1300 * t * t)) * exp(-t * 34) + f(noise()) * exp(-t * 85) * 1.6)
    }
  })
  list.fling = make(0.62, (d) => {
    const f = band(620, 1.5, rate),
      g = low(1500, rate)
    for (let i = 0; i < d.length; i++) {
      const t = i / rate,
        u = i / d.length
      d[i] = 0.8 * (sin(TAU * 128 * t * (1 + 0.5 * exp(-t * 9))) * exp(-t * 13) + f(noise()) * exp(-t * 26) * 1.4 + g(noise()) * sin(PI * u) ** 2 * 0.5)
    }
  })
  // A horn cut in a reed: breath first, then two rough harmonics.
  list.horn = make(2.6, (d) => {
    const f = low(1100, rate)
    let a = 0
    for (let i = 0; i < d.length; i++) {
      const t = i / rate,
        u = i / d.length,
        n = noise(),
        e = min(1, t * 5) * min(1, (1 - u) * 3.4)
      a += (TAU * (98 + 49 * min(1, max(0, t - 0.7) * 9) + 1.4 * sin(t * 31))) / rate
      const v = sin(a) + 0.7 * sin(2 * a) + 0.55 * sin(3 * a) + 0.32 * sin(4 * a) + 0.2 * sin(5 * a)
      d[i] = f(tanh(v * 0.9) * 0.5 + n * 0.1) * e
    }
  })
  list.tick = make(0.07, (d) => {
    for (let i = 0; i < d.length; i++) {
      const t = i / rate
      d[i] = 0.5 * sin(TAU * 720 * t) * exp(-t * 75) + 0.25 * noise() * exp(-t * 230)
    }
  })
  list.tom = make(0.8, (d) => {
    for (let i = 0; i < d.length; i++) {
      const t = i / rate
      d[i] = 0.9 * (sin(TAU * (66 * t + 2.1 * (1 - exp(-t * 26)))) * exp(-t * 7) + noise() * exp(-t * 90) * 0.16)
    }
  })
  list.slap = make(0.2, (d) => {
    const f = band(950, 1.1, rate)
    for (let i = 0; i < d.length; i++) {
      const t = i / rate
      d[i] = f(noise()) * exp(-t * 34) * 2 + 0.4 * sin(TAU * 215 * t) * exp(-t * 38)
    }
  })
  list.shake = make(0.09, (d) => {
    const g = low(5200, rate)
    for (let i = 0; i < d.length; i++) {
      const n = noise()
      d[i] = (n - g(n)) * pow(sin((PI * i) / d.length), 2) * 0.55
    }
  })
  // Plucked strings: a burst of noise caught in a short loop.
  for (let m = 38; m <= 86; m += 6)
    list['pluck' + m] = make(2.6, (d) => {
      const n = rate / hz(m) - 0.5,
        whole = floor(n),
        frac = n - whole,
        ring = new Float32Array(whole + 1),
        soft = low(2600, rate)
      for (let i = 0; i < ring.length; i++) ring[i] = soft(noise()) * 1.4
      let k = 0,
        last = 0
      const keep = pow(0.0012, 1 / (hz(m) * (m > 66 ? 1.7 : 2.9)))
      for (let i = 0; i < d.length; i++) {
        const j = (k + 1) % ring.length,
          s = ring[k] * frac + ring[j] * (1 - frac)
        const v = (s + last) * 0.5 * keep
        last = s
        ring[k] = v
        k = j
        const t = i / rate
        d[i] = (v + 0.16 * sin(TAU * hz(m) * t) * exp(-t * 3.4)) * min(1, (d.length - i) / 3000) * 0.9
      }
    })
  /* ---- long loops, stitched so that the seam cannot be heard ---- */
  const loop = (seconds, draw) => {
    const n = floor(seconds * rate),
      seam = floor(rate * 0.7),
      raw = new Float32Array(n + seam)
    draw(raw)
    const d = raw.slice(0, n)
    for (let i = 0; i < seam; i++) {
      const k = i / seam
      d[i] = raw[i] * Math.sqrt(k) + raw[n + i] * Math.sqrt(1 - k)
    }
    return d
  }
  list['loop.wind'] = loop(9, (d) => {
    const f = low(420, rate),
      g = low(420, rate),
      b = band(360, 1.6, rate)
    for (let i = 0; i < d.length; i++) {
      const t = i / rate
      const n = noise()
      d[i] = g(f(n)) * 2.6 + b(n) * 0.42 * (0.5 + 0.5 * sin(t * 1.4 + sin(t * 0.6) * 2))
    }
  })
  list['loop.leaves'] = loop(8, (d) => {
    const g = low(1900, rate),
      f = low(6500, rate)
    let e = 0,
      aim = 0
    for (let i = 0; i < d.length; i++) {
      if (i % 900 === 0) aim = pow(random(), 2.6)
      e += (aim - e) * 0.0018
      const n = f(noise())
      d[i] = (n - g(n)) * (0.1 + e) * 0.7
    }
  })
  list['loop.water'] = loop(8, (d) => {
    const f = band(520, 0.8, rate),
      g = band(1300, 1.1, rate)
    const drops = []
    for (let i = 0; i < d.length; i++) {
      const t = i / rate
      if (random() < 26 / rate) drops.push([t, 380 + 1500 * pow(random(), 1.6), 0.05 + 0.1 * random(), 18 + 40 * random()])
      if (drops.length > 14) drops.shift()
      let s = f(noise()) * 0.55 + g(noise()) * 0.2
      for (const [a, p, v, k] of drops) s += v * sin(TAU * p * (t - a) * (1 + 3 * (t - a))) * exp(-(t - a) * k)
      d[i] = s
    }
  })
  list['loop.rain'] = loop(7, (d) => {
    const g = low(900, rate),
      f = low(7500, rate)
    let e = 0
    for (let i = 0; i < d.length; i++) {
      if (random() < 210 / rate) e = 0.5 + random()
      e *= 0.9965
      const n = f(noise())
      d[i] = (n - g(n)) * (0.23 + e * 0.5)
    }
  })
  list['loop.night'] = loop(8, (d) => {
    for (let i = 0; i < d.length; i++) {
      const t = i / rate
      let s = 0
      for (let c = 0; c < 4; c++) {
        const beat = (t * (1.15 + c * 0.21) + c * 0.37) % 1
        if (beat < 0.36) s += sin(TAU * (3900 + c * 410) * t) * pow(sin((PI * beat) / 0.36), 2) * (0.5 + 0.5 * sin(TAU * (31 + c * 3) * t)) * (0.05 + 0.03 * sin(t * 0.7 + c * 2))
      }
      d[i] = s
    }
  })
  list['loop.fire'] = loop(5, (d) => {
    const f = low(700, rate)
    let e = 0
    for (let i = 0; i < d.length; i++) {
      if (random() < 13 / rate) e = 0.3 + random()
      e *= 0.991
      const n = noise()
      d[i] = f(n) * 0.5 + n * e * 0.36
    }
  })
  list['loop.ink'] = loop(10, (d) => {
    const f = low(140, rate)
    for (let i = 0; i < d.length; i++) {
      const t = i / rate
      let s = 0
      for (const [p, v] of [[41, 0.5], [41.6, 0.4], [61.7, 0.24], [87, 0.12]]) s += v * sin(TAU * p * t + 1.7 * sin(t * 0.63 + p))
      d[i] = s * (0.55 + 0.35 * sin(t * 1.256)) * 0.6 + f(noise()) * 1.3
    }
  })
  return list
}
// The echo of the woods: soft early reflections, then a dark tail.
function hall(rate) {
  const n = floor(rate * 2.3),
    out = [new Float32Array(n), new Float32Array(n)]
  for (const d of out) {
    const f = low(3100, rate)
    for (let i = 0; i < n; i++) {
      const t = i / rate
      d[i] = f(noise()) * exp(-t * 3) * min(1, t * 60) * 0.7
    }
    for (let k = 0; k < 7; k++) d[floor((0.011 + 0.071 * random()) * rate)] += 0.5 * (random() - 0.5)
  }
  return out
}

/* ---- the score ---- */
const modes = {
  major: [0, 2, 4, 5, 7, 9, 11],
  mixo: [0, 2, 4, 5, 7, 9, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  minor: [0, 2, 3, 5, 7, 8, 10],
  sand: [0, 1, 4, 5, 7, 8, 10],
}
// root, mode, one chord per bar, tempo, beats, melody written in scale degrees (null rests, one value per half beat)
const _ = null
export const themes = {
  home: { root: 50, mode: 'major', chords: [0, 5, 3, 4, 0, 5, 3, 4], bpm: 78, beats: 4, tune: [4, _, 2, _, 4, 5, 4, _, 2, _, _, _, 0, _, 1, _, 2, _, 3, _, 5, _, 4, _, 1, _, _, _, _, _, _, _, 4, _, 2, _, 4, 5, 7, _, 5, _, _, _, 4, _, 2, _, 3, _, 5, 4, 3, _, 1, _, 0, _, _, _, _, _, _, _], lead: 'pluck' },
  night: { root: 50, mode: 'minor', chords: [0, 5, 2, 6, 0, 3, 5, 4], bpm: 60, beats: 4, tune: [_, _, 4, _, _, 2, _, _, _, _, 0, _, _, _, _, _, _, _, 4, _, 6, _, 4, _, 3, _, _, _, _, _, _, _, _, _, 4, _, _, 7, _, _, _, _, 5, _, 3, _, _, _, 2, _, _, _, 1, _, _, _, _, _, _, _, _, _, _, _], lead: 'pluck' },
  0: { root: 50, mode: 'mixo', chords: [0, 6, 3, 0, 0, 6, 3, 4], bpm: 88, beats: 4, tune: [0, _, 4, _, 4, _, 3, 4, 6, _, 4, _, _, _, 3, _, 5, _, 3, _, 5, 6, 7, _, 4, _, _, _, _, _, _, _, 7, _, 6, _, 4, _, 3, 4, 6, _, _, _, 3, _, 1, _, 3, _, 5, _, 4, 3, 1, _, 0, _, _, _, _, _, _, _], lead: 'whistle' },
  1: { root: 55, mode: 'major', chords: [0, 2, 5, 3, 0, 2, 3, 4], bpm: 70, beats: 4, tune: [2, _, _, 4, _, _, 2, _, 1, _, _, 2, _, _, _, _, 0, _, _, 2, _, _, 4, _, 5, _, 4, _, _, _, _, _, 2, _, _, 4, _, _, 7, _, 6, _, _, 4, _, _, _, _, 5, _, 4, _, 2, _, 1, _, 1, _, _, _, _, _, _, _], lead: 'pluck' },
  2: { root: 57, mode: 'lydian', chords: [0, 1, 0, 4, 5, 1, 3, 4], bpm: 64, beats: 3, tune: [4, _, _, _, 2, _, 3, _, _, _, 1, _, 2, _, 4, _, 7, _, 4, _, _, _, _, _, 5, _, _, _, 4, _, 3, _, _, _, 5, _, 3, _, 2, _, 0, _, 1, _, _, _, _, _], lead: 'whistle' },
  3: { root: 52, mode: 'dorian', chords: [0, 3, 0, 6, 0, 3, 6, 0], bpm: 74, beats: 4, tune: [0, _, 2, 3, 4, _, _, _, 5, _, 4, 3, _, _, 1, _, 2, _, 0, _, _, _, _, _, 1, _, _, _, _, _, _, _, 4, _, 6, _, 7, _, 6, 4, 5, _, _, _, 3, _, _, _, 4, 3, 1, _, 3, _, 1, _, 0, _, _, _, _, _, _, _], lead: 'pluck' },
  4: { root: 48, mode: 'minor', chords: [0, 5, 6, 0, 3, 5, 6, 4], bpm: 62, beats: 4, tune: [0, _, _, _, 4, _, _, _, 5, _, _, 4, 2, _, _, _, 3, _, _, _, 6, _, 4, _, 4, _, _, _, _, _, _, _, 7, _, _, _, 5, _, _, _, 4, _, _, 5, 7, _, _, _, 6, _, 4, _, 3, _, _, _, 4, _, _, _, _, _, _, _], lead: 'whistle' },
  5: { root: 54, mode: 'minor', chords: [0, 5, 0, 3, 0, 5, 1, 4], bpm: 54, beats: 4, tune: [_, _, 7, _, 4, _, _, 8, _, _, 7, _, 5, _, _, _, _, _, 4, _, 2, _, _, 7, _, _, 5, _, _, _, _, _, _, _, 9, _, 7, _, _, 4, _, _, 5, _, _, 7, _, _, _, _, 3, _, 5, _, 4, _, _, _, _, _, _, _, _, _], lead: 'bell' },
  6: { root: 50, mode: 'sand', chords: [0, 1, 0, 6, 0, 1, 3, 0], bpm: 82, beats: 4, tune: [0, _, 1, 2, _, 1, 0, _, 1, _, 3, 2, 1, _, _, _, 4, _, 5, 4, 3, _, 2, _, 1, _, _, _, _, _, _, _, 4, _, _, 5, 4, 3, 2, _, 5, _, 4, _, 3, _, _, _, 3, 2, 1, _, 2, _, 1, _, 0, _, _, _, _, _, _, _], lead: 'whistle' },
  7: { root: 53, mode: 'major', chords: [0, 3, 1, 4, 0, 5, 3, 4], bpm: 96, beats: 3, tune: [4, _, 4, 5, 4, _, 3, _, 5, _, _, _, 1, _, 1, 2, 3, _, 4, _, _, _, _, _, 2, _, 4, _, 7, _, 5, _, 4, _, 2, _, 3, _, 5, 4, 3, _, 1, _, _, _, _, _], lead: 'pluck' },
  fight: { root: 50, mode: 'minor', chords: [0, 0, 5, 6, 0, 0, 3, 4], bpm: 132, beats: 4, tune: [0, _, _, 0, _, 2, _, _, 4, _, _, 3, _, 2, _, _, 5, _, _, 4, _, 2, _, _, 6, _, _, 4, _, 1, _, _, 7, _, _, 7, _, 6, _, _, 4, _, _, 3, _, 4, _, _, 3, _, 5, _, 7, _, 5, _, 4, _, _, _, 6, _, 4, _], lead: 'pluck' },
  mother: { root: 48, mode: 'sand', chords: [0, 1, 0, 5, 0, 1, 3, 1], bpm: 144, beats: 4, tune: [0, _, 0, _, 3, _, 2, _, 1, _, _, 1, _, 2, _, _, 4, _, 4, _, 5, _, 4, _, 5, _, 3, _, 1, _, _, _, 7, _, 7, _, 8, _, 7, _, 8, _, _, 5, _, 4, _, _, 3, _, 5, _, 7, _, 8, _, 8, _, 7, _, 5, _, 4, _], lead: 'whistle' },
}

export function makeAudio(given) {
  const Context = window.AudioContext || window.webkitAudioContext
  let ctx = given || null,
    muted = false,
    sounds = null,
    master,
    fxBus,
    airBus,
    tune,
    tone,
    room,
    loops = {},
    heard = {},
    drawn = null,
    listener = { x: 0, z: 0, yaw: 0 }
  const asleep = () => !given && ctx.state !== 'running'
  // Drawing the waves takes a moment, so the loading screen does it ahead of the first touch.
  const prepare = () => (drawn ??= drawings(rate))
  function build() {
    master = ctx.createGain()
    const guard = ctx.createDynamicsCompressor()
    guard.threshold.value = -11
    guard.knee.value = 9
    guard.ratio.value = 5
    guard.attack.value = 0.004
    guard.release.value = 0.2
    master.connect(guard).connect(ctx.destination)
    master.gain.value = muted ? 0 : 0.8
    const bus = (v) => {
      const g = ctx.createGain()
      g.gain.value = v
      g.connect(master)
      return g
    }
    fxBus = bus(0.75)
    airBus = bus(0.55)
    tune = ctx.createGain()
    tune.gain.value = 0.6
    tone = ctx.createBiquadFilter()
    tone.type = 'lowpass'
    tone.frequency.value = 9000
    tune.connect(tone).connect(master)
    room = ctx.createGain()
    const verb = ctx.createConvolver(),
      wave = hall(ctx.sampleRate),
      buf = ctx.createBuffer(2, wave[0].length, ctx.sampleRate)
    wave.forEach((d, i) => buf.copyToChannel(d, i))
    verb.normalize = true
    verb.buffer = buf
    room.connect(verb).connect(master)
    room.gain.value = 0.55
    sounds = {}
    const all = prepare()
    for (const k in all) {
      const b = ctx.createBuffer(1, all[k].length, rate)
      b.copyToChannel(all[k], 0)
      sounds[k] = b
    }
    drawn = null
    for (const k of ['wind', 'leaves', 'water', 'rain', 'night', 'fire', 'ink']) {
      const s = ctx.createBufferSource(),
        g = ctx.createGain(),
        p = ctx.createStereoPanner()
      s.buffer = sounds['loop.' + k]
      s.loop = true
      s.loopStart = 0
      g.gain.value = 0
      s.connect(g).connect(p).connect(airBus)
      s.start()
      loops[k] = { gain: g.gain, pan: p.pan, rate: s.playbackRate, v: 0 }
    }
  }
  function unlock() {
    if (!ctx) {
      if (!Context) return
      ctx = new Context({ latencyHint: 'interactive' })
    }
    if (!sounds) build()
    if (!given && ctx.state === 'suspended') ctx.resume()
  }
  function play(name, o = {}) {
    if (!sounds?.[name] || muted || asleep()) return
    const t = ctx.currentTime + (o.wait || 0)
    // The same sound twice in one breath only makes noise.
    if (heard[name] > t - (o.gap ?? 0.035)) return
    heard[name] = t
    let v = o.v ?? 1,
      pan = o.pan || 0
    if (o.x !== undefined) {
      const dx = o.x - listener.x,
        dz = o.z - listener.z,
        d = Math.hypot(dx, dz)
      v *= 1 / (1 + (d / (o.reach || 9)) ** 2)
      pan = clamp(((dx * cos(listener.yaw) - dz * sin(listener.yaw)) / (d + 4)) * 0.8, -0.8, 0.8)
    }
    if (v < 0.012) return
    const s = ctx.createBufferSource(),
      g = ctx.createGain(),
      p = ctx.createStereoPanner()
    s.buffer = sounds[name]
    s.playbackRate.value = (o.rate || 1) * (1 + (random() - 0.5) * (o.vary ?? 0.12))
    g.gain.value = v
    p.pan.value = pan
    s.connect(g).connect(p)
    p.connect(o.music ? tune : fxBus)
    if (o.wet !== 0) {
      const w = ctx.createGain()
      w.gain.value = o.wet ?? 0.25
      p.connect(w).connect(room)
    }
    s.start(t)
  }
  /* ---- instruments ---- */
  function pluck(m, t, v, wet = 0.4) {
    const base = clamp(38 + 6 * Math.round((m - 38) / 6), 38, 86)
    const s = ctx.createBufferSource(),
      g = ctx.createGain()
    s.buffer = sounds['pluck' + base]
    s.playbackRate.value = pow(2, (m - base) / 12)
    g.gain.value = v
    s.connect(g).connect(tune)
    const w = ctx.createGain()
    w.gain.value = wet
    g.connect(w).connect(room)
    s.start(t)
  }
  function voice(type, m, t, long, v, o = {}) {
    const w = ctx.createOscillator(),
      g = ctx.createGain(),
      a = o.attack ?? 0.05,
      r = o.release ?? 0.2
    w.type = type
    w.frequency.value = hz(m)
    if (o.detune) w.detune.value = o.detune
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(v, t + a)
    g.gain.setValueAtTime(v, max(t + a, t + long - r * 0.5))
    g.gain.setTargetAtTime(0, max(t + a, t + long - r * 0.5), r * 0.4)
    let last = w
    if (o.cut) {
      const f = ctx.createBiquadFilter()
      f.type = 'lowpass'
      f.frequency.setValueAtTime(o.cut * 0.6, t)
      f.frequency.linearRampToValueAtTime(o.cut, t + a * 1.3)
      f.Q.value = 0.4
      last = w.connect(f)
    }
    if (o.vibrato) {
      const l = ctx.createOscillator(),
        k = ctx.createGain()
      l.frequency.value = 5.1
      k.gain.setValueAtTime(0, t)
      k.gain.linearRampToValueAtTime(o.vibrato, t + min(long, 0.5))
      l.connect(k).connect(w.detune)
      l.start(t)
      l.stop(t + long + r * 2)
    }
    last.connect(g).connect(tune)
    if (o.wet) {
      const e = ctx.createGain()
      e.gain.value = o.wet
      g.connect(e).connect(room)
    }
    w.start(t)
    w.stop(t + long + r * 2.4)
  }
  const whistle = (m, t, long, v) => {
    voice('sine', m, t, long, v, { attack: 0.055, release: 0.16, vibrato: 13, wet: 0.7 })
    voice('triangle', m + 12, t, long * 0.8, v * 0.08, { attack: 0.03, release: 0.1, wet: 0.5 })
  }
  const chime = (m, t, v) => {
    voice('sine', m, t, 0.05, v, { attack: 0.004, release: 1.7, wet: 1 })
    voice('sine', m + 19.02, t, 0.03, v * 0.3, { attack: 0.003, release: 0.6, wet: 0.8 })
  }
  // A short answer from the garden: every message has its own note.
  function note(f, long = 1, v = 0.2) {
    if (!sounds || !f || muted || asleep()) return
    const m = 69 + 12 * Math.log2(f / 440),
      t = ctx.currentTime + 0.01
    if (m < 52) {
      voice('triangle', m, t, long * 0.4, v * 0.9, { attack: 0.02, release: 0.5, wet: 0.5 })
      voice('sine', m - 12, t, long * 0.4, v, { attack: 0.02, release: 0.5 })
    } else chime(m, t, v)
  }
  /* ---- the musician: writes a few beats ahead of the clock ---- */
  const song = { key: '', next: 0, step: 0, bar: 0, rest: 0, turn: 0, heat: 0 }
  const degree = (th, d) => {
    const s = modes[th.mode],
      o = floor(d / 7)
    return th.root + s[d - o * 7] + 12 * o
  }
  function bar(th, half, t0, k, heat, notes) {
    // k: half beat inside the eight-bar phrase.
    const per = th.beats * 2,
      b = floor(k / per),
      q = k % per,
      chord = th.chords[b],
      fight = th === themes.fight || th === themes.mother
    if (q === 0) {
      const long = per * half
      for (const [i, d] of [0, 2, 4].entries())
        for (const side of [-6, 6]) voice('sawtooth', degree(th, chord + d) + (i === 0 ? 0 : 0), t0, long, fight ? 0.028 : 0.019, { attack: fight ? 0.12 : long * 0.3, release: fight ? 0.3 : 1.1, cut: fight ? 1500 : 760, detune: side, wet: 0.5 })
      voice('triangle', degree(th, chord) - 12, t0, long * 0.9, fight ? 0 : 0.07, { attack: 0.08, release: 0.5 })
    }
    if (fight) {
      const p = [1, 0, 0, 1, 0, 0, 1, 0][q]
      voice('triangle', degree(th, chord) - 12 + (q % 4 === 3 ? 12 : 0), t0, half * 0.8, 0.12, { attack: 0.008, release: 0.06, cut: 900 })
      if (p) play('tom', { music: 1, v: q ? 0.5 : 0.7, wait: t0 - ctx.currentTime, vary: 0.03, rate: q === 6 ? 1.35 : 1, gap: 0.01, wet: 0.35 })
      if (q % 4 === 2) play('slap', { music: 1, v: 0.55, wait: t0 - ctx.currentTime, gap: 0.01 })
      play('shake', { music: 1, v: q % 2 ? 0.2 : 0.34, wait: t0 - ctx.currentTime, gap: 0.01, wet: 0.1 })
    } else {
      // The harp accompanies with a broken chord, never the same from verse to verse.
      const shape = song.turn % 2 ? [0, 4, 7, 9, 7, 4] : [0, 2, 4, 7, 4, 2]
      if ((q * 7 + song.turn * 3) % 5 !== 1) pluck(degree(th, chord + shape[q % 6]), t0 + random() * 0.012, (q ? 0.26 : 0.38) * (0.8 + 0.4 * random()))
      if (heat > 0.3 && q % 4 === 0) play('tom', { music: 1, v: 0.34 * heat, wait: t0 - ctx.currentTime, vary: 0.02, gap: 0.01 })
    }
    const d = th.tune[k]
    if (d !== null && d !== undefined && (song.turn % 3 !== 2 || fight)) {
      let long = 1
      while (th.tune[k + long] === null && long < 5) long++
      // Each note found in the garden lets the home melody say a little more.
      if (th === themes.home && notes < 7 && k % 7 > notes) return
      const m = degree(th, d) + (th.root > 52 ? 12 : 12)
      if (th.lead === 'whistle') whistle(m, t0, long * half * 0.92, 0.12)
      else if (th.lead === 'bell') chime(m + 12, t0, 0.085)
      else {
        pluck(m, t0, fight ? 0.62 : 0.7, 0.55)
        if (fight) voice('sawtooth', m, t0, half * long * 0.8, 0.05, { attack: 0.02, release: 0.1, cut: 2100, wet: 0.4 })
      }
    }
  }
  function compose(s) {
    const key = s.fight === 2 ? 'mother' : s.fight ? 'fight' : s.land >= 0 && !(s.night > 0.6 && s.land !== 5) ? String(s.land) : s.night > 0.6 ? 'night' : 'home'
    const th = themes[key],
      now = ctx.currentTime
    if (key !== song.key) {
      const urgent = key === 'fight' || key === 'mother' || song.key === 'fight' || song.key === 'mother'
      if (urgent || song.step % 8 === 0 || !song.key) {
        song.key = key
        song.step = 0
        song.turn = 0
        song.rest = 0
        song.next = max(now + (urgent ? 0.06 : 1.2), urgent ? 0 : song.next)
      }
    }
    if (song.next < now - 0.4) song.next = now + 0.08
    const cur = themes[song.key] || th,
      half = 30 / cur.bpm,
      total = cur.beats * 16
    while (song.next < now + 0.22) {
      if (song.rest > 0) song.rest--
      else {
        bar(cur, half, song.next, song.step, s.threat || 0, s.notes ?? 7)
        song.step++
        if (song.step >= total) {
          song.step = 0
          song.turn++
          // Silence is part of the walk: the garden speaks between two verses.
          if (!s.fight && song.turn % 2 === 0) song.rest = 18 + floor(random() * 26)
        }
      }
      song.next += half
    }
  }
  /* ---- once per frame ---- */
  let birds = 3,
    beat = 0,
    soft = 1
  function update(s, dt) {
    if (!sounds || asleep() || muted) return
    Object.assign(listener, { x: s.x, z: s.z, yaw: s.yaw })
    const k = min(1, dt * 2.6)
    const aims = {
      wind: 0.05 + 0.13 * s.gust + 0.42 * (s.glide || 0) + 0.06 * (s.fast || 0),
      leaves: (0.16 + 0.55 * s.gust) * (s.land === 6 ? 0.25 : 1),
      water: 0.75 * (s.water || 0),
      rain: 0.6 * s.rain,
      night: 0.85 * s.night * (1 - s.rain) * (s.fight ? 0.3 : 1),
      fire: 0.7 * (s.fire || 0),
      ink: 0.4 * (s.ink || 0),
    }
    for (const n in aims) {
      const l = loops[n]
      l.v += (aims[n] - l.v) * k
      l.gain.setTargetAtTime(l.v, ctx.currentTime, 0.06)
    }
    loops.wind.rate.setTargetAtTime(0.85 + 0.3 * s.gust + 0.35 * (s.glide || 0), ctx.currentTime, 0.3)
    const quiet = s.paused ? 0.35 : 1
    soft += (quiet - soft) * min(1, dt * 5)
    tune.gain.setTargetAtTime(0.6 * soft * (s.fight ? 0.95 : 1), ctx.currentTime, 0.08)
    tone.frequency.setTargetAtTime(s.paused ? 900 : 9000, ctx.currentTime, 0.12)
    // Birds by day: a little phrase, somewhere in the branches.
    birds -= dt
    if (birds < 0) {
      birds = 1.6 + random() * 5
      if (s.night < 0.4 && s.rain < 0.4 && !s.fight && s.land !== 5) {
        const pan = random() * 1.6 - 0.8,
          base = 82 + random() * 16,
          n = 2 + floor(random() * 5),
          up = random() < 0.5
        let t = ctx.currentTime + 0.05
        const v = 0.012 + random() * 0.024
        const p = ctx.createStereoPanner(),
          g = ctx.createGain()
        p.pan.value = pan
        g.gain.value = 0.55
        p.connect(airBus)
        p.connect(g).connect(room)
        for (let i = 0; i < n; i++) {
          const w = ctx.createOscillator(),
            e = ctx.createGain(),
            f = hz(base + (up ? i : -i) * 1.7 + random() * 2),
            l = 0.05 + random() * 0.09
          w.frequency.setValueAtTime(f, t)
          w.frequency.exponentialRampToValueAtTime(f * (random() < 0.5 ? 1.32 : 0.76), t + l)
          e.gain.setValueAtTime(0, t)
          e.gain.linearRampToValueAtTime(v, t + l * 0.3)
          e.gain.linearRampToValueAtTime(0, t + l)
          w.connect(e).connect(p)
          w.start(t)
          w.stop(t + l + 0.02)
          t += l + 0.03 + random() * 0.08
        }
      } else if (s.night > 0.6 && random() < 0.3 && !s.fight) {
        // An owl, far away.
        const t = ctx.currentTime + 0.05
        for (const [a, l] of [[0, 0.32], [0.62, 0.16], [0.86, 0.5]]) voice('sine', 57 + random() * 0.3, t + a, l, 0.028, { attack: 0.08, release: 0.2, vibrato: 9, wet: 1.6 })
      }
    }
    beat -= dt
    if (s.heart > 0.05 && beat < 0) {
      play('pulse', { v: 1.1 * s.heart, wet: 0.2, vary: 0.02 })
      beat = s.fight ? 0.62 : 1.15
    }
    compose(s)
  }
  /* ---- names used by the game ---- */
  const calls = {
    step(kind, who, speed) {
      const name = 'step.' + (kind === 'water' ? 'water' : steps[kind] ? kind : 'soil') + floor(random() * 4)
      play(name, { v: (0.16 + min(1, speed / 9) * 0.34) * (who ? 0.6 : 1), wet: 0.12, gap: 0.05, pan: random() * 0.2 - 0.1 })
    },
    land(kind, who, hard) {
      calls.step(kind, who, 9)
      play('tom', { v: 0.16 + 0.35 * hard, rate: 1.4, wet: 0.1 })
    },
    dash: () => play('dash', { v: 0.6 }),
    swing: (_, who, combo) => play('swing' + (combo || 0), { v: 0.8, rate: 1 - (combo === 2 ? 0.14 : 0) }),
    hurt: () => play('hurt', { v: 1 }),
    skid: (kind) => (calls.step(kind, 0, 9), play('dash', { v: 0.42, rate: 0.62 }), play('dash', { v: 0.2, rate: 1.5 })),
    flip: () => play('swing0', { v: 0.42, rate: 0.72 }),
    yawn: (_, who) => play('yawn', { v: who ? 0.24 : 0.36, wet: 0.2 }),
    shake: () => (play('ruffle', { v: 0.6, wet: 0.15 }), play('step.water1', { v: 0.45, rate: 1.3 })),
    mount: () => (play('chirr', { v: 0.5 }), play('dash', { v: 0.4, rate: 0.8 })),
    dismount: () => play('chirr', { v: 0.3, rate: 0.8 }),
    dew() {
      const t = ctx.currentTime
      ;[74, 78, 81, 86].forEach((m, i) => chime(m, t + i * 0.07, 0.13))
    },
    hit: (o) => play('hit', { ...o, v: 0.95, gap: 0.05 }),
    kill: (o) => (play('kill', { ...o, v: 0.8 }), play('hit', { ...o, v: 0.6, rate: 0.7 })),
    wind: (o) => play(o.kind === 'imp' ? 'chirr' : 'growl', { ...o, v: 0.55, rate: o.kind === 'slug' ? 0.7 : 1.1, gap: 0.18 }),
    root: (o) => (play('hit', { ...o, v: 0.8, rate: 0.72 }), play('spike', { ...o, v: 0.4, rate: 1.3 })),
    snap: (o) => (play('crack', { ...o, v: 1.1, reach: 20 }), play('boom', { ...o, v: 0.6, reach: 20 })),
    ring: (o) => play('boom', { ...o, v: 1, reach: 22, gap: 0.1 }),
    spike: (o) => play('spike', { ...o, v: 0.75, reach: 14, gap: 0.09 }),
    open: (o) => (play('growl', { ...o, v: 0.8, rate: 0.55, reach: 24 }), play('crack', { ...o, v: 0.45, rate: 1.4, reach: 24 })),
    wave() {
      play('boom', { v: 1 })
      play('crack', { v: 0.8, rate: 0.8 })
      const t = ctx.currentTime
      ;[50, 57, 62, 66, 69, 74, 78, 81].forEach((m, i) => {
        whistle(m + 12, t + 0.5 + i * 0.16, 3.4 - i * 0.16, 0.05)
        pluck(m, t + 0.5 + i * 0.16, 0.3, 0.8)
      })
    },
    splash: () => (play('step.water0', { v: 0.9, rate: 0.7 }), play('step.water2', { v: 0.6, rate: 0.5 })),
    kindle: (o) => play('kindle', { ...o, v: 1 }),
    gather: () => play('gather', { v: 0.7, rate: 1 + random() * 0.2 }),
    seed: (o) => play('pop', { ...o, v: 0.4, rate: 1.3, gap: 0.04 }),
    shot: (o) => play('pop', { ...o, v: 0.6, rate: 0.85, reach: 13, gap: 0.05 }),
    launch: (o) => play('fling', { ...o, v: 0.85, reach: 16 }),
    boom: (o) => (play('boom', { ...o, v: 0.75, rate: 1.35, reach: 18, gap: 0.12 }), play('spike', { ...o, v: 0.5, rate: 0.8, reach: 14 })),
    hammer: (o) => play('knock' + floor(random() * 3), { ...o, v: 0.55, reach: 8, gap: 0.12 }),
    place: (o) => (play('plant', { ...o, v: 0.9, reach: 14 }), play('knock1', { ...o, v: 0.4, wait: 0.09 })),
    done(o) {
      play('knock2', { ...o, v: 0.6, reach: 14 })
      const t = ctx.currentTime,
        near = 1 / (1 + (Math.hypot(o.x - listener.x, o.z - listener.z) / 18) ** 2)
      ;[69, 74, 78].forEach((m, i) => pluck(m, t + 0.05 + i * 0.09, 0.32 * near, 0.7))
    },
    crack: (o) => play('crack', { ...o, v: 0.5, rate: 1.5, reach: 12, gap: 0.1 }),
    ruin: (o) => (play('crack', { ...o, v: 0.95, rate: 0.85, reach: 18 }), play('plant', { ...o, v: 0.8, rate: 0.7, reach: 18 })),
    thud: (o) => (play('plant', { ...o, v: 1, rate: 0.62, reach: 20, gap: 0.1 }), play('boom', { ...o, v: 0.4, rate: 1.7, reach: 20 })),
    horn: (o) => play('horn', { v: o.red ? 0.75 : 0.5, rate: o.red ? 0.75 : 1, wet: 0.9, vary: 0.01 }),
    grow() {
      play('crack', { v: 0.7, rate: 0.6 })
      play('boom', { v: 0.7, rate: 0.9 })
      const t = ctx.currentTime
      ;[50, 57, 62, 66, 69, 74, 78, 81, 86].forEach((m, i) => pluck(m, t + 0.25 + i * 0.14, 0.42, 0.8))
      ;[74, 78, 81].forEach((m) => whistle(m, t + 1.5, 1.8, 0.05))
    },
    ui: () => play('tick', { v: 0.4, wet: 0.1, vary: 0.05 }),
    banner() {
      const t = ctx.currentTime
      ;[62, 69, 74].forEach((m, i) => pluck(m, t + i * 0.13, 0.34, 0.9))
    },
  }
  return {
    prepare,
    unlock,
    update,
    note,
    call: (name, ...a) => sounds && !muted && !asleep() && calls[name]?.(...a),
    sleep: () => ctx?.suspend?.(),
    wake: () => sounds && ctx.resume?.(),
    get ready() {
      return !!sounds
    },
    get muted() {
      return muted
    },
    set muted(v) {
      muted = v
      if (master) master.gain.setTargetAtTime(v ? 0 : 0.8, ctx.currentTime, 0.04)
    },
  }
}
