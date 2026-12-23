import * as T from 'three'
import { floor, clamp } from './world.js'
import { beast, bonesOf } from './assets.js'
import { skeleton, reach, Chain, ease, mix, sat } from './rig.js'
import { lambert } from './matter.js'

const { sin, cos, abs, PI, exp, max, min, hypot } = Math
const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const e = new T.Euler()
const turn = (bone, x, y, z) => bone.quaternion.setFromEuler(e.set(x, y, z))

// Chitin, bark and slime share one shader. The alpha of the coat stores the inner glow.
export function hide(o = {}) {
  const state = { value: new T.Vector4(0, 1, 0, 0) }
  const m = lambert(
    {},
    {
      key: 'hide' + (o.key || ''),
      gloss: o.gloss ?? 0.5,
      sharp: o.sharp ?? 30,
      rim: 0.45,
      extra: {
        uniforms: { state },
        vertexHead: 'attribute vec4 coat;varying vec4 vCoat;varying vec3 vRest;\n',
        vertex: 'vCoat=coat;vRest=position;\n',
        head: `varying vec4 vCoat;varying vec3 vRest;uniform vec4 state;
        float fibre(vec3 p){return .5+.22*sin(p.x+1.8*sin(p.y+p.z*.4))+.2*sin(p.z*1.3+1.6*sin(p.y*1.4-p.x*.5))+.12*sin((p.x+p.z)*2.3+p.y*3.);}
        float hideNoise(vec3 p){return .5+.25*(sin(p.x*9.+p.y*5.)+sin(p.y*11.-p.z*7.)*sin(p.z*13.+p.x*4.));}`,
        color: `diffuseColor.rgb=pow(vCoat.rgb,vec3(2.2));
        float melt=hideNoise(vRest)-state.z*1.12+.06;
        if(state.z>.001&&melt<0.)discard;`,
        normal: ['heart', 'knot', 'vine', 'thorn'].includes(o.key)
          ? `{
          // Old bramble bark: long fibres that run up the stem, broken by small knots.
          vec3 q=vRest*vec3(17.,3.2,17.);
          float e=.05;
          vec3 g=vec3(fibre(q+vec3(e,0.,0.))-fibre(q),(fibre(q+vec3(0.,e,0.))-fibre(q))*.4,fibre(q+vec3(0.,0.,e))-fibre(q))/e;
          float f=fibre(q);
          if(vCoat.a<.3){normal=normalize(normal-(viewMatrix*vec4(g,0.)).xyz*.34);diffuseColor.rgb*=.62+.75*f;}
        }`
          : '',
        light: `
        float ember=vCoat.a*(.7+.3*sin(air[0].w*3.1+vRest.y*2.+vRest.x*3.))*state.y;
        ${
          o.key === 'heart'
            ? `if(vCoat.a>.3){
          // The flesh of the heart: dark cells, bright veins between them, light that climbs with each beat.
          vec3 q=vRest*5.5+vec3(0.,air[0].w*-.35,0.);
          float cells=abs(sin(q.x+1.7*sin(q.z*.8))+sin(q.y*1.1+1.3*sin(q.x*.7))+sin(q.z*1.2+1.5*sin(q.y*.9)));
          float vein=smoothstep(.75,.0,cells);
          float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
          outgoingLight=vec3(.34,.035,.012)*(.5+outgoingLight*.5)+(vec3(1.5,.26,.03)*(.1+edge*.7)+vec3(3.,.92,.13)*vein)*(.35+ember*.55);
        }`
            : 'outgoingLight+=diffuseColor.rgb*min(ember,1.3)*2.4;'
        }
        if(state.z>.001)outgoingLight+=vec3(2.6,.9,.2)*smoothstep(.13,.0,melt);
        outgoingLight=mix(outgoingLight,vec3(1.7,1.45,1.25),state.x);`,
      },
    },
  )
  m.userData.state = state.value
  return m
}
function build(name, o) {
  const root = new T.Group(),
    body = new T.Group()
  root.add(body)
  const rig = skeleton(bonesOf(name), body)
  const material = hide(o)
  const mesh = new T.SkinnedMesh(beast(name), material)
  mesh.castShadow = mesh.receiveShadow = true
  mesh.frustumCulled = false
  mesh.bind(rig.skeleton, new T.Matrix4())
  body.add(mesh)
  return { root, body, mesh, rig, B: rig.by, state: material.userData.state }
}
/* Feet stay where they were put down until the body has moved on.
   Two groups take turns, so the animal is always held up. */
