import * as T from 'three'
import { floor, height, dist, clamp } from './world.js'
import { lands, cistern } from './lands.js'
import { sluices, rootHealth, liberated, rootsLeft } from './saga.js'
import { beast, scan } from './assets.js'
import { creature, heart, arm, hide } from './creatures.js'
import { airUniform, airHead, setAir } from './air.js'
import { launcher, skin } from './scenery.js'
import { ease, sat } from './rig.js'

const { sin, cos, PI, max, min, hypot, exp, abs } = Math
const TAU = PI * 2
/* Warnings painted on the ground. They follow the relief and fill up as the blow comes. */
class Signs {
  constructor(scene) {
    const n = (this.max = 5200)
    this.p = new Float32Array(n * 3)
    this.d = new Float32Array(n * 4)
    this.i = new Uint16Array(n * 6)
    const g = (this.g = new T.BufferGeometry())
    g.setAttribute('position', new T.BufferAttribute(this.p, 3))
    g.setAttribute('sign', new T.BufferAttribute(this.d, 4))
    g.setIndex(new T.BufferAttribute(this.i, 1))
    const m = (this.mesh = new T.Mesh(
      g,
      new T.ShaderMaterial({
        uniforms: { air: airUniform },
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.CustomBlending,
        blendSrc: T.OneFactor,
        blendDst: T.OneMinusSrcAlphaFactor,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -6,
        vertexShader: 'attribute vec4 sign;varying vec4 s;varying vec3 w;void main(){s=sign;w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
        fragmentShader: `${airHead}varying vec4 s;varying vec3 w;
        void main(){
          // s: across 0..1, along, progress, kind (0 disc, 1 strip, 2 wave, 3 wall)
          float t=air[0].w,k=s.w,p=s.z;vec3 c=vec3(0.);float a=0.;
          float grain=.7+.3*sin(w.x*3.1+sin(w.z*2.7+t))*sin(w.z*3.7-t*.7);
          if(k<.5){
            float r=s.x,fill=smoothstep(p+.02,p-.05,r);
            float edge=smoothstep(.10,.0,abs(r-.95));
            float thorn=smoothstep(.35,.8,sin(s.y*14.*3.14159*2.)*.5+.5)*smoothstep(.72,.9,r)*step(r,.97);
            a=(fill*.34+.13)*step(r,.98)*grain+edge*.8+thorn*.4;
            c=mix(vec3(1.5,.25,.05),vec3(2.8,.9,.2),fill*.5+edge*.5)*a*(1.+p*.9);
            a*=.55;
          }else if(k<1.5){
            float r=abs(s.x*2.-1.);float edge=smoothstep(.16,.0,abs(r-.9));
            float run=smoothstep(.0,.25,fract(s.y*1.0-t*2.4)-.5)*smoothstep(1.,.2,r);
            a=(.16+.3*p+run*.35)*step(r,.98)*grain+edge*.7;
            c=mix(vec3(1.5,.25,.05),vec3(2.8,.9,.2),edge*.6+run*.4)*a*(1.+p*.9);a*=.55;
          }else if(k<2.5){
            float r=s.x;a=smoothstep(0.,.75,r)*smoothstep(1.,.85,r)*p;
            c=mix(vec3(1.2,.16,.03),vec3(3.6,1.5,.4),pow(r,3.))*a*grain*1.3;a*=.5;
          }else{
            float y=s.x;float spike=smoothstep(.0,.5,(.62+.38*sin(s.y*61.)*sin(s.y*37.+t*9.))-y);
            a=spike*(1.-y*.75)*p;c=mix(vec3(3.2,1.3,.3),vec3(1.5,.2,.04),y)*a;a*=.4;
          }
          gl_FragColor=vec4(c,a);
        }`,
      }),
    ))
    m.frustumCulled = false
    m.renderOrder = 5
    scene.add(m)
  }
  begin() {
    this.v = this.k = 0
  }
  point(x, z, a, b, c, d, up = 0) {
    const v = this.v++
    this.p[v * 3] = x
    this.p[v * 3 + 1] = floor(x, z) + 0.13 + up
    this.p[v * 3 + 2] = z
    this.d[v * 4] = a
    this.d[v * 4 + 1] = b
    this.d[v * 4 + 2] = c
    this.d[v * 4 + 3] = d
    return v
  }
  quad(a, b, c, d) {
    const i = this.i,
      k = this.k
    i[k] = a
    i[k + 1] = b
    i[k + 2] = c
    i[k + 3] = c
    i[k + 4] = b
    i[k + 5] = d
    this.k += 6
  }
  disc(x, z, r, p) {
    const n = 32
    if (this.v + n * 4 > this.max) return
    let last
    for (let j = 0; j <= n; j++) {
      const a = (j / n) * TAU,
        s = sin(a) * r,
        c = cos(a) * r
      const row = [0.02, 0.5, 1].map((k) => this.point(x + s * k, z + c * k, k, j / n, p, 0))
      if (j) for (let q = 0; q < 2; q++) this.quad(last[q], row[q], last[q + 1], row[q + 1])
      last = row
    }
  }
  ring(x, z, r, width, p, tall) {
    const n = 56
    if (this.v + n * 4 > this.max) return
    let last
    for (let j = 0; j <= n; j++) {
      const a = (j / n) * TAU,
        s = sin(a),
        c = cos(a),
        o = r + 0.25,
        i = max(0.05, r - width)
      const row = [this.point(x + s * i, z + c * i, 0, j / n, p, 2), this.point(x + s * o, z + c * o, 1, j / n, p, 2)]
      if (tall) row.push(this.point(x + s * r, z + c * r, 0, j / n, p, 3, -0.1), this.point(x + s * r, z + c * r, 1, j / n, p, 3, tall))
      if (j) for (let q = 0; q < row.length; q += 2) this.quad(last[q], row[q], last[q + 1], row[q + 1])
      last = row
    }
  }
  strip(x, z, a, long, half, p, from = 2) {
    const n = 14
    if (this.v + n * 4 > this.max) return
    let last
    for (let j = 0; j <= n; j++) {
      const d = from + ((long - from) * j) / n,
        X = x + sin(a) * d,
        Z = z + cos(a) * d
      const row = [-1, 1].map((s) => this.point(X + cos(a) * half * s, Z - sin(a) * half * s, s * 0.5 + 0.5, d * 0.4, p, 1))
      if (j) this.quad(last[0], row[0], last[1], row[1])
      last = row
    }
  }
  end() {
    this.mesh.visible = this.k > 0
    this.g.setDrawRange(0, this.k)
    if (!this.k) return
    this.g.attributes.position.needsUpdate = this.g.attributes.sign.needsUpdate = this.g.index.needsUpdate = true
  }
}
export function bars(scene) {
  const g = new T.PlaneGeometry(1, 1),
    all = []
  return (x, y, z, w, share, k) => {
    if (!all[k]) {
      const u = { fill: { value: 1 }, wide: { value: 1 } }
      const m = new T.Mesh(
        g,
        new T.ShaderMaterial({
          uniforms: u,
          transparent: true,
          depthTest: false,
          depthWrite: false,
          vertexShader: 'varying vec2 u;uniform float wide;void main(){u=uv;vec4 p=viewMatrix*vec4(modelMatrix[3].xyz,1.);p.xy+=position.xy*vec2(wide,.17);gl_Position=projectionMatrix*p;}',
          fragmentShader:
            'varying vec2 u;uniform float fill,wide;void main(){vec2 p=(u-.5)*vec2(wide/.17,1.);float r=length(vec2(max(0.,abs(p.x)-(wide/.17*.5-.5)),p.y));if(r>.5)discard;float inside=step(r,.33);vec3 c=mix(vec3(.05,.025,.02),u.x<fill?mix(vec3(1.5,.35,.12),vec3(1.9,.75,.2),u.y):vec3(.16,.07,.05),inside);gl_FragColor=vec4(c,.92);}',
        }),
      )
      m.renderOrder = 9
      m.frustumCulled = false
      scene.add(m)
      all[k] = { m, u }
    }
    const b = all[k]
    b.m.visible = share !== null
    if (share === null) return
    b.m.position.set(x, y, z)
    b.u.fill.value = share
    b.u.wide.value = w
  }
}
export function makeSagaView(scene, fx, shake, sound = () => {}) {
  const signs = new Signs(scene),
    bar = bars(scene)
  /* ---- hunters ---- */
  const pool = { imp: [], spider: [], slug: [], wasp: [], pede: [], brute: [] },
    shown = new Map()
  const lend = (kind) => {
    const c = pool[kind].pop() || creature(kind)
    scene.add(c)
    c.visible = true
    return c
  }
  // Warm every body up before play, so the first ambush does not stutter.
  const warm = ['imp', 'imp', 'imp', 'spider', 'spider', 'slug', 'slug', 'wasp', 'pede', 'brute'].map(lend)
  warm.forEach((c) => {
    c.position.set(0, -60, 0)
    pool[c.userData.kind].push(c)
  })
  /* ---- hearts, roots and thorns ---- */
  const core = heart()
  scene.add(core.root)
  const pose = { open: 0, flash: 0, rage: 0, tension: 0, awake: 0, melt: 0 }
  const arms = Array.from({ length: 7 }, () => {
    const a = arm()
    scene.add(a.root)
    a.root.visible = false
    return a
  })
  const knots = [0, 1, 2].map(() => {
    const own = hide({ key: 'knot', gloss: 0.07, sharp: 12 })
    const m = new T.Mesh(beast('knot'), own)
    m.castShadow = m.receiveShadow = true
    m.userData.state = own.userData.state
    m.visible = false
    scene.add(m)
    return m
  })
  const thorns = new T.InstancedMesh(beast('vine'), hide({ key: 'thorn', gloss: 0.07, sharp: 12 }), 90)
  thorns.frustumCulled = false
  thorns.castShadow = true
  thorns.count = 0
  scene.add(thorns)
  // When a land is free, a flower grows where the bramble stood.
  const flowerMesh = new T.InstancedMesh(launcher(), null, 9)
  flowerMesh.frustumCulled = false
  flowerMesh.castShadow = true
  scene.add(flowerMesh)
  const o3 = new T.Object3D(),
    Yup = new T.Vector3(0, 1, 0),
    dir = new T.Vector3(),
    side = new T.Vector3(),
    back = new T.Quaternion(),
    euler = new T.Euler()
  let spikes = 0
  const spike = (x, z, grow, size, seed) => {
    if (grow <= 0.01 || spikes >= 90) return
    o3.position.set(x, floor(x, z) - 0.25, z)
    o3.rotation.set(0.35 * sin(seed * 7.1), seed * 3.3, 0.35 * cos(seed * 5.3))
    o3.scale.set(size * 0.62, size * 0.3 * grow, size * 0.62)
    o3.updateMatrix()
    thorns.setMatrixAt(spikes++, o3.matrix)
  }
  const rise = (t) => (t < 0 ? 0 : t < 0.09 ? ease(t / 0.09) : t < 0.34 ? 1 : max(0, 1 - ease(sat((t - 0.34) / 0.34))))
  // The great basin: pipes, stones and a drain that glows once it is clean.
  const basin = new T.Group()
  scene.add(basin)
  {
    const y = height(cistern.x, cistern.z)
    basin.position.set(cistern.x, y, cistern.z)
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * TAU
      if (i % 10 === 4) continue
      const m = new T.Mesh(scan('rock' + (i % 3)), skin('rock' + (i % 3)))
      const r = 26.5 + 1.2 * sin(i * 3.1),
        X = cistern.x + sin(a) * r,
        Z = cistern.z + cos(a) * r
      if (abs(sin((a - 0.42) / 2)) < 0.12) continue
      m.position.set(sin(a) * r, height(X, Z) - y - 0.3, cos(a) * r)
      m.rotation.set(0.1 * sin(i), i * 1.7, 0)
      m.scale.setScalar(2.1 + 0.8 * sin(i * 2.3))
      m.castShadow = m.receiveShadow = true
      basin.add(m)
    }
  }
  const taps = sluices.map((v) => {
    const g = new T.Group()
    g.position.set(v.x, height(v.x, v.z), v.z)
    const brass = new T.MeshStandardMaterial({ color: 0xb8803a, metalness: 0.55, roughness: 0.38 })
    const add = (geo, x, y, z, rx = 0) => {
      const m = new T.Mesh(geo, brass)
      m.position.set(x, y, z)
      m.rotation.x = rx
      m.castShadow = m.receiveShadow = true
      g.add(m)
      return m
    }
    add(new T.CylinderGeometry(0.42, 0.55, 2.3, 20), 0, 1, 0)
    add(new T.TorusGeometry(0.52, 0.11, 10, 24), 0, 0.3, 0, PI / 2)
    add(new T.TorusGeometry(0.46, 0.1, 10, 24), 0, 1.9, 0, PI / 2)
    const wheel = new T.Group()
    wheel.position.set(0, 2.55, 0)
    wheel.add(new T.Mesh(new T.TorusGeometry(0.72, 0.09, 10, 28).rotateX(PI / 2), brass))
    for (let i = 0; i < 3; i++) {
      const s = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, 1.44, 8).rotateZ(PI / 2), brass)
      s.rotation.y = (i * PI) / 3
      wheel.add(s)
    }
    g.add(wheel)
    g.lookAt(cistern.x, g.position.y, cistern.z)
    const jet = new T.Mesh(
      new T.CylinderGeometry(0.2, 0.34, 9, 14, 10, true).rotateX(PI / 2).translate(0, 0, 4.5),
      new T.ShaderMaterial({
        uniforms: { air: airUniform, flow: { value: 0 } },
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=uv;vec3 p=position;p.y+=1.5-p.z*p.z*.021;vec4 q=modelMatrix*vec4(p,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
        fragmentShader: `${airHead}uniform float flow;varying vec2 u;varying vec3 w;void main(){float t=air[0].w;float s=.5+.5*sin(u.x*40.+sin(u.y*18.+t*21.)*2.)*sin(u.y*30.+t*26.);vec3 c=skyColor(vec3(0.,1.,0.))*(.6+s)+air[1].rgb*.12*s;gl_FragColor=vec4(c,flow*(.4+.45*s));}`,
      }),
    )
    jet.renderOrder = 4
    g.add(jet)
    scene.add(g)
    return { v, g, wheel, jet, open: 0 }
  })

  const felt = new Set()
  const state = { shakes: 0, open: false, wave: null, thornT: -9, burst: null, freed: null, armed: 0, ended: null, hits: new Map(), swell: 0 }
  function hunters(g, p, clock, dt) {
    const live = new Set()
    let k = 0
    for (const e of g.enemies) {
      live.add(e.id)
      let v = shown.get(e.id)
      if (v && v.kind !== (e.kind || (e.spider ? 'spider' : 'imp'))) {
        // Another game began: the number is the same, the animal is not.
        scene.remove(v.c)
        pool[v.kind].push(v.c)
        shown.delete(e.id)
        v = null
      }
      if (!v) {
        const kind = e.kind || (e.spider ? 'spider' : 'imp')
        v = { c: lend(kind), kind, hp: e.hp, y: 0, last: {} }
        shown.set(e.id, v)
        v.c.rotation.y = e.angle
        v.c.scale.setScalar(v.c.userData.size * (e.big || 1))
        v.top = ({ wasp: 2.9, pede: 1.5, brute: 3.4, imp: 2.05 }[kind] || 1.95) * (e.big || 1)
      }
      const c = v.c,
        d = dist(e, p)
      c.visible = d < 95
      if (e.hp < v.hp - 0.5) {
        const y = floor(e.x, e.z)
        fx.hit(e.x, y + 0.8, e.z)
        sound('hit', { x: e.x, z: e.z })
        shake(0.16)
        v.show = 5
      }
      v.hp = e.hp
      v.day = g.day
      if (e.s === 'wind' && v.s !== 'wind') sound('wind', { x: e.x, z: e.z, kind: v.kind })
      v.s = e.s
      v.show = max(0, (v.show || 0) - dt)
      Object.assign(v.last, { id: e.id, x: e.x, z: e.z, angle: e.angle, spider: e.spider, cool: 9 })
      if (e.s === 'rise' && Math.random() < dt * 20) fx.step(e.x, e.z, floor(e.x, e.z), 'soil', 2)
      if (!c.visible) continue
      const y = floor(e.x, e.z)
      v.y += (y - v.y) * (v.y ? 1 - exp(-16 * dt) : 1)
      c.position.set(e.x, v.y, e.z)
      c.userData.animate(e, clock, dt)
      if ((v.show > 0 || e.big) && k < 10) bar(e.x, v.y + v.top, e.z, e.big ? 2.6 : 1.3, max(0, e.hp / e.max), k++)
    }
    for (; k < 10; k++) bar(0, 0, 0, 1, null, k)
    for (const [id, v] of shown) {
      if (live.has(id)) continue
      if (!v.gone) {
        v.gone = 0.001
        if (dist(v.last, p) < 70 && v.day === g.day) {
          fx.burst(v.last.x, v.y + 0.5, v.last.z)
          sound('kill', { x: v.last.x, z: v.last.z })
          shake(0.22)
        } else v.gone = 1
      }
      v.gone += dt
      v.last.dying = true
      v.c.userData.animate(v.last, clock, dt)
      if (v.gone > 0.95) {
        delete v.last.dying
        v.c.userData.animate({ ...v.last, s: 'idle', flash: 0 }, clock, 0)
        scene.remove(v.c)
        pool[v.kind].push(v.c)
        shown.delete(id)
      }
    }
  }
  function upright(a, x, z, y, size, turn, clock, force) {
    a.root.visible = true
    a.root.position.set(x, y, z)
    a.root.scale.setScalar(size)
    a.root.quaternion.setFromAxisAngle(Yup, turn)
    const s = turn * 3
    a.root.userData.pose((i) => [0.17 * sin(clock * 1.1 - i * 0.55 + s) + 0.13 + i * 0.03 - force * 0.3, 0.05 * sin(clock * 0.7 + s), 0.14 * cos(clock * 0.9 - i * 0.5 + s)])
    a.state.y = 0.7 + force * 1.6
  }
  function update(g, p, clock, dt) {
    const s = g.saga
    signs.begin()
    spikes = 0
    hunters(g, p, clock, dt)
    arms.forEach((a) => (a.root.visible = false))
    let used = 0
    /* ---- the land around ---- */
    let land = null,
      best = 1e9
    for (const l of lands) {
      const d = hypot(l.heart.x - p.x, l.heart.z - p.z)
      if (d < best) ((best = d), (land = l))
    }
    if (!state.freed) state.freed = [...s.freed]
    lands.forEach((l, i) => {
      if (s.freed[i] && !state.freed[i]) {
        state.wave = { x: l.heart.x, z: l.heart.z, t: 0, land: i }
        shake(0.9)
        sound('wave')
        fx.burst(l.heart.x, floor(l.heart.x, l.heart.z) + 1.5, l.heart.z, 60)
      }
      state.freed[i] = s.freed[i]
    })
    if (state.ended === null) state.ended = s.ended
    if (s.ended && !state.ended) {
      state.wave = { x: cistern.x, z: cistern.z, t: 0, land: 8 }
      shake(1)
      sound('wave')
    }
    state.ended = s.ended
    const w = state.wave
    if (w) {
      w.t += dt
      const r = 3 + w.t * w.t * 5 + w.t * 14
      setAir(7, w.x, w.z, r, 0.85 * (1 - sat((w.t - 4.2) / 1.6)))
      if (w.t < 4 && hypot(p.x - w.x, p.z - w.z) < r + 60) {
        const a = Math.atan2(p.x - w.x, p.z - w.z) + (Math.random() - 0.5) * 1.4,
          X = w.x + sin(a) * r,
          Z = w.z + cos(a) * r
        fx.bloomOut(X, floor(X, Z), Z, 1.5)
      }
      if (w.t > 6) state.wave = null
    } else {
      const sick = s.freed[land.id] ? 0 : 0.4 * (1 - sat((best - 18) / 80))
      const deep = s.ended ? 0 : 0.7 * (1 - sat((dist(p, cistern) - 24) / 50))
      if (deep > sick) setAir(7, cistern.x, cistern.z, 0, deep)
      else setAir(7, land.heart.x, land.heart.z, 0, sick)
    }
    /* ---- the heart ---- */
    const f = s.fight,
      mother = f?.kind === 'mother' || (!f && dist(p, cistern) < 110 && dist(p, cistern) < best)
    const at = mother ? cistern : land.heart,
      near = hypot(at.x - p.x, at.z - p.z)
    const alive = mother ? !s.ended : !s.freed[land.id]
    const melting = w && ((mother && w.land === 8) || (!mother && w.land === land.id)) ? sat(w.t / 1.9) : alive ? 0 : 1
    core.root.visible = near < 190 && melting < 1
    if (core.root.visible) {
      const size = mother ? 2.05 : 1.3
      core.root.position.set(at.x, height(at.x, at.z) - 0.25, at.z)
      core.root.scale.setScalar(size)
      let tense = 0
      if (f) {
        tense = f.open > 0 ? 0 : sat((f.t + 0.9) / 0.9) * (f.t < 0 ? 1 : 0)
        for (const h of f.hz) if (h.t < 0 && h.t > -0.6) tense = max(tense, 1 + h.t)
      }
      Object.assign(pose, {
        open: f ? (f.open > 0 ? 1 : 0) : !mother && !rootsLeft(g, land.id) ? 0.16 : 0,
        flash: f?.flash || 0,
        rage: f?.rage || 0,
        tension: tense,
        awake: f ? 1 : mother ? (liberated(g) === 8 ? 0.6 : 0.1) : rootsLeft(g, land.id) ? 0 : 0.5,
        melt: melting,
      })
      core.root.userData.pose(pose, clock, dt)
      if (f && Math.random() < dt * (f.open > 0 ? 22 : 6)) fx.embers(at.x, core.root.position.y + 2 * size, at.z)
      if (mother && melting < 0.4)
        for (let i = 0; i < 5; i++) {
          const a = (i * TAU) / 5 + 0.5
          upright(arms[used++], at.x + sin(a) * 4.6, at.z + cos(a) * 4.6, core.root.position.y - 0.3, 1.12, a, clock + i, tense)
        }
    }
    if (f) {
      if (f.hp < (state.hits.get(f.kind + f.land) ?? 1e9) - 0.5) {
        const a = Math.atan2(p.x - f.x, p.z - f.z)
        if (state.hits.has(f.kind + f.land)) {
          fx.hit(f.x + sin(a) * f.girth, floor(f.x, f.z) + 1.4, f.z + cos(a) * f.girth)
          shake(0.24)
          sound('hit', { x: p.x, z: p.z, rate: 0.85 })
        }
      }
      state.hits.set(f.kind + f.land, f.hp)
      for (const h of f.hz) {
        const seed = h.x * 0.7 + h.z * 1.3
        if (h.k === 'ring') {
          if (h.t < 0) signs.disc(h.x, h.z, 3.4, 1 + h.t)
          else if (h.end > 1) signs.ring(h.x, h.z, h.t * h.v, 2.4, sat((h.end - h.t * h.v) / 5), 0.85)
        } else if (h.k === 'spot') {
          if (h.t < 0) h.t > -1.3 && signs.disc(h.x, h.z, h.r, sat(1 + h.t / 1.1))
          else for (let i = 0; i < 5; i++) spike(h.x + (i ? sin(i * 1.57 + seed) * h.r * 0.55 : 0), h.z + (i ? cos(i * 1.57 + seed) * h.r * 0.55 : 0), rise(h.t - i * 0.012), i ? 0.75 : 1.1, seed + i)
        } else if (h.k === 'line') {
          if (h.t < 0) signs.strip(h.x, h.z, h.a, h.end, h.r, sat(1 + h.t))
          else
            for (let i = 0; i < 15; i++) {
              const d = 3 + i * 1.45,
                o = 0.7 * sin(i * 2.7 + seed)
              spike(h.x + sin(h.a) * d + cos(h.a) * o, h.z + cos(h.a) * d - sin(h.a) * o, rise(h.t - i * 0.009), 0.95, seed + i)
            }
        } else if (h.k === 'arm') {
          if (h.t < 0) {
            signs.strip(h.x, h.z, h.a, h.r, 0.9, sat(1 + h.t))
            for (let i = 1; i < 4; i++) signs.strip(h.x, h.z, h.a + Math.sign(h.v) * i * 0.16, h.r, 0.25, 0.1)
          }
          const a = arms[used++]
          if (a) {
            const down = h.t < 0 ? ease(sat((h.t + 0.5) / 0.5)) : 1,
              up = sat((h.end - h.t) / 0.4)
            a.root.visible = true
            const k = down * up
            dir.set(sin(h.a), (1 - k) * 1.3, cos(h.a)).normalize()
            a.root.quaternion.setFromUnitVectors(Yup, dir)
            a.root.position.set(h.x, floor(h.x, h.z) + 0.75, h.z)
            a.root.scale.setScalar(2.12)
            const lag = Math.sign(h.v) * (h.t > 0 ? 0.055 : -0.05)
            // The tip trails behind the sweep. The bend turns about the vertical of the world.
            side.set(0, 1, 0).applyQuaternion(back.copy(a.root.quaternion).invert())
            back.setFromAxisAngle(side, lag)
            euler.setFromQuaternion(back)
            a.root.userData.pose((i) => (i ? [euler.x + 0.02 * sin(clock * 7 - i), euler.y, euler.z] : [0, 0, 0]))
            a.state.y = 1.8
            if (h.t > 0 && Math.random() < dt * 40) {
              const d = 4 + Math.random() * 15
              fx.step(h.x + sin(h.a) * d, h.z + cos(h.a) * d, floor(h.x + sin(h.a) * d, h.z + cos(h.a) * d), 'soil', 3)
            }
          }
        }
        const mark = h.k + h.x.toFixed(1) + h.z.toFixed(1)
        if (h.t < 0) felt.delete(mark)
        else if (!felt.has(mark) && h.k !== 'arm') {
          felt.add(mark)
          sound(h.k === 'ring' ? 'ring' : 'spike', { x: h.x, z: h.z })
          const d = hypot(h.x - p.x, h.z - p.z)
          shake(0.42 * (1 - sat(d / 26)))
          if (h.k === 'ring') fx.dustRing(h.x, h.z, 2.6)
        }
      }
      if (f.open > 0 && !state.open) sound('open', { x: f.x, z: f.z })
      state.open = f.open > 0
    } else {
      state.hits.clear()
      felt.clear()
      state.open = false
    }
    /* ---- roots ---- */
    let k = 0
    if (!f && !s.freed[land.id])
      land.roots.forEach((r, i) => {
        const m = knots[k++],
          hp = s.roots[land.id][i]
        m.userData.gone = hp > 0 ? 0 : min(1, (m.userData.key === land.id ? m.userData.gone || 0 : 1) + dt / 0.9)
        m.userData.key = land.id
        const d = hypot(r.x - p.x, r.z - p.z)
        m.visible = d < 170 && m.userData.gone < 1
        if (!m.visible) return
        if (hp < m.userData.hp - 0.5) {
          m.userData.hit = 1
          fx.hit(r.x + (p.x - r.x) * 0.5, floor(r.x, r.z) + 1.1, r.z + (p.z - r.z) * 0.5)
          shake(0.2)
          sound(hp > 0 ? 'root' : 'snap', { x: r.x, z: r.z })
          if (hp <= 0) {
            fx.burst(r.x, floor(r.x, r.z) + 0.8, r.z, 46)
            shake(0.6)
          }
        }
        m.userData.hp = hp
        m.userData.hit = max(0, (m.userData.hit || 0) - dt * 5)
        const q = m.userData.hit,
          swell = 1 + 0.03 * sin(clock * 2.4 + i) + q * 0.12 * sin(clock * 60)
        const th = s.thorn && s.thorn.i === i && s.thorn.land === land.id ? s.thorn.t : -9
        const charge = sat((th + 1.1) / 1.1)
        m.position.set(r.x, height(r.x, r.z) - 0.2, r.z)
        m.rotation.y = i * 2.1
        m.scale.set(1.12 * swell, 1.12 * (1 - charge * 0.18 + q * 0.05), 1.12 * swell)
        m.userData.state.set(q * q * 0.5, 0.5 + charge * 2 + 0.4 * sin(clock * 3) + (1 - hp / rootHealth) * 0.7, m.userData.gone, 0)
        if (d < 40 && hp > 0)
          for (let j = 0; j < 2 && used < 7; j++) {
            const a = i + j * PI + 0.4
            upright(arms[used++], r.x + sin(a) * 1.5, r.z + cos(a) * 1.5, m.position.y, 0.5, a, clock + j * 2, charge)
          }
        if (th > -1.05) signs.disc(r.x, r.z, 4.7, sat(1 + th))
        if (th > -9 && state.thornT > -0.25 && th < -2) state.burst = { x: r.x, z: r.z, t: 0 }
        if (th > -9) state.thornT = th
      })
    for (; k < 3; k++) knots[k].visible = false
    if (state.burst) {
      const b = state.burst
      if (!b.t) {
        fx.dustRing(b.x, b.z, 3)
        sound('spike', { x: b.x, z: b.z })
        shake(0.35 * (1 - sat(hypot(b.x - p.x, b.z - p.z) / 20)))
      }
      b.t += dt
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4,
          d = 1.7 + 2.8 * ((i * 0.618) % 1)
        spike(b.x + sin(a) * d, b.z + cos(a) * d, rise(b.t - d * 0.012), 0.72, i + b.x)
      }
      if (b.t > 0.7) state.burst = null
    }
    thorns.count = spikes
    thorns.visible = spikes > 0
    if (spikes) thorns.instanceMatrix.needsUpdate = true
    signs.end()
    /* ---- flowers of the freed lands ---- */
    let n = 0
    for (let i = 0; i < 9; i++) {
      const c = i < 8 ? lands[i].heart : cistern,
        free = i < 8 ? s.freed[i] : s.ended
      if (!free || hypot(c.x - p.x, c.z - p.z) > 200) continue
      const grow = w?.land === i ? ease(sat((w.t - 1.4) / 2.6)) : 1
      o3.position.set(c.x, height(c.x, c.z) - 0.2, c.z)
      o3.rotation.set(0, i + 0.02 * sin(clock), 0)
      o3.scale.set(2.5 * grow, 3.4 * grow, 2.5 * grow).multiplyScalar(i === 8 ? 1.7 : 1)
      o3.updateMatrix()
      flowerMesh.setMatrixAt(n++, o3.matrix)
    }
    flowerMesh.count = n
    flowerMesh.visible = n > 0
    if (n) flowerMesh.instanceMatrix.needsUpdate = true
    /* ---- the basin ---- */
    const by = dist(p, cistern)
    basin.visible = by < 200
    for (const t of taps) {
      t.g.visible = by < 130
      const on = s.ended || (f?.sluice && f.sluice[t.v.id])
      t.open += ((on ? 1 : 0) - t.open) * (1 - exp(-3 * dt))
      t.wheel.rotation.y = t.open * 9
      t.jet.visible = t.open > 0.02
      t.jet.material.uniforms.flow.value = t.open
      if (t.jet.visible && t.g.visible && Math.random() < dt * 18) {
        const a = Math.atan2(cistern.x - t.v.x, cistern.z - t.v.z)
        fx.step(t.v.x + sin(a) * 8.6, t.v.z + cos(a) * 8.6, t.g.position.y, 'water', 1.4)
      }
    }
    return { land, near, wave: w }
  }
  return { update, setFlowerMaterial: (m) => (flowerMesh.material = m), state }
}
