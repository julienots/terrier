import * as T from 'three'
import { floor, clamp } from './world.js'
import { beast, bonesOf } from './assets.js'
import { skeleton, reach, Chain, ease, mix, sat } from './rig.js'
import { lambert } from './matter.js'
import { Spring } from './moves.js'
import { Model, attach } from './models.js'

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
        // A blow lights the outline and warms the body: the shape stays readable in a crowd.
        float edge=1.-abs(dot(normalize(vViewPosition),normal));
        outgoingLight+=state.x*(outgoingLight*.9+vec3(.12,.08,.05)+vec3(1.9,1.3,.75)*edge*edge);`,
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
  return { bounce: new Spring(210, 11), sway: new Spring(120, 9), lunged: 0, jolt: 0, ease: 0, wind: 0, lunge: 0, stun: 0, rise: 0, speed: 0, x: NaN, z: 0, hit: 0, turn: 0, a: 0, dead: 0 }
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
  if (o.flash > 0 && m.hit < 0.6) {
    // Every blow lands on a side: the body gives way there, then swings back.
    m.bounce.v += 5
    m.sway.v += (m.jolt = m.jolt > 0 ? -1 : 1) * 7
  }
  if (o.flash > 0) m.hit = 1
  const leap = o.s === 'lunge' || old > 0.05
  if (leap && !m.lunged) m.bounce.v -= 6
  if (!leap && m.lunged) m.bounce.v += 6.5
  m.lunged = leap
  m.press = clamp(m.bounce.to(m.wind * 0.3, dt), -0.4, 0.6)
  m.tip = clamp(m.sway.to(0, dt), -0.6, 0.6)
  const free = m.speed < 0.4 && m.wind < 0.05 && m.lunge < 0.05 && !o.dying && o.s !== 'stun' && o.s !== 'rise'
  m.ease += ((free ? 1 : 0) - m.ease) * (1 - exp(-(free ? 3 : 12) * dt))
  m.hit = max(0, m.hit - dt * 6)
}
// A quiet animal keeps itself busy: each gesture lasts about two seconds, then it waits.
const act = (t, n, every = 5.2, length = 2.2) => {
  const u = t % every,
    which = Math.floor(t / every) % n
  return { which, u, w: ease(sat(u * 4)) * ease(sat((length - u) * 4)) }
}
const squash = (body, v) => {
  const y = 1 - v * 0.4,
    x = 1 / Math.sqrt(y)
  body.scale.set(x, y, x)
}
function finish(c, m, o, dt) {
  if (o.dying) m.dead = min(1, m.dead + dt / 0.85)
  else m.dead = 0
  c.state.x = m.hit * m.hit * 0.5 * (1 - m.dead)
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
    const a = act(t, 3),
      groom = a.which === 0 ? a.w * m.ease : 0,
      tap = a.which === 1 ? a.w * m.ease : 0,
      look = a.which === 2 ? a.w * m.ease : 0
    body.position.y = 0.04 * sin(t * 2.2) * (1 - m.dead) + 0.03 * sin(t * m.speed * 3) - m.wind * 0.14 + m.lunge * 0.12 - m.dead * 0.42 - m.stun * 0.25 - m.rise * 0.4 - m.press * 0.34 + look * 0.16
    body.position.z = -m.wind * 0.35 + m.lunge * 0.4 + m.hit * -0.25
    turn(B.body, -rear + m.hit * -0.3 - groom * 0.22 - look * 0.16, m.turn * 0.25 + 0.05 * sin(t * 23) * m.wind + look * 0.5 * sin(a.u * 3.4), 0.05 * sin(t * 1.7) + m.stun * 0.2 * sin(t * 18) + m.tip * 0.6)
    B.body.position.copy(B.body.userData.rest)
    turn(B.belly, 0.08 * sin(t * 2.9) + m.wind * 0.35 - m.press * 0.5 + groom * 0.12, m.turn * -0.4 - m.tip * 0.5, 0)
    B.belly.scale.setScalar(1 + 0.025 * sin(t * 3.1) + 0.06 * m.wind * (1 + sin(t * 14)) + m.press * 0.12)
    root.updateMatrixWorld(true)
    walk.update(root, dt, m.speed, (l, p) => {
      // The two front legs rise before the strike.
      const up = l.row === 0 ? max(m.wind, m.lunge * 0.6) : 0
      if (up > 0.01 || m.dead > 0) {
        const curl = m.dead
        const q = vec(l.side * mix(0.5, 0.2, curl), up * 1.5 + curl * 0.45, mix(1.35 + 0.2 * sin(t * 16 + l.side), 0.1, curl)).applyMatrix4(root.matrixWorld)
        p.lerp(q, max(up, curl))
      } else if (l.row === 0 && groom + tap > 0.01) {
        // Clean one front leg after the other, or drum on the ground.
        const q = groom > 0.01 ? vec(l.side * (0.14 + 0.09 * sin(a.u * 11)), 0.66 + 0.12 * sin(a.u * 11 + l.side * 1.6), 0.86) : vec(l.side * 0.62, 0.02 + 0.3 * max(0, sin(a.u * 17 + (l.side > 0 ? PI : 0))), 1.12)
        q.applyMatrix4(root.matrixWorld)
        p.lerp(q, max(groom, tap))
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
    const a = act(t, 2, 6.5, 3.4),
      rise = a.which === 0 ? a.w * m.ease : 0,
      shy = max(m.hit, m.wind * 0.85, m.stun * 0.7, a.which === 1 ? a.w * m.ease * 0.6 : 0)
    root.rotation.y = o.angle
    // A wave of muscle travels from the tail to the head.
    S.forEach((b, i) => {
      const w = sin(crawl * 2.4 - i * 1.25)
      b.position.copy(b.userData.rest)
      if (i) b.position.z *= 1 + 0.17 * w * min(1, 0.3 + m.speed * 0.4) - m.wind * 0.26 + m.lunge * 0.42 - m.dead * 0.25
      b.position.y += i ? 0 : -m.dead * 0.12
      turn(b, (i ? -0.05 : 0) * w - (i > 2 ? m.wind * 0.42 - m.lunge * 0.3 : 0) + (i > 3 ? 0.22 * m.lunge : 0) - (i === 2 ? 0.42 : i === 3 ? 0.36 : i === 4 ? -0.3 : 0) * rise, m.turn * 0.2 + 0.09 * sin(t * 0.9 - i * 0.7) + (i > 2 ? 0.3 * rise * sin(a.u * 2.1) : 0) + m.tip * (i - 2) * 0.12, 0.03 * w + m.tip * 0.1)
      const fat = 1 - 0.09 * w + m.wind * 0.12 - m.lunge * 0.12 + m.hit * 0.14 + m.press * (0.22 + 0.12 * sin(i * 1.6 - t * 9))
      b.scale.set(fat, fat * (1 - m.dead * 0.55), 1)
    })
    body.position.y = m.lunge * 0.22 - m.rise * 0.5
    root.updateMatrixWorld(true)
    // The eye stalks search the air one by one and shrink at the first shock.
    turn(B.eyeL, 0.3 * sin(t * 1.7) - m.lunge * 0.5, 0, 0.22 * sin(t * 1.1) + rise * 0.3)
    turn(B.eyeR, 0.3 * sin(t * 1.9 + 1) - m.lunge * 0.5, 0, 0.22 * sin(t * 1.3) - rise * 0.3)
    for (const k of ['eyeL', 'eyeR']) B[k].scale.setScalar(1 - 0.5 * ease(sat(shy)) + 0.12 * rise)
    eyes.forEach((v) => v.update(dt))
    finish(c, m, o, dt)
  }
  return c
}
// The giant shares the bones of the small one, but every gesture weighs more.
function imp(giant = false) {
  const c = build(giant ? 'brute' : 'imp', { key: 'imp', gloss: 0.12, sharp: 12 }),
    { B, root, body } = c,
    m = mood()
  root.scale.setScalar(giant ? 2.5 : 1.22)
  const pace = giant ? 1.15 : 2.35
  root.userData.high = 0
  let phase = 0
  const at = vec(),
    pole = vec()
  root.userData.animate = (o, clock, dt) => {
    feel(m, o, dt)
    const t = clock * 1.1 + o.id * 1.9,
      go = sat(m.speed / 3),
      run = sat((m.speed - 2) / 4)
    phase += dt * (m.speed * pace)
    root.rotation.y = o.angle
    const a = act(t, 4, 4.4, 2.4),
      doing = (n) => (a.which === n ? a.w * m.ease : 0),
      dance = doing(0),
      scratch = doing(1),
      peek = doing(2),
      yawn = doing(3)
    const jig = dance * abs(sin(a.u * 9.4)),
      hop = abs(sin(phase)) * 0.12 * run + jig * 0.13
    squash(body, m.press + 0.22 * run * (0.5 - abs(sin(phase))) + dance * 0.3 * (0.45 - abs(sin(a.u * 9.4))) - peek * 0.16 - yawn * 0.14 * sin(PI * sat(a.u / 2.2)))
    body.position.y = 0.02 * sin(t * 3.4) + hop - m.wind * 0.12 + m.lunge * 0.3 - m.rise * 0.9 - m.dead * 0.25
    body.position.z = -m.wind * 0.16 + m.lunge * 0.2
    B.body.position.copy(B.body.userData.rest)
    turn(B.body, 0.12 * go + 0.35 * run - m.wind * 0.4 + m.lunge * 0.75 - m.hit * 0.5 + m.dead * 1.2 + scratch * 0.2 - yawn * 0.25, 0.2 * sin(phase) * go + dance * 0.45 * sin(a.u * 4.7) + peek * 0.4 * sin(a.u * 3.1) + 0.06 * sin(t * 26) * m.wind, 0.1 * sin(phase) * go + m.stun * 0.25 * sin(t * 20) + m.tip * 0.9 + dance * 0.2 * sin(a.u * 9.4) + scratch * 0.16)
    turn(B.head, -0.2 * run + m.wind * 0.35 - m.lunge * 0.6 + 0.06 * sin(t * 2.3), 0.35 * sin(t * 1.1) * (1 - go) - 0.12 * sin(phase) * go, 0.16 * sin(t * 1.7) * (1 - go) - m.tip * 0.6 - scratch * 0.38 + dance * 0.3 * cos(a.u * 9.4))
    root.updateMatrixWorld(true)
    for (const [k, s] of [
      ['L', -1],
      ['R', 1],
    ]) {
      const gait = phase + (s > 0 ? PI : 0),
        kick = dance * max(0, s * sin(a.u * 4.7)),
        lift = max(0, sin(gait)) * 0.16 * go + jig * 0.12 + kick * 0.1,
        fz = cos(gait) * 0.2 * go
      at.set(s * (0.12 + kick * 0.14 + m.wind * 0.05), 0.05 + lift, -0.02 + fz + s * 0.1 * m.wind).applyMatrix4(root.matrixWorld)
      at.y += floor(at.x, at.z) - floor(root.position.x, root.position.z) + max(0, body.position.y - 0.05) * m.lunge * root.scale.x
      pole.set(s * 0.3, 0.1, 1).applyQuaternion(root.quaternion)
      reach(B['thigh' + k], B['shin' + k], B['foot' + k], at, pole)
      const threat = max(m.wind, m.lunge * 0.4)
      turn(B['arm' + k], -0.7 * run - threat * 1.7 + m.lunge * -1.1 + 0.4 * sin(gait) * go - (s < 0 ? scratch * 2.3 : 0) - yawn * 1.9 - peek * (s > 0 ? 1.5 : 0) - dance * 0.7, 0, s * (0.25 + 0.2 * sin(t * 2.6 + s) + threat * 0.6 + run * 0.4 + dance * (0.9 + 0.5 * sin(a.u * 9.4 + s)) + yawn * 0.7 - (s < 0 ? scratch * 0.35 : 0)))
      turn(B['fore' + k], -0.5 - threat * 0.6 + m.lunge * 0.7 - (s < 0 ? scratch * (0.9 + 0.35 * sin(a.u * 24)) : 0) - (s > 0 ? peek * 1.1 : 0) + yawn * 0.4, 0, 0)
      turn(B['hand' + k], 0.4 * sin(t * 12 + s) * m.wind - m.lunge * 0.5, 0, 0)
    }
    finish(c, m, o, dt)
  }
  return c
}
const filmy = new T.MeshBasicMaterial({ color: 0xcfe0e6, transparent: true, opacity: 0.3, side: T.DoubleSide, depthWrite: false })
let blade = null
// One wing: a rounded drop, narrow at the shoulder.
function wing() {
  if (!blade) {
    const s = new T.Shape()
    s.moveTo(0, 0)
    s.bezierCurveTo(0.2, 0.2, 0.75, 0.3, 1.05, 0.08)
    s.bezierCurveTo(1.12, -0.06, 0.8, -0.2, 0.5, -0.17)
    s.bezierCurveTo(0.25, -0.14, 0.1, -0.06, 0, 0)
    blade = new T.ShapeGeometry(s, 8).rotateX(-PI / 2)
  }
  return new T.Mesh(blade, filmy)
}
function wasp() {
  const c = build('wasp', { key: 'wasp', gloss: 0.9, sharp: 60 }),
    { B, root, body } = c,
    m = mood()
  root.scale.setScalar(1.1)
  root.userData.high = 0
  root.userData.air = 1.7
  const wings = [-1, 1].flatMap((s) =>
    [0, 1].map((back) => {
      const g = new T.Group(),
        w = wing()
      g.position.set(s * 0.1, 0.2, 0.08 - back * 0.16)
      w.scale.set(s * (back ? 0.72 : 1), 1, back ? 0.8 : 1)
      g.add(w)
      B.body.add(g)
      return { g, s, back }
    }),
  )
  root.userData.animate = (o, clock, dt) => {
    feel(m, o, dt)
    const t = clock + o.id * 1.3,
      alive = 1 - m.dead
    root.rotation.y = o.angle
    // She hangs in the air, climbs back before a dive, then drops with the sting ahead.
    const high = (1.25 + 0.16 * sin(t * 2.6) + m.wind * 0.55 - m.lunge * 0.95 - m.stun * 0.8 - m.rise * 1.1) * alive - 0.45 * m.dead
    body.position.set(0.14 * sin(t * 1.7) * alive, high, -m.wind * 0.5 + m.lunge * 0.45)
    turn(B.body, 0.12 + m.speed * 0.05 - m.wind * 0.55 + m.lunge * 0.3 - m.hit * 0.4 + m.dead * 2.6, 0.06 * sin(t * 31) * m.wind, -m.turn * 0.5 + 0.08 * sin(t * 1.9) + m.tip * 0.8 + m.stun * 0.5 * sin(t * 15))
    turn(B.head, 0.1 * sin(t * 3.1) + m.wind * 0.4, 0.35 * sin(t * 1.3) * m.ease, 0)
    turn(B.belly, 0.2 + 0.1 * sin(t * 2.6) - m.wind * 0.7 - m.lunge * 1.15, m.turn * -0.3, 0)
    B.belly.scale.setScalar(1 + 0.05 * sin(t * 9) * (0.3 + m.wind))
    turn(B.tail, -m.wind * 0.4 - m.lunge * 0.75 + 0.12 * sin(t * 5), 0, 0)
    for (const k of ['L', 'R'])
      for (let i = 0; i < 3; i++) turn(B['leg' + k + i], 0.45 + 0.15 * sin(t * 4 + i) - m.lunge * 0.8, 0, (k === 'L' ? 1 : -1) * (0.2 + m.dead * 0.7))
    const beat = sin(t * (m.dead ? 0 : 74))
    for (const w of wings) w.g.rotation.set(0.1, w.s * (w.back ? 0.65 : 0.12), w.s * (0.2 + (0.75 * beat + 0.15) * alive))
    finish(c, m, o, dt)
    wings.forEach((w) => (w.g.visible = m.dead < 0.5))
  }
  return c
}
function pede() {
  const c = build('pede', { key: 'pede', gloss: 0.95, sharp: 46 }),
    { B, root, body } = c,
    m = mood()
  root.scale.setScalar(1.45)
  root.userData.high = 0
  const N = 9,
    S = Array.from({ length: N }, (_, i) => B['s' + i])
  // The rings follow the exact road of the head: it is written down as it walks.
  const road = []
  let gone = 0,
    phase = 0,
    lx = NaN,
    lz = 0
  root.userData.animate = (o, clock, dt) => {
    feel(m, o, dt)
    const t = clock + o.id * 1.9,
      gap = 0.38 * root.scale.x
    const step = Number.isNaN(lx) ? 0 : hypot(o.x - lx, o.z - lz)
    lx = o.x
    lz = o.z
    if (!road.length || step > 4) {
      road.length = 0
      for (let i = 0; i < 90; i++) road.push(o.angle)
      gone = 0
    }
    gone += step
    while (gone > gap / 4) {
      gone -= gap / 4
      road.unshift(o.angle)
      road.length = 90
    }
    road[0] = o.angle
    phase += dt * (1.2 + m.speed * 3.1)
    root.rotation.y = o.angle
    let before = o.angle
    const rear = m.wind * 1.05 - m.lunge * 0.35,
      curl = m.dead
    S.forEach((b, i) => {
      const at = road[min(89, i * 4)] + 0.13 * sin(phase * 0.7 - i * 0.75) * (i ? 1 : 0.3)
      const yaw = i ? Math.atan2(sin(at - before), cos(at - before)) : 0
      before = at
      b.position.copy(b.userData.rest)
      // The front third stands up before the bite, the rest stays on the ground.
      const pitch = i === 0 ? -rear : i < 4 ? rear / 3 : 0
      turn(b, pitch + 0.05 * sin(phase - i * 0.9) + curl * 0.42 * (i ? 1 : 0), clamp(yaw, -0.7, 0.7), 0.06 * sin(phase * 0.8 - i) + m.tip * 0.2 * (i % 2 ? 1 : -1) + m.stun * 0.12 * sin(t * 17 + i))
      const breath = 1 + 0.03 * sin(t * 2.4 - i * 0.7) + m.hit * 0.08 + m.press * 0.1
      b.scale.set(breath, breath, 1)
      for (const [k, s] of [
        ['L', -1],
        ['R', 1],
      ]) {
        const w = phase * 2.1 - i * 0.95 + (s > 0 ? PI : 0),
          up = i < 3 ? m.wind * 0.7 : 0
        turn(B[k + i], 0, s * (0.34 * sin(w) * min(1, 0.15 + m.speed * 0.5)), s * (0.26 * max(0, cos(w)) * min(1, 0.1 + m.speed * 0.5) + up + 0.1 * sin(t * 21 + i) * up + curl * -0.8))
      }
    })
    body.position.set(0, 0.03 + sin(rear) * 0.62 * m.wind - m.rise * 0.7 - m.dead * 0.08, m.lunge * 0.55 - m.wind * 0.25)
    finish(c, m, o, dt)
  }
  return c
}
export function creature(kind) {
  const c = { spider, slug, imp, wasp, pede, brute: () => imp(true) }[kind]()
  c.root.userData.kind = kind
  c.root.userData.size = c.root.scale.x
  return c.root
}
/* ---------- The mice of the stump ----------
   Soldiers and porters share one body. Hands always follow the thing they hold. */
function tool(kind) {
  const m = new Model(),
    g = new T.Group()
  if (kind === 'lancer') {
    m.rod([0, -0.62, 0], [0, 0.62, 0], 0.022, 0.018, 0x8a5a2e, 6)
    m.rod([0, 0.6, 0], [0.01, 0.98, 0], 0.045, 0.002, 0x9c3f34, 7)
    for (const y of [0.56, 0.6]) m.ring(0, y, 0, 0.034, 0.012, 0xe6c27a, 'y', 9)
    m.tri([0, 0.5, 0], [0, 0.34, 0], [0.24, 0.4, 0.02], 0xc4452a, 0xe8683a)
  } else if (kind === 'archer') {
    for (let i = -5; i < 5; i++) {
      const f = (i) => [0, i * 0.085, 0.12 * (1 - (i / 5) ** 2)]
      m.rod(f(i), f(i + 1), 0.022 - 0.0018 * abs(i), 0.02 - 0.0018 * abs(i), 0x7a4a24, 6)
    }
    m.ring(0, 0, 0.12, 0.028, 0.012, 0xc4452a, 'y', 8)
  } else if (kind === 'shield') {
    m.rod([0, 0, 0], [0, 0, 0.05], 0.27, 0.25, 0x3f7f8c, 20)
    m.ring(0, 0, 0.05, 0.235, 0.028, 0x67aab2, 'z', 22)
    for (const [x, y] of [[-0.06, -0.06], [0.06, -0.06], [-0.06, 0.06], [0.06, 0.06]]) m.ball(x, y, 0.052, 0.028, 0.028, 0.008, 0x14282e)
    m.rod([-0.06, -0.06, 0.06], [0.06, 0.06, 0.06], 0.012, 0.012, 0xe6c27a, 5)
    m.rod([-0.06, 0.06, 0.06], [0.06, -0.06, 0.06], 0.012, 0.012, 0xe6c27a, 5)
  } else if (kind === 'sword') {
    m.rod([0, -0.08, 0], [0, 0.06, 0], 0.02, 0.02, 0x7a4a24, 6)
    m.rod([0, 0.06, 0], [0, 0.42, 0.02], 0.032, 0.002, 0xb9c2c6, 6)
    m.ball(0, 0.06, 0, 0.06, 0.016, 0.024, 0xd6a64a)
  }
  g.add(m.mesh())
  if (kind === 'archer') {
    const line = new T.BufferGeometry()
    line.setAttribute('position', new T.BufferAttribute(new Float32Array(9), 3))
    g.userData.string = new T.Line(line, new T.LineBasicMaterial({ color: 0xf0e2c0 }))
    g.userData.string.frustumCulled = false
    g.add(g.userData.string)
    const dart = new Model()
    dart.rod([0, 0, -0.02], [0, 0, 0.42], 0.01, 0.01, 0x9a6a3a, 5)
    dart.rod([0, 0, 0.4], [0, 0, 0.5], 0.024, 0.001, 0x9c3f34, 6)
    g.userData.dart = attach(g, dart.mesh(false))
  }
  return g
}
export function mouse(kind) {
  const c = build('mouse', { key: 'mouse', gloss: 0.14, sharp: 14 }),
    { B, root, body } = c
  root.scale.setScalar(1.08)
  root.userData.kind = kind
  root.userData.high = 0
  const main = kind === 'porter' ? new T.Group() : tool(kind),
    second = kind === 'shield' ? tool('sword') : null
  body.add(main)
  if (second) body.add(second)
  const tail = new Chain([B.t0, B.t1, B.t2, B.t3], vec(-0.03, 0.12, -0.08), { stiff: 90, damp: 9, loose: 0.8 })
  const spring = new Spring(210, 12),
    at = vec(),
    pole = vec(),
    hands = [vec(), vec()]
  let phase = 0,
    speed = 0,
    x = NaN,
    z = 0,
    strike = 0,
    down = 0,
    hit = 0,
    was = '',
    cool = 0,
    lean = 0
  // o: id, x, z, a (heading), s (idle, run, hit, down), c (time before the next blow), f (just hurt), full (porters)
  root.userData.animate = (o, clock, dt) => {
    const t = clock + o.i * 1.37,
      k = (v) => 1 - exp(-v * dt)
    if (Number.isNaN(x)) ((x = o.x), (z = o.z), (root.rotation.y = o.a))
    const v = dt > 0 ? min(12, hypot(o.x - x, o.z - z) / dt) : 0
    speed += (v - speed) * k(10)
    x = o.x
    z = o.z
    const da = Math.atan2(sin(o.a - root.rotation.y), cos(o.a - root.rotation.y))
    root.rotation.y += da * k(11)
    lean += (clamp(-da, -0.4, 0.4) - lean) * k(7)
    if ((o.c || 0) > cool + 0.3) {
      strike = 1
      spring.v += 4
    }
    cool = o.c || 0
    strike = max(0, strike - dt / 0.42)
    if (o.f > 0 && hit < 0.4) ((hit = 1), (spring.v += 6))
    hit = max(0, hit - dt * 4)
    down += ((o.s === 'down' ? 1 : 0) - down) * k(9)
    if (o.s !== was && was === 'run') spring.v += 3
    was = o.s
    const press = clamp(spring.to(0, dt), -0.4, 0.5),
      go = sat(speed / 1.6),
      run = sat((speed - 2.2) / 3),
      calm = (1 - go) * (strike > 0 ? 0 : 1)
    phase += dt * (3 + speed * 2.5) * go
    // The blow: gather, throw, come back.
    const u = 1 - strike,
      blow = strike > 0 ? (u < 0.25 ? -0.55 * ease(u * 4) : u < 0.42 ? mix(-0.55, 1, ease((u - 0.25) / 0.17)) : 1 - ease((u - 0.42) / 0.58)) : 0
    const a = act(t, 3, 5.6, 2.4),
      sniff = a.which === 0 ? a.w * calm : 0,
      wash = a.which === 1 && kind === 'porter' ? a.w * calm : 0,
      watch = a.which === 2 ? a.w * calm : 0
    squash(body, press * 0.6 + 0.05 * sin(t * 2.4) * calm + 0.14 * run * (0.5 - abs(sin(phase))))
    body.position.set(0, abs(sin(phase)) * 0.07 * go + 0.05 * run - down * 0.16, blow * 0.12)
    body.rotation.set(-down * 1.35, 0, 0)
    const load = o.full ? 1 : 0
    turn(B.body, 0.1 * go + 0.34 * run + blow * 0.28 + load * 0.2 - hit * 0.3, 0.16 * sin(phase) * go - blow * 0.3, lean * 0.5 + 0.07 * sin(phase) * go)
    B.body.position.copy(B.body.userData.rest)
    turn(B.chest, 0.04 * sin(t * 2.4) + blow * 0.2, -0.2 * sin(phase) * go + blow * 0.25 + watch * 0.3 * sin(a.u * 2.6), 0)
    turn(B.head, -0.3 * run - load * 0.2 - blow * 0.3 - sniff * 0.35 + wash * 0.3 + 0.03 * sin(t * 2.1), 0.3 * sin(t * 0.8) * calm + watch * 0.7 * sin(a.u * 2.6) - 0.1 * sin(phase) * go, 0.1 * sin(t * 1.3) * calm)
    for (const [k2, s] of [['L', -1], ['R', 1]]) turn(B['ear' + k2], -0.5 * run - hit * 0.6 + 0.1 * sin(t * 17) * sniff, 0, s * (-0.15 * run + 0.14 * max(0, sin(t * 2.7 + s * 2)) ** 8))
    root.updateMatrixWorld(true)
    /* Weapon first, then the hands reach for it. */
    if (kind === 'lancer') {
      const ready = max(sat((o.c || 0) * 3), strike > 0 ? 1 : 0)
      main.position.set(mix(0.24, 0.13, ready), 0.42 + 0.03 * sin(phase * 2) * go, mix(0.16, 0.2 + blow * 0.34, ready))
      main.rotation.set(mix(0.06 + 0.45 * run, 1.42, ready), 0, mix(-0.06, 0.1, ready))
      grip(main, 0, 0.02, 0, 1)
      ready > 0.3 ? grip(main, 0, 0.3, 0, 0) : loose(0)
    } else if (kind === 'archer') {
      const drawn = strike > 0 ? (u < 0.3 ? 1 : 0) : sat(1 - (o.c || 0) * 2.4) * (o.s === 'idle' && o.c > 0 ? 1 : 0),
        up = max(drawn, strike > 0 ? 1 : 0, sat((o.c || 0) * 2))
      main.position.set(mix(-0.24, -0.06, up), mix(0.36, 0.56, up), mix(0.16, 0.34, up))
      main.rotation.set(mix(0.9, -0.06, up), 0, mix(0.2, 0.12, up))
      const pull = drawn * 0.24,
        p = main.userData.string.geometry.attributes.position
      p.setXYZ(0, 0, 0.42, 0)
      p.setXYZ(1, 0, 0, -pull)
      p.setXYZ(2, 0, -0.42, 0)
      p.needsUpdate = true
      main.userData.dart.visible = drawn > 0.1
      main.userData.dart.position.z = -pull
      grip(main, 0, 0, 0.11, 0)
      up > 0.4 ? grip(main, 0.02, 0, -pull - 0.02, 1) : loose(1)
    } else if (kind === 'shield') {
      const guard = max(sat((o.c || 0) * 2), hit, strike > 0 ? 1 : 0)
      main.position.set(mix(-0.24, -0.06, guard), 0.4 + hit * 0.06, mix(0.14, 0.32, guard) - blow * 0.06)
      main.rotation.set(-0.12, mix(-0.9, -0.12, guard), 0)
      second.position.set(0.24, 0.4 + 0.1 * strike, 0.18 + blow * 0.3)
      second.rotation.set(mix(0.5, 1.35, sat(blow)) - (blow < 0 ? 0.9 * -blow : 0), 0, -0.1)
      grip(main, 0, 0, -0.02, 0)
      grip(second, 0, 0, 0, 1)
    } else {
      if (load) {
        // The bundle rides on the shoulders, both hands hold the strap.
        for (const [i, s] of [[0, -1], [1, 1]]) hands[i].set(s * 0.13, 0.6, 0.1).applyMatrix4(body.matrixWorld)
      } else if (wash > 0.05) for (const [i, s] of [[0, -1], [1, 1]]) hands[i].set(s * 0.08, 0.68 + 0.06 * sin(a.u * 13 + s), 0.3).applyMatrix4(body.matrixWorld)
      else ((loose(0)), (loose(1)))
    }
    for (const [i, k2, s] of [[0, 'L', -1], [1, 'R', 1]]) {
      pole.set(s * 0.8, -0.5, -0.6).applyQuaternion(root.quaternion)
      reach(B['arm' + k2], B['fore' + k2], B['hand' + k2], hands[i], pole)
      const gait = phase + (s > 0 ? PI : 0),
        lift = max(0, sin(gait)) * (0.09 + 0.07 * run) * go
      at.set(s * (0.12 + 0.03 * (strike > 0 ? 1 : 0)), 0.04 + lift + down * 0.3, -0.02 + cos(gait) * (0.12 + 0.13 * run) * go + (strike > 0 ? s * -0.1 : 0) + down * 0.2).applyMatrix4(root.matrixWorld)
      if (!down) at.y += floor(at.x, at.z) - floor(root.position.x, root.position.z)
      pole.set(s * 0.25, 0.1, 1).applyQuaternion(root.quaternion)
      reach(B['thigh' + k2], B['shin' + k2], B['foot' + k2], at, pole)
    }
    tail.update(dt)
    c.state.x = hit * hit * 0.4
    function grip(g, X, Y, Z, i) {
      g.updateMatrix()
      hands[i].set(X, Y, Z).applyMatrix4(g.matrix).applyMatrix4(body.matrixWorld)
    }
    function loose(i) {
      const s = i ? 1 : -1
      hands[i].set(s * (0.23 + 0.02 * sin(t * 2.4)), 0.34 + 0.05 * run, 0.06 + 0.17 * sin(phase + (s > 0 ? 0 : PI)) * go).applyMatrix4(body.matrixWorld)
    }
  }
  c.root.userData.pack = body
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
    tilt = 0,
    fell = 0,
    up = false,
    tucked = 0,
    pitch = 0,
    last = 0
  const bounce = new Spring(150, 11),
    nod = new Spring(90, 8)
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
    // Leave the ground with a push, land on six bent legs.
    const flying = p.y > 0.04
    if (flying && !up) bounce.v -= 2.6
    if (!flying && up) bounce.v += 2 + min(5, abs(fell) * 0.36)
    up = flying
    fell = p.vy
    const accel = dt > 0 ? clamp((p.speed - last) / dt / 40, -1, 1) : 0
    last = p.speed
    tucked += ((flying ? 1 : 0) - tucked) * (1 - exp(-14 * dt))
    pitch += ((flying ? clamp(p.vy * -0.035, -0.32, 0.36) : 0) - accel * 0.12 - pitch) * (1 - exp(-9 * dt))
    const calm = sat(1 - p.speed * 1.5) * (1 - tucked),
      a = act(clock, 3, 5, 2.4),
      rub = a.which === 0 ? a.w * calm : 0,
      shiver = a.which === 1 ? a.w * calm : 0
    const press = clamp(bounce.to(0, dt), -0.35, 0.5),
      bob = 0.035 * sin(beat * 2.2) * (1 - tucked) - press * 0.42 + 0.014 * sin(clock * 2.3) * calm + 0.012 * sin(clock * 61) * shiver
    body.position.y = bob + p.y / root.scale.x
    turn(B.body, tilt + pitch + 0.02 * sin(beat * 2.2 + 1), 0.02 * sin(beat * 1.1), lean + 0.025 * sin(beat * 1.1) + 0.02 * sin(clock * 57) * shiver)
    turn(B.head, 0.05 * sin(clock * 1.7) - 0.04 * sin(beat * 2.2) - tilt * 0.4 - pitch * 0.6 + rub * 0.22 + clamp(nod.to(press * 0.6, dt), -0.4, 0.4), clamp(da, -0.35, 0.35) + 0.2 * sin(clock * 0.8) * calm, 0.08 * sin(clock * 1.1) * calm)
    Object.assign(root.userData.sway, { y: (bob + p.y / 0.86) * 0.86, x: tilt + pitch, z: lean })
    root.updateMatrixWorld(true)
    walk.update(root, dt, p.speed, (l, q) => {
      if (tucked > 0.01) {
        // In the air the legs fold under the shell and open again before the ground.
        const open = sat(-fell / 11),
          at = vec(l.side * mix(0.85, 1.25, open), 0.62 - 0.42 * open + p.y / root.scale.x + 0.05 * sin(clock * 17 + l.row * 2), l.home.z * 0.8 - 0.2)
        q.y += p.y
        q.lerp(at.applyMatrix4(root.matrixWorld), tucked)
      } else if (rub > 0.01 && l.row === 0) {
        q.lerp(vec(l.side * (0.17 + 0.09 * sin(a.u * 12)), 0.62 + 0.09 * sin(a.u * 12 + l.side), 1.72).applyMatrix4(root.matrixWorld), rub)
      }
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