class Walker {
  constructor(B, legs, o = {}) {
    this.legs = legs.map(([name, group]) => ({
      upper: B['up' + name],
      lower: B['lo' + name],
      tip: B['ti' + name],
      home: B['ti' + name].userData.bind.clone().setY(0),
      group,
      at: vec(),
      from: vec(),
      to: vec(),
      t: 1,
      side: name[0] === 'L' ? -1 : 1,
      row: Number(name[1]),
    }))
    this.o = { limit: 0.34, lift: 0.26, ...o }
    this.pole = vec()
    this.goal = vec()
    this.placed = false
    this.sway = 0
  }
  update(root, dt, speed, pose) {
    const s = root.scale.x,
      { limit, lift } = this.o,
      busy = [0, 0]
    for (const l of this.legs) if (l.t < 1) busy[l.group]++
    const time = clamp(0.19 - speed * 0.011, 0.065, 0.19)
    for (const l of this.legs) {
      const g = this.goal.copy(l.home)
      g.z += min(speed * 0.075, 0.55) / s
      g.applyMatrix4(root.matrixWorld)
      g.y = floor(g.x, g.z) + root.userData.high
      const d = hypot(g.x - l.at.x, g.z - l.at.z)
      if (!this.placed || d > 4 * s) {
        l.at.copy(g)
        l.t = 1
      } else if (l.t >= 1 && ((d > limit * s && !busy[1 - l.group]) || d > limit * s * 2.3)) {
        l.from.copy(l.at)
        l.t = 0
        busy[l.group]++
      }
      if (l.t < 1) {
        l.t = min(1, l.t + dt / time)
        l.to.copy(g)
        l.at.lerpVectors(l.from, l.to, ease(l.t))
        l.at.y += sin(PI * l.t) * lift * s
      }
      this.goal.copy(l.at)
      if (pose) pose(l, this.goal, root)
      this.pole.set(l.side * 0.45, 1, 0).applyQuaternion(root.quaternion)
      reach(l.upper, l.lower, l.tip, this.goal, this.pole)
    }
    this.placed = true
  }
}
// Values eased towards the current behaviour of the animal.
function mood() {
  return { wind: 0, lunge: 0, stun: 0, rise: 0, speed: 0, x: NaN, z: 0, hit: 0, turn: 0, a: 0, dead: 0 }
}
function feel(m, o, dt) {
  const k = 1 - exp(-14 * dt)
  if (Number.isNaN(m.x)) ((m.x = o.x), (m.z = o.z), (m.a = o.angle))
  const v = dt > 0 ? hypot(o.x - m.x, o.z - m.z) / dt : 0
  m.speed += (min(v, 16) - m.speed) * (1 - exp(-9 * dt))
  const da = Math.atan2(sin(o.angle - m.a), cos(o.angle - m.a))
  m.turn += ((dt > 0 ? clamp(da / dt / 6, -1, 1) : 0) - m.turn) * k
  m.x = o.x
  m.z = o.z
  m.a = o.angle
  // Garden creatures of the first quests strike when their timer restarts.
  const old = o.s === undefined ? sin(PI * clamp(1 - ((o.spider ? 1.5 : 2) - o.cool) / 0.31, 0, 1)) : 0
  m.wind += ((o.s === 'wind' ? 1 : 0) - m.wind) * (1 - exp(-11 * dt))
  m.lunge += (max(old, o.s === 'lunge' ? 1 : 0) - m.lunge) * (1 - exp(-24 * dt))
  m.stun += ((o.s === 'stun' ? 1 : 0) - m.stun) * k
  m.rise += ((o.s === 'rise' ? 1 : 0) - m.rise) * (o.s === 'rise' ? 1 : 1 - exp(-6 * dt))
  if (o.flash > 0) m.hit = 1
  m.hit = max(0, m.hit - dt * 6)
}
function finish(c, m, o, dt) {
  if (o.dying) m.dead = min(1, m.dead + dt / 0.85)
  else m.dead = 0
  c.state.x = m.hit * m.hit * 0.75 * (1 - m.dead)
  c.state.y = 1 + m.wind * 1.6 + m.lunge
  c.state.z = max(m.dead, m.rise * 0.45)
  c.mesh.visible = m.dead < 0.99
}

