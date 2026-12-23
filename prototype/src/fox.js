import * as T from 'three'
import { floor, clamp } from './world.js'
import { beast, bonesOf, texture } from './assets.js'
import { skeleton, reach, aimAt, Chain, ease, mix, sat } from './rig.js'
import { pelt } from './pelt.js'
import { clothe, lambert } from './matter.js'
import { air } from './air.js'

const { sin, cos, abs, PI, exp, max, min, atan2 } = Math
const TAU = PI * 2
const vec = (...v) => new T.Vector3(...v)
const X = vec(1, 0, 0),
  Y = vec(0, 1, 0),
  Z = vec(0, 0, 1)

function eye(gray) {
  const g = new T.Group()
  const ball = new T.Mesh(
    new T.SphereGeometry(0.073, 20, 16),
    lambert(
      {},
      {
        key: 'eye' + gray,
        clean: true,
        gloss: 1.6,
        sharp: 90,
        rim: 0.2,
        extra: {
          vertexHead: 'varying vec3 vEye;\n',
          vertex: 'vEye=position/.073;\n',
          head: 'varying vec3 vEye;\n',
          color: `
          vec2 e=vEye.xy*vec2(1.,.94);
          float r=length(e),a=atan(e.y,e.x);
          float ray=.75+.25*sin(a*23.+sin(a*7.)*2.);
          vec3 iris=mix(${gray ? 'vec3(.02,.20,.26),vec3(.16,.62,.62)' : 'vec3(.20,.055,.005),vec3(.85,.36,.04)'},smoothstep(.25,.72,r)*ray*(.72-.4*e.y));
          diffuseColor.rgb=mix(iris,vec3(.006,.004,.007),1.-smoothstep(.40,.47,r));
          diffuseColor.rgb*=1.-smoothstep(.70,.80,r)*.95;`,
          light: `
          outgoingLight+=vec3(1.1,1.06,.98)*smoothstep(.17,.11,length(vEye.xy-vec2(-.27,.33)))*step(0.,vEye.z);
          outgoingLight+=vec3(.4,.42,.45)*smoothstep(.09,.05,length(vEye.xy-vec2(.26,-.3)))*step(0.,vEye.z);`,
        },
      },
    ),
  )
  ball.scale.set(1, 1.0, 0.8)
  const skin = new T.MeshLambertMaterial({ color: gray ? 0x5b6b80 : 0xa84312 })
  const lid = new T.Mesh(new T.SphereGeometry(0.079, 18, 9, 0, TAU, 0, PI * 0.5), clothe(skin, { clean: true }))
  lid.scale.set(1, 1.0, 0.84)
  g.add(ball, lid)
  g.userData.lid = lid
  return g
}
// A cloak of real leaves for Sureau, sewn in three overlapping rows.
function cloak(rig) {
  const p = [],
    n = [],
    t = [],
    si = [],
    sw = [],
    idx = []
  const id = (name) => rig.bones.findIndex((b) => b.name === name)
  const joints = [id('chest'), id('cape0'), id('cape1'), id('cape2')]
  const leaf = (angle, y, r, length, width, lift, row, tilt) => {
    const start = p.length / 3
    for (let i = 0; i <= 6; i++)
      for (let j = 0; j <= 4; j++) {
        const u = i / 6,
          v = j / 2 - 1
        const a = angle + (v * width * 0.5 + tilt * u) / r
        const flare = r + lift + u * length * 0.34 + 0.02 * (1 - v * v) - 0.035 * u * u
        const h = y - u * length * 0.93
        p.push(-sin(a) * flare * 1.08, h, -cos(a) * flare)
        const nn = vec(-sin(a), 0.32, -cos(a)).addScaledVector(vec(cos(a), 0, -sin(a)), -v * 0.35).normalize()
        n.push(nn.x, nn.y, nn.z)
        t.push(j / 4, 1 - u)
        const s = clamp((1.12 - h) / 0.2, 0, 2.999),
          k = whole(s)
        si.push(joints[k], joints[k + 1], 0, 0)
        sw.push(1 - (s - k), s - k, 0, 0)
        if (i && j) {
          const c = start + i * 5 + j
          idx.push(c - 6, c - 5, c, c - 6, c, c - 1)
        }
      }
  }
  const whole = Math.floor
  for (const [row, y, count, r, length, spread] of [
    [2, 0.86, 5, 0.255, 0.46, 0.95],
    [1, 1.0, 6, 0.215, 0.42, 1.25],
    [0, 1.15, 6, 0.165, 0.36, 1.75],
  ])
    for (let i = 0; i < count; i++) {
      const a = ((i / (count - 1)) * 2 - 1) * spread
      leaf(a, y - abs(a) * 0.03, r, length * (1 - abs(a) * 0.13), 0.235, (2 - row) * -0.004 + (i % 2) * 0.014 + (row === 0) * 0.02, row, sin(i * 5) * 0.03)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(t, 2))
  g.setAttribute('skinIndex', new T.Uint8BufferAttribute(si, 4))
  g.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4))
  g.setIndex(idx)
  return new T.SkinnedMesh(
    g,
    lambert({ map: texture('leaf', true, false), alphaTest: 0.5, side: T.DoubleSide, color: 0xffffff }, { kind: 'leaf', key: 'cloak', clean: true, extra: { color: 'diffuseColor.rgb*=vec3(2.,2.3,1.5);' } }),
  )
}
// The bright arc left by the needle.
function trail(root) {
  const n = 12,
    g = new T.BufferGeometry(),
    at = new Float32Array(n * 6),
    fade = new Float32Array(n * 2),
    idx = []
  for (let i = 0; i < n; i++) {
    fade[i * 2] = fade[i * 2 + 1] = 1 - i / (n - 1)
    if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1)
  }
  g.setAttribute('position', new T.BufferAttribute(at, 3))
  g.setAttribute('fade', new T.BufferAttribute(fade, 1))
  g.setIndex(idx)
  const m = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms: { force: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      vertexShader: 'attribute float fade;varying float f;void main(){f=fade;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying float f;uniform float force;void main(){gl_FragColor=vec4(mix(vec3(1.,.55,.2),vec3(1.3,1.25,1.1),f)*f*f*force,1.);}',
    }),
  )
  m.frustumCulled = false
  m.visible = false
  const points = []
  return {
    mesh: m,
    update(inner, outer, force) {
      m.visible = force > 0.01
      if (!m.visible) {
        points.length = 0
        return
      }
      points.unshift([...inner.toArray(), ...outer.toArray()])
      if (points.length > n) points.pop()
      for (let i = 0; i < n; i++) at.set(points[min(i, points.length - 1)], i * 6)
      g.attributes.position.needsUpdate = true
      m.material.uniforms.force.value = force
    },
  }
}