function spider() {
  const c = build('spider', { key: 'spider', gloss: 0.42, sharp: 26 }),
    { B, root, body } = c
  const legs = []
  for (let i = 0; i < 4; i++) legs.push(['L' + i, i % 2], ['R' + i, (i + 1) % 2])
  const walk = new Walker(B, legs, { limit: 0.4, lift: 0.3 }),
    m = mood()
  root.scale.setScalar(0.92)
  root.userData.high = 0
  root.userData.animate = (o, clock, dt) => {
    feel(m, o, dt)
    const t = clock + o.id * 1.7
    root.rotation.y = o.angle
    root.updateMatrixWorld(true)
    const rear = m.wind * 0.55 - m.lunge * 0.35
    body.position.y = 0.04 * sin(t * 2.2) * (1 - m.dead) + 0.03 * sin(t * m.speed * 3) - m.wind * 0.14 + m.lunge * 0.12 - m.dead * 0.42 - m.stun * 0.25 - m.rise * 0.4
    body.position.z = -m.wind * 0.35 + m.lunge * 0.4 + m.hit * -0.25
    turn(B.body, -rear + m.hit * -0.3, m.turn * 0.25 + 0.04 * sin(t * 9) * m.wind, 0.05 * sin(t * 1.7) + m.stun * 0.2 * sin(t * 18))
    B.body.position.copy(B.body.userData.rest)
    turn(B.belly, 0.08 * sin(t * 2.9) + m.wind * 0.35, m.turn * -0.4, 0)
    B.belly.scale.setScalar(1 + 0.025 * sin(t * 3.1))
    root.updateMatrixWorld(true)
    walk.update(root, dt, m.speed, (l, p) => {
      // The two front legs rise before the strike.
      const up = l.row === 0 ? max(m.wind, m.lunge * 0.6) : 0
      if (up > 0.01 || m.dead > 0) {
        const curl = m.dead
        const q = vec(l.side * mix(0.5, 0.2, curl), up * 1.5 + curl * 0.45, mix(1.35 + 0.2 * sin(t * 16 + l.side), 0.1, curl)).applyMatrix4(root.matrixWorld)
        p.lerp(q, max(up, curl))
      }
    })
    finish(c, m, o, dt)
  }
  return c
}
function slug() {
  const c = build('slug', { key: 'slug', gloss: 1.1, sharp: 60 }),
    { B, root, body } = c,
    m = mood()
  root.scale.setScalar(1.12)
  root.userData.high = 0
  const S = [0, 1, 2, 3, 4].map((i) => B['s' + i])
  const eyes = ['L', 'R'].map((k, i) => new Chain([B['eye' + k]], vec(i ? 0.1 : -0.1, 0.4, 0.15), { stiff: 160, damp: 7 }))
  let crawl = 0
  root.userData.animate = (o, clock, dt) => {
    feel(m, o, dt)
    const t = clock + o.id * 2.3
    crawl += dt * (1.2 + m.speed * 2.1)
    root.rotation.y = o.angle
    // A wave of muscle travels from the tail to the head.
    S.forEach((b, i) => {
      const w = sin(crawl * 2.4 - i * 1.25)
      b.position.copy(b.userData.rest)
      if (i) b.position.z *= 1 + 0.17 * w * min(1, 0.3 + m.speed * 0.4) - m.wind * 0.26 + m.lunge * 0.42 - m.dead * 0.25
      b.position.y += i ? 0 : -m.dead * 0.12
      turn(b, (i ? -0.05 : 0) * w - (i > 2 ? m.wind * 0.42 - m.lunge * 0.3 : 0) + (i > 3 ? 0.22 * m.lunge : 0), m.turn * 0.2 + 0.09 * sin(t * 0.9 - i * 0.7), 0.03 * w)
      const fat = 1 - 0.09 * w + m.wind * 0.12 - m.lunge * 0.12 + m.hit * 0.14
      b.scale.set(fat, fat * (1 - m.dead * 0.55), 1)
    })
    body.position.y = m.lunge * 0.22 - m.rise * 0.5
    root.updateMatrixWorld(true)
    turn(B.eyeL, 0.15 * sin(t * 1.7), 0, 0.12 * sin(t * 1.1))
    turn(B.eyeR, 0.15 * sin(t * 1.9 + 1), 0, 0.12 * sin(t * 1.3))
    eyes.forEach((v) => v.update(dt))
    finish(c, m, o, dt)
  }
  return c
}
function imp() {
  const c = build('imp', { key: 'imp', gloss: 0.12, sharp: 12 }),
    { B, root, body } = c,
    m = mood()
  root.scale.setScalar(1.22)
  root.userData.high = 0
  let phase = 0
  const at = vec(),
    pole = vec()
  root.userData.animate = (o, clock, dt) => {
    feel(m, o, dt)
    const t = clock * 1.1 + o.id * 1.9,
      go = sat(m.speed / 3),
      run = sat((m.speed - 2) / 4)
    phase += dt * (m.speed * 2.35)
    root.rotation.y = o.angle
    const hop = abs(sin(phase)) * 0.12 * run
    body.position.y = 0.02 * sin(t * 3.4) + hop - m.wind * 0.12 + m.lunge * 0.3 - m.rise * 0.9 - m.dead * 0.25
    body.position.z = -m.wind * 0.16 + m.lunge * 0.2
    B.body.position.copy(B.body.userData.rest)
    turn(B.body, 0.12 * go + 0.35 * run - m.wind * 0.4 + m.lunge * 0.75 - m.hit * 0.5 + m.dead * 1.2, 0.2 * sin(phase) * go, 0.1 * sin(phase) * go + m.stun * 0.25 * sin(t * 20))
    turn(B.head, -0.2 * run + m.wind * 0.35 - m.lunge * 0.6 + 0.06 * sin(t * 2.3), 0.35 * sin(t * 1.1) * (1 - go) - 0.12 * sin(phase) * go, 0.16 * sin(t * 1.7) * (1 - go))
    root.updateMatrixWorld(true)
    for (const [k, s] of [
      ['L', -1],
      ['R', 1],
    ]) {
      const a = phase + (s > 0 ? PI : 0),
        lift = max(0, sin(a)) * 0.16 * go,
        fz = cos(a) * 0.2 * go
      at.set(s * 0.12, 0.05 + lift, -0.02 + fz).applyMatrix4(root.matrixWorld)
      at.y += floor(at.x, at.z) - floor(root.position.x, root.position.z) + max(0, body.position.y - 0.05) * m.lunge * root.scale.x
      pole.set(s * 0.3, 0.1, 1).applyQuaternion(root.quaternion)
      reach(B['thigh' + k], B['shin' + k], B['foot' + k], at, pole)
      const threat = max(m.wind, m.lunge * 0.4)
      turn(B['arm' + k], -0.7 * run - threat * 1.7 + m.lunge * -1.1 + 0.4 * sin(a) * go, 0, s * (0.25 + 0.2 * sin(t * 2.6 + s) + threat * 0.6 + run * 0.4))
      turn(B['fore' + k], -0.5 - threat * 0.6 + m.lunge * 0.7, 0, 0)
      turn(B['hand' + k], 0.4 * sin(t * 12 + s) * m.wind - m.lunge * 0.5, 0, 0)
    }
    finish(c, m, o, dt)
  }
  return c
}
export function creature(kind) {
  const c = { spider, slug, imp }[kind]()
  c.root.userData.kind = kind
  return c.root
}
// The rose chafer that carries a fox across the lands.
export const saddle = 1.24
export function mount(tint = 0xffffff) {
  const c = build('beetle', { key: 'beetle', gloss: 1.25, sharp: 70 }),
    { B, root, body } = c
  c.mesh.material.color.set(tint)
  const walk = new Walker(
    B,
    [
      ['L0', 0],
      ['R1', 0],
      ['L2', 0],
      ['R0', 1],
      ['L1', 1],
      ['R2', 1],
    ],
    { limit: 0.62, lift: 0.34 },
  )
  root.scale.setScalar(0.86)
  root.userData.high = 0
  let show = 0,
    beat = 0,
    lean = 0,
    tilt = 0
  root.userData.sway = { y: 0, x: 0, z: 0 }
  root.userData.animate = (p, clock, dt) => {
    show += ((p.ride ? 1 : 0) - show) * (1 - exp(-10 * dt))
    root.visible = show > 0.03
    if (!root.visible) {
      walk.placed = false
      return
    }
    beat += dt * p.speed
    root.scale.setScalar(0.86 * (0.35 + 0.65 * ease(sat(show))))
    c.state.z = (1 - show) * 0.8
    const f = root.rotation.y,
      fore = floor(p.x + sin(f), p.z + cos(f)),
      aft = floor(p.x - sin(f), p.z - cos(f))
    const g = floor(p.x, p.z)
    tilt += (clamp(Math.atan2(aft - fore, 2), -0.45, 0.45) - tilt) * (1 - exp(-9 * dt))
    const da = Math.atan2(sin(p.angle - f), cos(p.angle - f))
    root.rotation.y += da * (1 - exp(-9 * dt))
    lean += (clamp(-da * 0.35, -0.2, 0.2) - lean) * (1 - exp(-7 * dt))
    root.position.set(p.x, g, p.z)
    root.userData.high = 0
    const bob = 0.035 * sin(beat * 2.2)
    body.position.y = bob + p.y / root.scale.x
    turn(B.body, tilt + 0.02 * sin(beat * 2.2 + 1), 0, lean + 0.025 * sin(beat * 1.1))
    turn(B.head, 0.05 * sin(clock * 1.7) - 0.04 * sin(beat * 2.2), clamp(da, -0.35, 0.35), 0)
    Object.assign(root.userData.sway, { y: (bob + p.y / 0.86) * 0.86, x: tilt, z: lean })
    root.updateMatrixWorld(true)
    walk.update(root, dt, p.speed, (l, q) => {
      if (p.y > 0) q.y += p.y
    })
  }
  return c
}
// The flower of thorns. Petals open on a burning core.
export function heart() {
  const c = build('heart', { key: 'heart', gloss: 0.07, sharp: 12 }),
    { B, root } = c
  let open = 0,
    hit = 0,
    life = 0
  root.userData.high = 0
  root.userData.open = () => open
  root.userData.pose = (o, clock, dt) => {
    // o: open 0..1, flash, rage, tension (before a blow), awake
    open += (o.open - open) * (1 - exp(-(o.open > open ? 6 : 9) * dt))
    if (o.flash > 0) hit = 1
    hit = max(0, hit - dt * 5)
    life += dt * (1.6 + o.rage * 1.1 + o.awake)
    const pulse = max(0, sin(life * 2)) ** 6 + 0.6 * max(0, sin(life * 2 - 0.7)) ** 6
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * PI) / 5,
        b = B['p' + i]
      const w = open * (1.02 + 0.05 * sin(clock * 2.1 + i)) + 0.035 * sin(clock * 1.3 + i * 1.9) * (1 + o.awake) + o.tension * 0.09 * sin(clock * 31 + i) - pulse * 0.02 - hit * 0.12 * open
      b.quaternion.setFromAxisAngle(vec(cos(a), 0, -sin(a)), w)
    }
    B.core.scale.setScalar(1 + pulse * 0.09 - hit * 0.12)
    B.base.scale.set(1 + o.tension * 0.03, 1 - o.tension * 0.05, 1 + o.tension * 0.03)
    c.state.x = hit * hit * 0.5
    c.state.y = 0.35 + o.awake * 0.65 + open * 1.1 + o.tension * 1.2 + pulse * 0.4
    c.state.z = o.melt || 0
    c.mesh.visible = c.state.z < 0.98
  }
  return c
}
// A long thorny arm. pose(bend, twist) curls it from the root to the tip.
export function arm() {
  const c = build('vine', { key: 'vine', gloss: 0.07, sharp: 12 })
  const bones = Array.from({ length: 8 }, (_, i) => c.B['v' + i])
  c.root.userData.pose = (curl) => bones.forEach((b, i) => turn(b, ...curl(i)))
  return c
}