export function fox(gray) {
  const root = new T.Group(),
    pivot = new T.Group()
  root.add(pivot)
  const rig = skeleton(bonesOf(gray ? 'brume' : 'fox'), pivot),
    B = rig.by
  const fur = pelt(gray ? 'brume' : 'fox', { layers: 12, fine: 118 })
  const body = new T.SkinnedMesh(fur.geometry, fur.material)
  // The first layer alone draws the shadow.
  body.castShadow = true
  body.receiveShadow = true
  let coat = 1
  body.onBeforeShadow = () => {
    coat = fur.geometry.instanceCount
    fur.geometry.instanceCount = 1
  }
  body.onAfterShadow = () => (fur.geometry.instanceCount = coat)
  const gearGeo = beast(gray ? 'gearBrume' : 'gearSureau')
  const gear = new T.SkinnedMesh(
    gearGeo,
    lambert(
      {},
      {
        key: 'gear',
        clean: true,
        rim: 0.12,
        extra: {
          vertexHead: 'attribute vec4 coat;varying vec4 vCoat;\n',
          vertex: 'vCoat=coat;\n',
          head: 'varying vec4 vCoat;\n',
          color: 'diffuseColor.rgb=pow(vCoat.rgb,vec3(2.2));\nfloat metal=max(smoothstep(.84,.9,vCoat.b),step(abs(vCoat.r-.85)+abs(vCoat.g-.63)+abs(vCoat.b-.235),.09));\n',
          light: 'vec3 H=normalize(L+V);float sp=max(0.,dot(N,H));outgoingLight+=metal*(sky*(.25+.6*rim)*diffuseColor.rgb*1.6+air[1].rgb*shade*pow(sp,50.)*diffuseColor.rgb*1.5)+air[1].rgb*shade*pow(sp,14.)*.025*(1.-metal);\n',
        },
      },
    ),
  )
  gear.castShadow = true
  const skins = [body, gear]
  if (!gray) {
    const c = cloak(rig)
    c.castShadow = true
    skins.push(c)
  }
  for (const s of skins) {
    s.frustumCulled = false
    s.bind(rig.skeleton, new T.Matrix4())
    pivot.add(s)
  }
  const eyes = [-1, 1].map((s) => {
    const e = eye(gray)
    e.position.set(s * 0.138, 0.232, 0.196)
    e.rotation.set(-0.03, s * 0.46, s * 0.16)
    e.userData.side = s
    B.head.add(e)
    return e
  })
  const arc = trail(root)
  const tailBones = [0, 1, 2, 3, 4, 5].map((i) => B['tail' + i])
  const tail = new Chain(tailBones, vec(0, 0.24, 0.04), { stiff: 210, damp: 11, loose: 0.8, weight: 1.5 })
  const cape = new Chain([B.cape0, B.cape1, B.cape2], vec(0, -0.2, -0.05), { stiff: 90, damp: 9, loose: 0.7, weight: 5 })
  const feet = ['L', 'R'].map((k, i) => ({
    s: i ? 1 : -1,
    thigh: B['thigh' + k],
    shin: B['shin' + k],
    foot: B['foot' + k],
    upper: B['arm' + k],
    fore: B['fore' + k],
    hand: B['hand' + k],
    rest: B['foot' + k].userData.bind,
    ear: B['ear' + k],
    down: true,
    lift: 0,
  }))
  const S = { stride: 0, run: 0, turn: 0, air: 0, land: 0, glide: 0, swim: 0, ride: 0, held: 0, aboard: 0, fall: 0, lean: 0, idle: 0, vy: 0, last: 0, accel: 0, hurt: 0, hp: 100, look: 0, slope: 0, sink: 0, flop: 0 }
  let posed = false,
    wasUp = false,
    spin = 0
  const place = vec(),
    pole = vec(),
    q = new T.Quaternion(),
    q2 = new T.Quaternion(),
    inner = vec(),
    outer = vec(),
    push = vec(),
    e = new T.Euler(),
    prev = vec()
  const turnBone = (bone, x, y, z) => bone.quaternion.setFromEuler(e.set(x, y, z))
  // Needle paths for the three linked cuts: hand position and blade direction, in fox space.
  const cuts = [
    [
      [0.52, 1.2, -0.1, 0.9, 0.55, -0.6],
      [0.62, 1.1, 0.32, 0.85, 0.1, 0.55],
      [0.12, 0.98, 0.62, -0.2, 0.0, 1],
      [-0.34, 0.9, 0.4, -1, -0.12, 0.25],
      [-0.3, 0.86, 0.25, -0.9, -0.3, 0.3],
    ],
    [
      [-0.34, 0.95, 0.3, -1, 0.3, -0.2],
      [-0.28, 0.92, 0.48, -0.75, 0.1, 0.7],
      [0.16, 1.02, 0.64, 0.25, 0.12, 1],
      [0.6, 1.2, 0.22, 1, 0.45, -0.1],
      [0.52, 1.1, 0.1, 0.8, 0.5, -0.1],
    ],
    [
      [0.26, 1.62, -0.08, 0.1, 0.75, -0.8],
      [0.24, 1.72, 0.2, 0.0, 1, 0.15],
      [0.14, 1.2, 0.68, -0.05, 0.1, 1],
      [0.08, 0.72, 0.62, -0.1, -0.75, 0.75],
      [0.14, 0.7, 0.5, 0, -0.5, 0.9],
    ],
  ]
  function sampleCut(k, t, hand, blade) {
    const c = cuts[k],
      f = clamp(t, 0, 0.9999) * (c.length - 1),
      i = Math.floor(f),
      u = ease(f - i)
    hand.set(mix(c[i][0], c[i + 1][0], u), mix(c[i][1], c[i + 1][1], u), mix(c[i][2], c[i + 1][2], u))
    blade.set(mix(c[i][3], c[i + 1][3], u), mix(c[i][4], c[i + 1][4], u), mix(c[i][5], c[i + 1][5], u)).normalize()
  }
  const hand = vec(),
    blade = vec(),
    needleRest = vec(0.03, 0.1, 1).normalize()
  root.userData.fur = fur
  root.userData.setDetail = (layers) => {
    fur.geometry.instanceCount = layers
    fur.uniforms.layers.value = layers
  }
  root.userData.head = B.head
  root.userData.animate = (p, clock, held, dt, aboard = false, paddling = false, gaze = null) => {
    const k = 1 - exp(-13 * dt),
      slow = 1 - exp(-6 * dt),
      ground = root.position.y
    const speed = Number.isFinite(p.speed) ? p.speed : 0
    const flying = p.y > 0.04 && !p.ride
    S.stride += ((aboard || p.swim || p.ride ? 0 : clamp(speed / 3.6, 0, 1)) - S.stride) * k
    S.run += (sat((speed - 4) / 5.5) * S.stride - S.run) * k
    S.glide += ((p.glide ? 1 : 0) - S.glide) * k
    S.swim += ((p.swim ? 1 : 0) - S.swim) * slow
    S.ride += ((p.ride ? 1 : 0) - S.ride) * k
    S.held += ((held ? 1 : 0) - S.held) * k
    S.aboard += ((aboard ? 1 : 0) - S.aboard) * k
    S.flop += ((p.down > 0 || !p.hp ? 1 : 0) - S.flop) * (1 - exp(-7 * dt))
    S.air += ((flying ? 1 : 0) - S.air) * (1 - exp(-22 * dt))
    if (p.hp < S.hp - 0.5) S.hurt = 1
    S.hp = p.hp
    S.hurt = max(0, S.hurt - dt * 3.2)
    const acc = dt > 0 ? (speed - S.last) / dt : 0
    S.last = speed
    S.accel += (clamp(acc / 45, -1, 1) - S.accel) * k
    if (wasUp && !flying) S.land = 1
    wasUp = flying
    S.land = max(0, S.land - dt * 3.6)
    // Heading
    const offset = atan2(sin(p.angle - root.rotation.y), cos(p.angle - root.rotation.y))
    if (dt === 0 || !posed) root.rotation.y = p.angle
    else root.rotation.y += offset * (1 - exp(-(p.ride ? 9 : 15) * dt))
    const rate = dt > 0 ? clamp((offset * (1 - exp(-15 * dt))) / dt / 9, -1, 1) : 0
    S.turn += (rate - S.turn) * k
    posed = true
    const t = clock + (gray ? 1.7 : 0),
      yaw = root.rotation.y,
      sy = sin(yaw),
      cy = cos(yaw)
    const idle = (1 - S.stride) * (1 - S.air) * (1 - S.swim) * (1 - S.ride)
    // Phase of the gait. One turn covers a stride, so a planted paw stays on its spot.
    if (idle > 0.8 && abs(offset) > 0.25) spin += dt * 9
    const phase = p.steps + spin
    const cycle = TAU / (3.9 - (p.hustle || 0)),
      duty = mix(0.56, 0.3, S.run),
      span = cycle * duty * S.stride
    // Dodge: a real somersault around the belly.
    const roll = flying || p.ride ? 0 : clamp((0.85 - p.dash) / 0.4, 0, 1),
      rolling = p.dash > 0.44 && roll < 1 && !p.ride,
      tuck = rolling ? sin(PI * roll) : 0
    const crouch = sin(PI * S.land) * 0.75 * (1 - S.swim)
    const work = sin((PI * (p.reach || 0)) / 0.46)
    const cut = p.hit > 0 ? 1 - p.hit / 0.32 : -1,
      combo = p.combo || 0,
      lunge = cut >= 0 ? sin(PI * sat(cut * 1.15)) : 0

    /* ---- hips ---- */
    const bob = -abs(sin(phase)) * 0.04 * S.stride + 0.05 * S.run * cos(phase * 2 + 0.6)
    const breath = sin(t * 2.1)
    let drop = 0
    // Feel the ground under both paws before placing the hips.
    const under = feet.map((f) => {
      const x = root.position.x + f.s * 0.14 * cy,
        z = root.position.z - f.s * 0.14 * sy
      return clamp(floor(x, z) - ground, -0.35, 0.35)
    })
    if (!flying) drop = min(under[0], under[1], 0) * 0.85
    const ahead = clamp(floor(root.position.x + sy * 0.5, root.position.z + cy * 0.5) - floor(root.position.x - sy * 0.5, root.position.z - cy * 0.5), -0.8, 0.8)
    S.slope += ((flying ? 0 : ahead) - S.slope) * slow
    S.sink += (drop - S.sink) * k
    pivot.position.y = 0
    pivot.position.z = 0
    const hips = B.hips
    hips.position.copy(hips.userData.rest)
    hips.position.y +=
      bob + breath * 0.004 * idle + S.sink - crouch * 0.17 - work * 0.1 - tuck * 0.2 - lunge * 0.05 - 0.03 * S.run - S.flop * 0.42 - S.held * 0.05 + (p.ride ? 0 : p.y)
    hips.position.x += sin(phase) * 0.022 * S.stride + sin(t * 0.7) * 0.012 * idle
    hips.position.z += lunge * (combo === 2 ? 0.2 : 0.1) - S.held * 0.06
    // Swimming brings the back up to the surface.
    hips.position.y += S.swim * (-0.32 + 0.035 * sin(t * 2.6))
    const leanX = 0.1 * S.stride + 0.2 * S.run + S.accel * 0.22 + S.held * -0.22 + S.slope * 0.22 * S.stride + S.glide * 0.42 + S.swim * 1.22 + S.air * (1 - S.glide) * clamp(p.vy * -0.022 + 0.1, -0.12, 0.35) + S.ride * 0.18 - S.hurt * 0.3
    const bank = -S.turn * (0.16 + 0.24 * S.run) * (S.stride + S.glide)
    turnBone(hips, leanX * 0.55 + crouch * 0.12 + work * 0.2, sin(phase) * -0.13 * S.stride, bank * 0.6 + cos(phase) * 0.045 * S.stride)
    if (rolling) {
      // Turn the whole body about its middle, not about the feet.
      const a = TAU * ease(roll)
      hips.quaternion.premultiply(q.setFromAxisAngle(X, a))
      hips.position.y += 0.02 + 0.12 * sin(PI * roll)
    }
    if (S.flop > 0.01) hips.quaternion.multiply(q.setFromAxisAngle(Z, 1.45 * S.flop * (gray ? -1 : 1)))
    const twist = cut >= 0 ? [mix(-0.75, 0.85, ease(sat(cut * 1.7))), mix(0.8, -0.7, ease(sat(cut * 1.7))), mix(-0.25, 0.1, cut)][combo] : 0
    const fade = cut >= 0 ? min(1, cut * 6) * min(1, (1 - cut) * 5) : 0
    turnBone(B.spine, leanX * 0.3 + tuck * 0.75 + crouch * 0.2 + work * 0.22 + breath * 0.012 * idle, sin(phase) * 0.09 * S.stride + twist * fade * 0.4, bank * 0.25 - cos(phase) * 0.03 * S.stride)
    turnBone(B.chest, leanX * 0.12 + tuck * 0.7 + breath * 0.02 * idle + (combo === 2 ? mix(-0.3, 0.45, sat(cut * 1.6)) * fade : 0), sin(phase) * 0.17 * S.stride * (1 - fade) + twist * fade * 0.6, bank * 0.15 - cos(phase) * 0.03 * S.stride)

    /* ---- head: stays level, leads the turn, looks at what matters ---- */
    let look = 0,
      nod = 0
    if (gaze) {
      const dx = gaze.x - root.position.x,
        dz = gaze.z - root.position.z,
        a = atan2(sin(atan2(dx, dz) - yaw), cos(atan2(dx, dz) - yaw))
      if (abs(a) < 1.7) {
        look = clamp(a, -1.05, 1.05)
        nod = clamp(((gaze.y ?? ground) - ground) * -0.12, -0.3, 0.2)
      }
    } else if (idle > 0.6) look = 0.55 * sin(t * 0.43) * Math.sign(sin(t * 0.19 + 1)) * sat(sin(t * 0.31) * 3)
    S.look += (look * (1 - S.run * 0.7) - S.look) * (1 - exp(-5 * dt))
    const up = -(leanX * 0.97) - crouch * 0.3 - work * 0.25
    turnBone(B.neck, up * 0.4 + tuck * 0.5, S.turn * 0.24 + S.look * 0.35, -bank * 0.4)
    turnBone(B.head, up * 0.5 + tuck * 0.6 + nod + work * 0.35 + 0.03 * sin(phase * 2) * S.stride + 0.025 * sin(t * 1.3) * idle, S.turn * 0.3 + S.look * 0.65 - sin(phase) * 0.05 * S.stride, -bank * 0.45 + 0.05 * sin(t * 0.9) * idle + S.hurt * 0.3)

    /* ---- legs ---- */
    root.updateWorldMatrix(true, false)
    hips.updateMatrix()
    pivot.updateMatrixWorld(false)
    hips.updateWorldMatrix(false, false)
    feet.forEach((f, i) => {
      const u = ((((phase / TAU + (i ? 0.5 : 0)) % 1) + 1) % 1)
      let fz, fy, pitch
      if (u < duty) {
        const s = u / duty
        fz = mix(span / 2, -span / 2, s)
        fy = 0
        pitch = 0.55 * S.stride * max(0, s - 0.62) * 2.6 - 0.2 * S.stride * max(0, 0.2 - s) * 5
      } else {
        const s = (u - duty) / (1 - duty)
        fz = mix(-span / 2, span / 2, ease(s))
        fy = sin(PI * s) ** 1.2 * (0.1 + 0.2 * S.run) * S.stride
        pitch = mix(1.1 + 0.5 * S.run, -0.25, ease(s)) * S.stride
      }
      const planted = u < duty && S.stride > 0.2 && !flying && !p.swim && !p.ride
      if (planted && !f.down) root.userData.onStep?.(i, root.position.x + f.s * 0.14 * cy + fz * sy, root.position.z - f.s * 0.14 * sy + fz * cy)
      f.down = planted
      const x = f.s * mix(0.135, 0.105, S.run)
      // Leave the ground: knees up first, then reach for the landing.
      const fallT = sat(-p.vy / 9)
      const az = f.s * 0.16 * (1 - fallT) + 0.05,
        ay = p.y + mix(0.27 + 0.08 * f.s, 0.02, fallT) + S.glide * 0.1
      fz = mix(fz, az - S.glide * 0.4, S.air)
      fy = mix(fy, ay, S.air)
      pitch = mix(pitch, 0.7 + S.glide * 0.5, S.air)
      if (S.swim > 0.01) {
        const kick = sin(t * 7 + i * PI)
        fz = mix(fz, -0.62 + 0.05 * kick, S.swim)
        fy = mix(fy, 0.2 + 0.15 * kick, S.swim)
        pitch = mix(pitch, 1.4, S.swim)
      }
      if (S.ride > 0.01) {
        fz = mix(fz, 0.17, S.ride)
        fy = mix(fy, 0.17, S.ride)
        pitch = mix(pitch, -0.1, S.ride)
      }
      if (S.aboard > 0.01) {
        fz = mix(fz, 0.2 + 0.05 * f.s, S.aboard)
        fy = mix(fy, 0.0, S.aboard)
      }
      const gx = root.position.x + x * cy + fz * sy,
        gz = root.position.z - x * sy + fz * cy
      f.lift += ((flying || p.swim || p.ride || aboard ? 0 : clamp(floor(gx, gz) - ground, -0.4, 0.4)) - f.lift) * (1 - exp(-28 * dt))
      if (tuck > 0.01 || S.flop > 0.02) {
        // Curl up with the body.
        const c = max(tuck, S.flop * 0.6)
        q.copy(hips.quaternion)
        place.set(x, -0.16, 0.24).applyMatrix4(hips.matrixWorld)
        const free = vec(gx, root.position.y + fy + f.lift + f.rest.y, gz)
        place.lerp(free, 1 - sat(c * 1.6))
      } else place.set(gx, root.position.y + fy + f.lift + f.rest.y + sin(max(0, pitch)) * 0.07, gz)
      const wide = S.ride * 0.17
      if (wide) place.x += f.s * wide * cy, place.z -= f.s * wide * sy
      pole.set(f.s * (0.12 + S.ride * 0.6), 0.1, 1).applyQuaternion(root.quaternion)
      if (S.swim > 0.4) pole.set(0, -1, 0.3).applyQuaternion(root.quaternion)
      if (tuck > 0.3) pole.set(0, 0.2, 1).applyQuaternion(hips.getWorldQuaternion(q2))
      reach(f.thigh, f.shin, f.foot, place, pole)
      // Keep the paw flat, then roll it over the toes.
      f.shin.getWorldQuaternion(q).invert()
      q2.setFromAxisAngle(X, pitch + (planted ? -S.slope * 0.8 : 0)).premultiply(root.quaternion)
      if (tuck > 0.3 || S.flop > 0.5) f.foot.quaternion.identity()
      else f.foot.quaternion.copy(q.multiply(q2))
    })

    /* ---- arms ---- */
    B.chest.updateWorldMatrix(true, false)
    feet.forEach((f, i) => {
      const s = f.s,
        swing = sin(phase) * s
      const relaxed = 0.62
      let ux = -swing * (0.55 + 0.45 * S.run) * S.stride - 0.1 * S.run,
        uz = s * (relaxed - 0.3 * S.stride + 0.03 * sin(t * 2.1) * idle),
        fx = -(0.35 + (0.75 + 0.55 * S.run) * S.stride + 0.2 * swing * S.stride)
      if (s > 0) ux += 0.3 * S.run
      ux = mix(ux, -0.5 + clamp(p.vy * 0.05, -0.5, 0.5), S.air * (1 - S.glide))
      uz = mix(uz, -s * 0.35, S.air * (1 - S.glide))
      turnBone(f.upper, ux - tuck * 1.1, 0, -uz)
      turnBone(f.fore, fx - tuck * 1.2, s * -0.3, 0)
      turnBone(f.hand, 0, 0, 0)
      // Carry the needle low at rest and swept back at speed.
      if (s > 0) turnBone(f.hand, mix(0.72, 2.45, sat(S.stride * 0.5 + S.run)) - (ux + fx + leanX * 0.97), 0.25 * (1 - S.run), 0)
      const grab = (x, y, z, w, px, py, pz) => {
        if (w < 0.02) return
        q.copy(f.upper.quaternion)
        q2.copy(f.fore.quaternion)
        place.set(x, y, z).applyMatrix4(root.matrixWorld)
        pole.set(px, py, pz).applyQuaternion(root.quaternion)
        reach(f.upper, f.fore, f.hand, place, pole)
        f.upper.quaternion.copy(q.slerp(f.upper.quaternion, w))
        f.fore.quaternion.copy(q2.slerp(f.fore.quaternion, w))
      }
      grab(s * 0.22, 0.62, 0.62, S.held, s, -0.6, 0)
      grab(s * 0.16, 2.02 + p.y, 0.16, S.glide, s, 0, 0.6)
      grab(s * 0.17, 0.92 - 0.02 * sin(phase), 0.55, S.ride, s, -0.5, 0)
      if (S.aboard > 0.02) {
        const row = paddling ? sin(clock * 7) : 0.2 * sin(t)
        grab(s * 0.2, 0.75 + 0.1 * row, 0.5 + 0.22 * row, S.aboard, s, -0.6, 0)
      }
      if (S.swim > 0.02) {
        const a = t * 5.2 + (i ? PI : 0)
        grab(s * (0.3 + 0.12 * sin(a)), 0.52 + 0.16 * cos(a), 0.62 + 0.3 * sin(a), S.swim, s, 0.4, 0)
      }
      if (work > 0.02 && !held) grab(s * 0.14, 0.42, 0.58, work * (i ? 0.75 : 1), s, 0.2, -0.3)
      if (s > 0 && fade > 0.01) {
        sampleCut(combo, sat(cut * 1.35), hand, blade)
        hand.z += hips.position.z - hips.userData.rest.z
        grab(hand.x, hand.y + (p.ride ? 0 : p.y), hand.z, fade, 1, -0.4, -0.3)
        f.fore.updateWorldMatrix(true, false)
        blade.applyQuaternion(root.quaternion)
        f.fore.getWorldQuaternion(q)
        q2.setFromUnitVectors(needleRest, blade.applyQuaternion(q.invert()))
        f.hand.quaternion.slerp(q2, fade)
      }
    })

    /* ---- springs ---- */
    prev.set(air[32], 0, air[33])
    const wag = idle * (0.34 * sin(t * 2.2) * (0.4 + 0.6 * sat(sin(t * 0.37) * 2)))
    tailBones.forEach((b, i) => {
      const curl = [0.12, 0.06, -0.02, -0.06, -0.1, -0.1][i]
      turnBone(
        b,
        curl * idle - S.run * [0.5, 0.05, -0.12, -0.24, -0.26, -0.2][i] * -1 - S.swim * 0.18 + tuck * 0.35 - S.air * 0.1 + 0.04 * sin(phase * 2 - i * 0.7) * S.stride + leanX * (i ? 0 : -0.5),
        wag * (0.5 + i * 0.16) - S.turn * 0.16 + sin(phase - i * 0.6) * 0.1 * S.stride,
        0,
      )
    })
    push.set(prev.x * 2.2 * air[34], 0, prev.z * 2.2 * air[34])
    tail.update(dt, push)
    turnBone(B.cape0, -leanX * 0.35 + 0.12 * S.stride + 0.35 * S.run + S.glide * 0.6, 0, 0)
    turnBone(B.cape1, 0.1 * S.stride + 0.25 * S.run, 0, 0)
    turnBone(B.cape2, 0.05 + 0.2 * S.run, 0, 0)
    push.multiplyScalar(2.4)
    cape.update(dt, push)
    for (const f of feet) {
      const flick = max(0, sin(t * 0.9 + f.s * 2.1)) ** 60
      turnBone(f.ear, -0.5 * S.run - 0.12 * S.stride - 0.3 * S.air * sat(p.vy / 6) + 0.25 * S.air * sat(-p.vy / 6) - S.hurt * 0.6 - tuck * 0.5 - S.flop * 0.4 + 0.05 * sin(phase * 2) * S.stride, f.s * (0.25 * flick + 0.1 * S.look * f.s), -f.s * (0.14 * S.run + 0.22 * flick + S.hurt * 0.4 + S.flop * 0.3 + 0.02 * sin(t * 1.7)))
    }
    // Blinks come in ones and twos.
    const beat = (t * 0.31) % 1,
      wink = max(exp(-((beat - 0.5) ** 2) * 9000), exp(-((beat - 0.545) ** 2) * 9000) * (Math.floor(t * 0.31) % 3 === 0 ? 1 : 0))
    const shut = max(wink, S.flop, S.hurt * 0.6, idle * 0.08, S.run * 0.16)
    for (const v of eyes) {
      v.userData.lid.rotation.x = mix(-0.78, 0.66, shut)
      v.userData.lid.rotation.z = v.userData.side * -0.2
      v.userData.lid.visible = true
    }
    // The coat trails behind the movement.
    const flow = clamp(speed * 0.045, 0, 0.55)
    fur.uniforms.drag.value.set(0, 0.05 * sin(t * 3), -flow)
    root.updateMatrixWorld(true)
    if (cut >= 0) {
      inner.set(0.03, 0.06, 0.32).applyMatrix4(B.handR.matrixWorld)
      outer.set(0.045, 0.13, 1.06).applyMatrix4(B.handR.matrixWorld)
      arc.update(inner, outer, fade * (combo === 2 ? 1.25 : 0.85) * sat((cut - 0.12) * 8))
    } else arc.update(inner, outer, 0)
  }
  root.userData.arc = arc.mesh
  return root
}
