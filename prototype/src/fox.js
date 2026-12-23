import * as T from 'three'
import { floor, clamp } from './world.js'
import { beast, bonesOf, texture } from './assets.js'
import { skeleton, reach, Chain, ease, mix, sat } from './rig.js'
import { Actor, Spring, cuts, curve } from './moves.js'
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
  const g = new T.Group(),
    pupil = { value: 1 }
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
          uniforms: { pupil },
          vertexHead: 'varying vec3 vEye;\n',
          vertex: 'vEye=position/.073;\n',
          head: 'varying vec3 vEye;uniform float pupil;\n',
          color: `
          vec2 e=vEye.xy*vec2(1.,.94);
          float r=length(e),a=atan(e.y,e.x);
          float ray=.75+.25*sin(a*23.+sin(a*7.)*2.);
          vec3 iris=mix(${gray ? 'vec3(.02,.20,.26),vec3(.16,.62,.62)' : 'vec3(.20,.055,.005),vec3(.85,.36,.04)'},smoothstep(.25,.72,r)*ray*(.72-.4*e.y));
          diffuseColor.rgb=mix(iris,vec3(.006,.004,.007),1.-smoothstep(.40*pupil,.47*pupil,r));
          diffuseColor.rgb*=1.-smoothstep(.70,.80,r)*.95;`,
          light: `
          outgoingLight+=vec3(1.1,1.06,.98)*smoothstep(.17,.11,length(vEye.xy-vec2(-.27,.33)))*step(0.,vEye.z);
          outgoingLight+=vec3(.4,.42,.45)*smoothstep(.09,.05,length(vEye.xy-vec2(.26,-.3)))*step(0.,vEye.z);`,
        },
      },
    ),
  )
  ball.scale.set(1, 1.0, 0.8)
  // Fur-coloured lids with a dark lash line along the edge.
  const skin = new T.MeshLambertMaterial({ color: 0xffffff, vertexColors: true })
  const tones = [new T.Color(gray ? 0x8b9db0 : 0xe0681f), new T.Color(gray ? 0x2a2b3c : 0x3a1710)]
  const lash = (g, edge) => {
    const c = []
    const at = g.attributes.position
    for (let i = 0; i < at.count; i++) {
      const rim = abs(at.getY(i)) < edge,
        strand = 0.8 + 0.2 * sin(i * 12.9) - 0.3 * sat((abs(at.getY(i)) - 0.045) / 0.03)
      c.push(...tones[+rim].toArray().map((v) => v * (rim ? 1 : strand)))
    }
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3))
    return g
  }
  const lid = new T.Mesh(lash(new T.SphereGeometry(0.079, 20, 14, 0, TAU, 0, PI * 0.5), 0.006), clothe(skin, { clean: true, key: 'lid', rim: 0.3 }))
  lid.scale.set(1, 1.0, 0.84)
  // The lower lid rises in a smile and in a glare.
  const low = new T.Mesh(lash(new T.SphereGeometry(0.0775, 20, 14, 0, TAU, PI * 0.5, PI * 0.5), 0.003), lid.material)
  low.scale.copy(lid.scale)
  g.add(ball, lid, low)
  Object.assign(g.userData, { lid, low, ball, pupil })
  return g
}
// Two small fangs hang from the upper lip. They only show when the mouth opens.
function teeth() {
  const p = [],
    n = []
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const at = (k, r, y) => [s * 0.034 + r * cos((k * PI) / 3), y, 0.378 + r * sin((k * PI) / 3)]
      p.push(...at(i + 1, 0.0075, 0.104), ...at(i, 0.0075, 0.104), s * 0.034, 0.066, 0.38)
      for (let k = 0; k < 3; k++) n.push(cos(((i + 0.5) * PI) / 3), 0.1, sin(((i + 0.5) * PI) / 3))
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3))
  return g
}
// Give the scanned head a jaw, brows and corners of the mouth.
const features = [
  ['jaw', [0, 1.315, 0.13], 4],
  ['browL', [-0.125, 1.56, 0.17], 4],
  ['browR', [0.125, 1.56, 0.17], 4],
  ['lipL', [-0.07, 1.312, 0.33], 4],
  ['lipR', [0.07, 1.312, 0.33], 4],
]
const step = (a, b, v) => ease(sat((v - a) / (b - a)))
function animateFace(g, first) {
  const at = g.attributes.position,
    index = new T.BufferAttribute(new Uint8Array(at.count * 4), 4),
    weight = new T.BufferAttribute(new Float32Array(at.count * 4), 4)
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i),
      y = at.getY(i),
      z = at.getZ(i),
      ax = abs(x),
      own = []
    if (y > 1.2 && y < 1.7 && z > 0.05) {
      const lip = 1.318 - 0.12 * ax
      const jaw = (y < lip ? 1 : 0) * step(0.14, 0.24, z) * step(0.125, 0.085, ax) + step(lip + 0.03, lip - 0.01, y) * step(0.05, 0.14, z) * step(0.24, 0.14, z) * 0.35 * step(0.15, 0.09, ax)
      const brow = step(0.1, 0.045, Math.hypot((ax - 0.125) * 0.8, y - 1.562, (z - 0.19) * 0.5)) * step(0.03, 0.08, ax)
      const lips = step(0.055, 0.015, Math.hypot(ax - 0.07, y - 1.312, (z - 0.34) * 0.5))
      const side = x > 0 ? 1 : 0
      if (jaw > 0.01) own.push([first, jaw * (1 - lips * 0.35)])
      if (brow > 0.01) own.push([first + 1 + side, brow])
      if (lips > 0.01) own.push([first + 3 + side, lips * (jaw > 0.01 ? 0.35 : 1)])
    }
    let left = 1
    own.slice(0, 2).forEach(([b, w], k) => {
      w = min(w, left)
      left -= w
      index.setComponent(i, k, b)
      weight.setComponent(i, k, w)
    })
    const taken = min(own.length, 2)
    // The strongest bones of the scan share what is left.
    const old = [0, 1, 2, 3].map((k) => [g.attributes.skinIndex.getComponent(i, k), g.attributes.skinWeight.getComponent(i, k)]).sort((a, b) => b[1] - a[1])
    const kept = old.slice(0, 4 - taken),
      sum = kept.reduce((a, b) => a + b[1], 0) || 1
    kept.forEach(([b, w], k) => {
      index.setComponent(i, taken + k, b)
      weight.setComponent(i, taken + k, (w / sum) * left)
    })
  }
  g.setAttribute('skinIndex', index)
  g.setAttribute('skinWeight', weight)
  // Cut the mouth open along the lips and draw both edges straight.
  const all = g.index.array,
    kept = [],
    lipOf = (i) => 1.318 - 0.12 * abs(at.getX(i)),
    edge = new Map()
  for (let i = 0; i < all.length; i += 3) {
    const t = [all[i], all[i + 1], all[i + 2]],
      above = t.filter((v) => at.getY(v) >= lipOf(v)).length
    if (above > 0 && above < 3 && t.every((v) => at.getZ(v) > 0.235 && abs(at.getX(v)) < 0.098 && abs(at.getY(v) - lipOf(v)) < 0.04)) t.forEach((v) => edge.set(v, at.getY(v) >= lipOf(v) ? 0.0025 : -0.0025))
    else kept.push(...t)
  }
  edge.forEach((d, v) => at.setY(v, lipOf(v) + d))
  g.setIndex(kept)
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
  const n = 30,
    g = new T.BufferGeometry(),
    at = new Float32Array(n * 6),
    fade = new Float32Array(n * 2),
    edge = new Float32Array(n * 2),
    idx = []
  for (let i = 0; i < n; i++) {
    fade[i * 2] = fade[i * 2 + 1] = 1 - i / (n - 1)
    edge[i * 2 + 1] = 1
    if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1)
  }
  g.setAttribute('position', new T.BufferAttribute(at, 3))
  g.setAttribute('fade', new T.BufferAttribute(fade, 1))
  g.setAttribute('edge', new T.BufferAttribute(edge, 1))
  g.setIndex(idx)
  const m = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms: { force: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      vertexShader: 'attribute float fade,edge;varying float f,e;void main(){f=fade;e=edge;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader: `varying float f,e;uniform float force;void main(){
        // A thin bright rim, silk behind it, gold where it dies.
        float rim=smoothstep(.8,.97,e)*smoothstep(1.,.985,e),silk=e*e*(.65+.35*sin(e*46.+f*3.));
        gl_FragColor=vec4(mix(vec3(1.,.42,.1),vec3(1.15,1.1,.95),f*f)*f*f*force*(silk*.42+rim*1.1),1.);}`,
    }),
  )
  m.frustumCulled = false
  m.visible = false
  const points = [],
    mid = vec(),
    was = [vec(), vec()]
  return {
    mesh: m,
    update(inner, outer, force, centre) {
      m.visible = force > 0.01
      if (!m.visible) {
        points.length = 0
        return
      }
      // Four slices for each frame, swung around the chest: the arc stays round at any speed.
      const now = [inner, outer]
      for (let h = points.length ? 1 : 4; h <= 4; h++) {
        const slice = []
        now.forEach((v, k) => {
          const far = mix(was[k].distanceTo(centre), v.distanceTo(centre), h / 4)
          if (h === 4) mid.copy(v)
          else mid.lerpVectors(was[k], v, h / 4).sub(centre).setLength(far).add(centre)
          slice.push(mid.x, mid.y, mid.z)
        })
        points.unshift(slice)
      }
      was[0].copy(inner)
      was[1].copy(outer)
      while (points.length > n) points.pop()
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
  const bones = bonesOf(gray ? 'brume' : 'fox')
  const rig = skeleton([...bones, ...features], pivot),
    B = rig.by
  const fur = pelt(gray ? 'brume' : 'fox', { layers: 12, fine: 118 })
  animateFace(fur.geometry, bones.length)
  const wet = (color, gloss) => clothe(new T.MeshLambertMaterial({ color }), { key: 'wet' + gloss, clean: true, gloss, sharp: 30 })
  const ball = new T.SphereGeometry(1, 16, 12),
    tongue = new T.Mesh(ball, wet(0xd9626c, 0.7)),
    palate = new T.Mesh(ball, wet(0x4a1018, 0.3)),
    floorOfMouth = new T.Mesh(ball, palate.material),
    fangs = new T.Mesh(teeth(), wet(0xf4ecda, 0.8))
  tongue.scale.set(0.03, 0.011, 0.082)
  palate.scale.set(0.066, 0.05, 0.105)
  palate.position.set(0, 0.085, 0.235)
  floorOfMouth.scale.set(0.052, 0.024, 0.125)
  floorOfMouth.position.set(0, -0.035, 0.115)
  B.head.add(palate, fangs)
  B.jaw.add(floorOfMouth)
  B.jaw.add(tongue)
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
    px: 0,
    pz: 0,
  }))
  const S = { stride: 0, run: 0, turn: 0, air: 0, glide: 0, swim: 0, ride: 0, held: 0, aboard: 0, last: 0, hurt: 0, hp: 100, look: 0, nod: 0, slope: 0, sink: 0, flop: 0, guard: 0, sit: 0, sleep: 0, pant: 0, still: 0, wait: 5, side: 1, brake: 0, pace: 0, cut: 9, hit: 0, flip: 0, wet: 0, ex: 0, ey: 0, dart: 0, dx: 0, dy: 0, wide: 1, fade: 0, from: 0 }
  // Weight: these values arrive late, pass their goal and settle.
  const squash = new Spring(230, 15),
    push2 = new Spring(120, 13),
    bank2 = new Spring(110, 12),
    flinch = new Spring(150, 11),
    shift = new Spring(26, 8),
    ears = feet.map((f) => new Chain([f.ear], vec(f.s * 0.1, 0.34, -0.035), { stiff: 420, damp: 13, loose: 1 }))
  const actor = new Actor(),
    calm = ['scan', 'scratch', 'stretch', 'needle', 'sniff']
  let posed = false,
    wasUp = false,
    spin = 0,
    lastMove = ''
  const place = vec(),
    pole = vec(),
    q = new T.Quaternion(),
    q2 = new T.Quaternion(),
    inner = vec(),
    outer = vec(),
    push = vec(),
    free = vec(),
    e = new T.Euler()
  const turnBone = (bone, x, y, z) => bone.quaternion.setFromEuler(e.set(x, y, z))
  const hand = vec(),
    blade = vec(),
    needleRest = vec(0.03, 0.1, 1).normalize()
  // Nothing hangs through the ground, even when the fox sits on a slope.
  tail.low = (i, p) => floor(p.x, p.z) + root.userData.high + [0.1, 0.13, 0.17, 0.17, 0.13, 0.06][i]
  root.userData.high = 0
  root.userData.fur = fur
  root.userData.setDetail = (layers) => {
    fur.geometry.instanceCount = layers
    fur.uniforms.layers.value = layers
  }
  root.userData.head = B.head
  root.userData.play = (name) => {
    S.still = 0
    S.wait = 7
    actor.play(name)
  }
  root.userData.acting = () => actor.name
  // Moments worth a sound or a puff of dust: 'skid', 'shake', 'yawn', 'flip'.
  const cue = (name) => root.userData.onCue?.(name)
  root.userData.animate = (p, clock, held, dt, aboard = false, paddling = false, gaze = null) => {
    const soft = (rate) => 1 - exp(-rate * dt),
      k = soft(13),
      slow = soft(6),
      ground = root.position.y
    const speed = Number.isFinite(p.speed) ? p.speed : 0
    const flying = p.y > 0.04 && !p.ride,
      down = p.down > 0 || !p.hp
    S.stride += ((aboard || p.swim || p.ride ? 0 : clamp(speed / 3.6, 0, 1)) - S.stride) * k
    S.run += (sat((speed - 4) / 5.5) * S.stride - S.run) * k
    S.glide += ((p.glide ? 1 : 0) - S.glide) * k
    S.swim += ((p.swim ? 1 : 0) - S.swim) * slow
    S.ride += ((p.ride ? 1 : 0) - S.ride) * k
    S.held += ((held ? 1 : 0) - S.held) * k
    S.aboard += ((aboard ? 1 : 0) - S.aboard) * k
    S.flop = clamp(S.flop + (down ? dt / 0.62 : -dt / 0.8), 0, 1)
    S.air += ((flying ? 1 : 0) - S.air) * soft(22)
    if (p.hp < S.hp - 0.5) {
      S.hurt = 1
      flinch.v -= 9
      actor.stop()
    }
    S.hp = p.hp
    S.hurt = max(0, S.hurt - dt * 2.2)
    const acc = dt > 0 ? (speed - S.last) / dt : 0
    S.last = speed
    const accel = push2.to(clamp(acc / 45, -1, 1), dt)
    // A stop out of a sprint: heels in, body back, then a small step to settle.
    S.pace = max(S.pace - dt * 14, speed)
    if (S.pace > 6.6 && speed < 2.2 && !flying && !p.ride && !p.swim && !p.dash && p.hit <= 0) {
      if (S.brake < 0.1) cue('skid')
      S.brake = 1
      S.pace = 0
    }
    S.brake = speed > 3 || flying ? max(0, S.brake - dt * 9) : max(0, S.brake - dt * 2.5)
    const brake = ease(sat(S.brake * 1.5)) * sat((1.02 - S.brake) * 14)
    if (wasUp && !flying) {
      squash.v += 2.2 + min(6, abs(S.vy || 0) * 0.42)
      S.flip = 0
    }
    if (!wasUp && flying && p.vy > 1) {
      squash.v = -3.6
      // With the grasshopper springs, the high jump turns into a somersault.
      if (p.vy > 8.4 && p.vy < 12 && !p.glide) {
        S.flip = 0.001
        cue('flip')
      }
    }
    S.vy = p.vy
    wasUp = flying
    if (p.ride && S.rode === false) squash.v += 5
    S.rode = !!p.ride
    const press = clamp(squash.to(0, dt), -0.3, 0.6)
    if (S.flip) S.flip = p.glide ? 0 : min(1, S.flip + dt / 0.62)
    // Heading
    const offset = atan2(sin(p.angle - root.rotation.y), cos(p.angle - root.rotation.y))
    if (dt === 0 || !posed) root.rotation.y = p.angle
    else root.rotation.y += offset * soft(p.ride ? 9 : 15)
    const rate = dt > 0 ? clamp((offset * soft(15)) / dt / 9, -1, 1) : 0
    S.turn += (rate - S.turn) * k
    posed = true
    const t = clock + (gray ? 1.7 : 0),
      yaw = root.rotation.y,
      sy = sin(yaw),
      cy = cos(yaw)
    const idle = (1 - S.stride) * (1 - S.air) * (1 - S.swim) * (1 - S.ride) * (1 - S.aboard) * (1 - S.held) * (1 - S.flop)
    // Phase of the gait. One turn covers a stride, so a planted paw stays on its spot.
    if (idle > 0.8 && abs(offset) > 0.25) spin += dt * 9
    const phase = p.steps + spin
    const cycle = TAU / (3.9 - (p.hustle || 0)),
      duty = mix(0.56, 0.3, S.run),
      span = cycle * duty * S.stride

    /* ---- what the fox does with its free time ---- */
    const busy = !!gaze?.foe || p.hit > 0 || p.dash > 0.3 || p.reach > 0 || held
    const loose = idle > 0.85 && speed < 0.3 && !busy && !down
    S.guard += ((gaze?.foe && !held && !p.swim && !p.ride && !aboard && !down ? 1 : 0) - S.guard) * soft(7)
    S.still = loose && !actor.name ? S.still + dt : loose ? S.still : 0
    if (p.swim) S.wet = 1
    else if (S.wet && idle > 0.7 && loose) {
      S.wet = 0
      actor.play('shake')
      cue('shake')
    } else S.wet = max(0, S.wet - dt * 0.12)
    if (loose && !actor.name && S.sit < 0.1 && S.still > S.wait && S.still < 11) {
      const night = air[7] > 0.5
      const list = (night ? ['warm', 'warm', ...calm] : calm).filter((v) => v !== lastMove && (v !== 'needle' || !gray))
      lastMove = list[Math.floor(Math.random() * list.length)]
      actor.play(lastMove)
      if (lastMove === 'stretch') cue('yawn')
      S.wait = S.still + 3.5 + Math.random() * 3
    }
    if (!loose) S.wait = 4 + Math.random() * 2
    const A = actor.update(dt, down || flying || p.swim || p.ride || aboard ? 0 : busy ? 0.05 : 1 - sat((speed - 0.3) / 1.2))
    // Long rests: first seated, later asleep.
    S.sit += ((S.still > 13 ? 1 : 0) - S.sit) * soft(S.still > 13 ? 2.6 : 9)
    S.sleep += ((S.still > 24 ? 1 : 0) - S.sleep) * soft(S.still > 24 ? 0.8 : 7)
    const sit = ease(sat(S.sit)),
      nap = S.sleep
    S.pant = clamp(S.pant + (S.run > 0.6 ? dt * 0.14 : -dt * 0.17), 0, 1)
    const pant = S.pant * (1 - S.run * 0.6) * (1 - S.swim)
    // Weight goes from one leg to the other.
    const side = shift.to(sin(t * 0.33 + (gray ? 2 : 0)) > 0 ? 1 : -1, dt) * idle * (1 - sit) * (1 - S.guard) * (1 - A.w * 0.8)

    // Dodge and high jump: a real somersault around the belly.
    const roll = p.ride ? 0 : flying ? S.flip : clamp((0.85 - p.dash) / 0.4, 0, 1),
      rolling = !p.ride && (flying ? S.flip > 0 && S.flip < 1 : p.dash > 0.44 && roll < 1),
      tuck = rolling ? sin(PI * roll) ** 0.7 : 0
    const crouch = max(0, press) * (1 - S.swim)
    const work = sin((PI * (p.reach || 0)) / 0.46)
    // A cut lasts longer for the eye than for the rules: the arm finishes its curve.
    if (p.hit > S.hit + 0.02) {
      // A linked cut starts from the arm where the last one left it.
      S.from = S.cut < 2.1 ? S.fade : 0
      S.cut = 0
      actor.stop()
    } else S.cut += dt / 0.32
    S.hit = p.hit
    const cut = min(S.cut, 1),
      combo = p.combo || 0,
      cutting = S.cut < 2.1 && !p.ride && !held,
      fade = (S.fade = cutting ? min(1, S.from + S.cut * 9) * ease(sat((2.1 - S.cut) / 0.95)) : 0),
      strike = cutting ? sat((cut - 0.17) / 0.16) * sat((0.95 - cut) / 0.35) : 0,
      wound = cutting ? sat(cut / 0.12) * sat((0.34 - cut) / 0.14) : 0
    const C = cuts[combo],
      twist = fade > 0 ? curve(C, cut, 7) * fade : 0,
      bow = fade > 0 ? curve(C, cut, 8) * fade : 0,
      hop = combo === 2 && cutting ? sin(PI * sat(cut / 0.62)) * 0.3 * (1 - S.run) : 0
    if (combo === 2 && cut > 0.6 && S.slam !== S.cutId) squash.v += 3.4
    S.slam = combo === 2 && cut > 0.6 ? S.cutId : -1
    if (S.cut === 0) S.cutId = (S.cutId || 0) + 1

    /* ---- hips ---- */
    const bob = -abs(sin(phase)) * 0.045 * S.stride * (1 - S.run) + 0.062 * S.run * cos(phase * 2 + 0.6)
    const chestRate = mix(2.1, 1.2, nap) + pant * 7,
      breath = sin(S.lung = (S.lung || 0) + dt * chestRate),
      deep = mix(1, 1.8, nap) + pant * 1.1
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
    // Knees give way first, then the body rolls over.
    const kneel = ease(sat(S.flop / 0.5)),
      topple = ease(sat((S.flop - 0.35) / 0.65))
    const bounce = S.guard * (1 - fade) * (1 - S.stride)
    const hips = B.hips
    hips.position.copy(hips.userData.rest)
    hips.position.y +=
      bob +
      breath * 0.004 * deep * idle +
      S.sink -
      crouch * 0.42 -
      min(0, press) * 0.1 -
      work * 0.12 -
      tuck * (flying ? 0.05 : 0.2) -
      strike * 0.07 -
      wound * 0.03 +
      hop -
      0.03 * S.run -
      brake * 0.13 -
      kneel * 0.26 -
      topple * 0.16 -
      S.held * 0.05 -
      sit * 0.4 +
      bounce * (-0.085 + 0.018 * sin(t * 6.4)) -
      abs(side) * 0.012 +
      A.hy +
      A.up +
      (p.ride ? 0 : p.y)
    hips.position.x += sin(phase) * 0.024 * S.stride + 0.05 * side + bounce * 0.02 * sin(t * 3.2) + A.hx
    hips.position.z += strike * [0.12, 0.1, 0.2][combo] - wound * 0.07 - S.held * 0.06 - brake * 0.17 - sit * 0.1 + bounce * 0.015 * sin(t * 3.2 + 1) + A.hz + flinch.to(0, dt) * 0.16
    // Swimming brings the back up to the surface.
    hips.position.y += S.swim * (-0.32 + 0.035 * sin(t * 2.6))
    const leanX = 0.1 * S.stride + 0.22 * S.run + accel * 0.26 * (1 - brake) - brake * 0.42 + S.held * -0.22 + S.slope * 0.22 * S.stride + S.glide * 0.42 + S.swim * 1.22 + S.air * (1 - S.glide) * clamp(p.vy * -0.022 + 0.1, -0.12, 0.35) + S.ride * 0.18 + clamp(flinch.x, -0.6, 0.3) * 0.7 + bounce * 0.16 - sit * 0.12
    const bank = bank2.to(-S.turn, dt) * (0.18 + 0.26 * S.run) * (S.stride + S.glide)
    turnBone(hips, leanX * 0.55 + crouch * 0.3 + work * 0.2 + A.hp + bow * 0.25 + kneel * 0.25 * (1 - topple), sin(phase) * -0.15 * S.stride + twist * 0.22 + bounce * 0.28 + A.ht, bank * 0.6 + cos(phase) * 0.05 * S.stride + 0.075 * side + A.hr)
    if (rolling) {
      // Turn the whole body about its middle, not about the feet.
      const a = TAU * ease(roll)
      hips.quaternion.premultiply(q.setFromAxisAngle(X, a))
      hips.position.y += 0.02 + 0.12 * sin(PI * roll)
    }
    if (topple > 0.001) hips.quaternion.multiply(q.setFromAxisAngle(Z, 1.45 * topple * (gray ? -1 : 1)))
    turnBone(B.spine, leanX * 0.3 + tuck * 0.75 + crouch * 0.5 + work * 0.24 + breath * 0.012 * deep * idle + A.sp * 0.5 + bow * 0.35 + sit * 0.16 + nap * 0.22 + kneel * 0.3, sin(phase) * 0.1 * S.stride + twist * 0.38 - bounce * 0.12 + A.st * 0.45, bank * 0.25 - cos(phase) * 0.035 * S.stride - 0.07 * side + A.sr * 0.5)
    turnBone(B.chest, leanX * 0.12 + tuck * 0.7 + breath * 0.022 * deep * idle + A.sp * 0.5 + bow * 0.4 + nap * 0.2 + kneel * 0.2, sin(phase) * 0.19 * S.stride * (1 - fade) + twist * 0.5 - bounce * 0.1 + A.st * 0.55, bank * 0.15 - cos(phase) * 0.035 * S.stride - 0.045 * side + A.sr * 0.5)
    // The belly gives and stretches, and keeps its volume.
    const tall = 1 - clamp(press, -0.22, 0.5) * 0.34 + (flying && p.vy > 0 ? 0.035 : 0),
      thick = 1 / Math.sqrt(tall),
      lungs = 1 + breath * 0.012 * deep
    B.spine.scale.set(thick, tall, thick * lungs)
    B.neck.scale.set(1 / thick, 1 / tall, 1 / (thick * lungs))

    /* ---- head: stays level, leads the turn, looks at what matters ---- */
    let look = 0,
      nod = 0
    if (gaze) {
      const dx = gaze.x - root.position.x,
        dz = gaze.z - root.position.z,
        a = atan2(sin(atan2(dx, dz) - yaw), cos(atan2(dx, dz) - yaw))
      if (abs(a) < 1.9) {
        look = clamp(a, -1.15, 1.15)
        nod = clamp(((gaze.y ?? ground) - ground) * -0.12, -0.3, 0.2)
      }
    } else if (idle > 0.6) {
      look = 0.5 * sin(t * 0.43) * Math.sign(sin(t * 0.19 + 1)) * sat(sin(t * 0.31) * 3)
      nod = 0.07 * sin(t * 0.57 + 2)
    }
    const still = (1 - S.run * 0.7) * (1 - A.w) * (1 - nap)
    // Eyes jump first, the head follows.
    S.dart -= dt
    if (S.dart < 0) {
      S.dart = 0.5 + Math.random() * 2.2
      const wander = gaze ? 0.05 : 0.24
      S.dx = (Math.random() - 0.5) * 2 * wander
      S.dy = (Math.random() - 0.5) * wander
    }
    const before = look * still - S.look
    S.ex += (clamp(before * 0.8 + S.dx + A.nt * 0.3, -0.42, 0.42) - S.ex) * soft(26)
    S.ey += (clamp(S.dy + nod * 0.4, -0.2, 0.2) - S.ey) * soft(26)
    S.look += before * soft(4.6)
    S.nod += (nod * still - S.nod) * soft(5)
    const up = -(leanX * 0.97) - crouch * 0.75 - work * 0.25 - bow * 0.85 - sit * 0.02 - kneel * 0.4 * (1 - topple),
      face = -twist * 0.92
    turnBone(B.neck, up * 0.4 + tuck * 0.5 + A.np * 0.42 + nap * 0.3 - pant * 0.05, S.turn * 0.26 + S.look * 0.35 + face * 0.5 + A.nt * 0.4 - bounce * 0.03, -bank * 0.4 - 0.02 * side + A.nr * 0.3)
    turnBone(
      B.head,
      up * 0.5 + tuck * 0.6 + S.nod + work * 0.35 + 0.035 * sin(phase * 2 - 0.5) * S.stride + 0.025 * sin(t * 1.3) * idle + A.np * 0.58 + nap * (0.38 + 0.03 * breath) - clamp(flinch.x, -0.5, 0.4) * 0.5 + pant * 0.05 * breath,
      S.turn * 0.32 + S.look * 0.65 - sin(phase) * 0.06 * S.stride + face * 0.45 + A.nt * 0.6,
      -bank * 0.45 + (0.05 * sin(t * 0.9) - S.look * 0.12) * idle + S.hurt * 0.22 + A.nr * 0.7 + nap * 0.2 - 0.05 * side,
    )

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
        pitch = 0.55 * S.stride * max(0, s - 0.62) * 2.6 - 0.24 * S.stride * max(0, 0.2 - s) * 5
      } else {
        const s = (u - duty) / (1 - duty)
        fz = mix(-span / 2, span / 2, ease(s))
        fy = sin(PI * s) ** 1.2 * (0.1 + 0.23 * S.run) * S.stride
        pitch = mix(1.15 + 0.55 * S.run, -0.3, ease(s)) * S.stride
      }
      const planted = u < duty && S.stride > 0.2 && !flying && !p.swim && !p.ride
      if (planted && !f.down) root.userData.onStep?.(i, root.position.x + f.s * 0.14 * cy + fz * sy, root.position.z - f.s * 0.14 * sy + fz * cy)
      f.down = planted
      let x = f.s * mix(0.135, 0.105, S.run),
        toe = f.s * 0.14 * (1 - S.stride)
      // Standing: the resting leg goes forward, a guard stands wide, a stop digs its heels in.
      const wantZ = idle * (1 - sit) * (-f.s * side * 0.055 + 0.015) + S.guard * (1 - S.stride) * -f.s * 0.17 + fade * (1 - S.stride) * (combo === 1 ? -f.s : f.s) * 0.13,
        wantX = f.s * (S.guard * (1 - S.stride) * 0.05 + fade * 0.03)
      const gone = Math.hypot(wantZ - f.pz, wantX - f.px)
      f.pz += (wantZ - f.pz) * soft(9)
      f.px += (wantX - f.px) * soft(9)
      fz += f.pz
      x += f.px
      fy += min(0.09, gone * 0.7) * (1 - S.stride)
      if (brake > 0) {
        fz = mix(fz, i ? 0.32 : 0.1, brake)
        fy = mix(fy, 0, brake)
        pitch = mix(pitch, i ? -0.5 : -0.25, brake)
      }
      if (A.toes > 0) {
        pitch += 0.62 * A.toes
        fy += 0.012 * A.toes
      }
      fy += A.up + hop * 0.9
      if (hop > 0.02) pitch = mix(pitch, 0.8, sat(hop * 5))
      if (sit > 0) {
        fz = mix(fz, 0.33 + 0.03 * f.s, sit)
        fy = mix(fy, 0.02, sit)
        pitch = mix(pitch, -0.75 + 0.06 * sin(t * 1.3 + i) * (1 - nap), sit)
        toe = mix(toe, f.s * 0.42, sit)
      }
      // Leave the ground: knees up first, then reach for the landing.
      const fallT = sat(-p.vy / 9)
      const az = f.s * 0.17 * (1 - fallT) + 0.05 + 0.03 * sin(t * 9 + i * PI) * fallT,
        ay = p.y + mix(0.27 + 0.09 * f.s, 0.0, fallT) + S.glide * (0.1 + 0.03 * sin(t * 2.3 + i * 1.4))
      fz = mix(fz, az - S.glide * (0.4 + 0.05 * sin(t * 1.9 + i * 1.7)) - S.glide * accel * 0.3, S.air)
      fy = mix(fy, ay, S.air)
      pitch = mix(pitch, mix(0.75, 0.15, fallT) + S.glide * 0.6, S.air)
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
      f.lift += ((flying || p.swim || p.ride || aboard ? 0 : clamp(floor(gx, gz) - ground, -0.4, 0.4)) - f.lift) * soft(28)
      const heel = sin(max(0, pitch)) * 0.07 + sin(max(0, -pitch)) * 0.05
      free.set(gx, root.position.y + fy + f.lift + f.rest.y + heel, gz)
      place.copy(free)
      const c = max(tuck, topple * 0.62)
      if (c > 0.01) {
        // Curl up with the body.
        place.set(x, -0.16, 0.24).applyMatrix4(hips.matrixWorld)
        place.lerp(free, 1 - sat(c * 1.6))
      }
      const wide = S.ride * 0.17
      if (wide) place.x += f.s * wide * cy, place.z -= f.s * wide * sy
      pole.set(f.s * (0.12 + S.ride * 0.6 + S.guard * 0.2 + sit * 0.35), 0.1 + sit * 1.2, 1).applyQuaternion(root.quaternion)
      if (S.swim > 0.4) pole.set(0, -1, 0.3).applyQuaternion(root.quaternion)
      if (tuck > 0.3) pole.set(0, 0.2, 1).applyQuaternion(hips.getWorldQuaternion(q2))
      reach(f.thigh, f.shin, f.foot, place, pole)
      // Keep the paw flat, then roll it over the toes.
      f.shin.getWorldQuaternion(q).invert()
      q2.setFromEuler(e.set(pitch + (planted ? -S.slope * 0.8 : 0), toe, 0)).premultiply(root.quaternion)
      if (tuck > 0.3 || topple > 0.5) f.foot.quaternion.slerp(q2.identity(), 0.5)
      else f.foot.quaternion.copy(q.multiply(q2))
    })

    /* ---- arms ---- */
    B.chest.updateWorldMatrix(true, false)
    B.neck.updateWorldMatrix(true, false)
    B.head.updateWorldMatrix(true, false)
    feet.forEach((f, i) => {
      const s = f.s,
        swing = sin(phase) * s,
        late = sin(phase - 0.55) * s
      const relaxed = 0.62
      let ux = -swing * (0.6 + 0.5 * S.run) * S.stride - 0.1 * S.run + 0.03 * sin(t * 1.4 + i) * idle,
        uz = s * (relaxed - 0.3 * S.stride + 0.03 * sin(t * 2.1) * idle + pant * 0.03 * breath),
        fx = -(0.35 + (0.75 + 0.55 * S.run) * S.stride + 0.32 * late * S.stride)
      if (s > 0) ux += 0.3 * S.run
      // The arms float up when the body falls, and open wide in a stop.
      ux = mix(ux, -0.5 + clamp(p.vy * 0.05, -0.5, 0.5), S.air * (1 - S.glide))
      uz = mix(uz, -s * (0.35 + 0.45 * sat(-p.vy / 10)) + s * 0.1 * sin(t * 15 + i) * sat(-p.vy / 10), S.air * (1 - S.glide))
      ux = mix(ux, s > 0 ? 0.5 : -0.7, brake * 0.8)
      uz = mix(uz, s * -0.35, brake * 0.75)
      ux += -flinch.x * 0.5 + accel * 0.35 * (1 - S.run) * (1 - brake)
      turnBone(f.upper, ux - tuck * 1.1 + crouch * 0.4, 0, -uz - s * crouch * 0.5)
      turnBone(f.fore, fx - tuck * 1.2 - brake * 0.3, s * -0.3, 0)
      turnBone(f.hand, s < 0 ? 0.25 * late * S.stride - 0.2 * brake : 0, 0, 0)
      // Carry the needle low at rest and swept back at speed.
      if (s > 0) turnBone(f.hand, mix(0.72, 2.45, sat(S.stride * 0.5 + S.run)) - (ux + fx + leanX * 0.97), 0.25 * (1 - S.run) + 0.06 * sin(t * 1.1) * idle, 0)
      const grab = (x, y, z, w, px, py, pz, frame = root) => {
        if (w < 0.02) return
        q.copy(f.upper.quaternion)
        q2.copy(f.fore.quaternion)
        place.set(x, y, z)
        if (frame !== root) place.sub(frame.userData.bind)
        place.applyMatrix4(frame.matrixWorld)
        pole.set(px, py, pz).applyQuaternion(root.quaternion)
        reach(f.upper, f.fore, f.hand, place, pole)
        f.upper.quaternion.copy(q.slerp(f.upper.quaternion, w))
        f.fore.quaternion.copy(q2.slerp(f.fore.quaternion, w))
      }
      const point = (w) => {
        f.fore.updateWorldMatrix(true, false)
        f.fore.getWorldQuaternion(q)
        q2.setFromUnitVectors(needleRest, blade.normalize().applyQuaternion(root.quaternion).applyQuaternion(q.invert()))
        f.hand.quaternion.slerp(q2, w)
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
      if (sit > 0.02) {
        // Paws on the knees, needle across the lap.
        grab(s * 0.21, 0.88 - nap * 0.05, 0.34, sit, s, -0.8, 0, B.chest)
        if (s > 0) {
          blade.set(-0.8, 0.12, 0.45)
          point(sit)
        }
      }
      if (bounce > 0.02) {
        // On guard: point forward, free paw back for balance.
        const w = bounce * (1 - A.w)
        if (s > 0) {
          grab(0.3, 0.92 + 0.02 * sin(t * 6.4 - 0.6), 0.36, w, 1, -0.6, -0.2, B.chest)
          blade.set(-0.12, 0.34 + 0.05 * sin(t * 3.2), 1)
          point(w)
        } else grab(-0.44, 1.0 + 0.025 * sin(t * 6.4), -0.12, w, -1, -0.4, -0.6, B.chest)
      }
      if (work > 0.02 && !held) grab(s * 0.14, 0.42, 0.58, work * (i ? 0.75 : 1), s, 0.2, -0.3)
      const own = s > 0 ? A.wR : A.wL,
        at = s > 0 ? A.R : A.L
      if (own > 0.02) grab(at[0], at[1], at[2], own, s, -0.55, -0.35, A.onHead === (s > 0 ? 'R' : 'L') && at[1] > 1.2 ? B.head : B.chest)
      if (s > 0 && A.wB > 0.02) {
        blade.set(...A.B)
        point(A.wB)
      }
      if (fade > 0.01) {
        if (s > 0) {
          hand.set(curve(C, cut, 1), curve(C, cut, 2), curve(C, cut, 3))
          hand.z += hips.position.z - hips.userData.rest.z
          grab(hand.x, hand.y + (p.ride ? 0 : p.y) + hop * 0.8, hand.z, fade, 1, -0.4, -0.3)
          blade.set(curve(C, cut, 4), curve(C, cut, 5), curve(C, cut, 6))
          point(fade)
        } else if (combo === 2) grab(-0.05, 1.02 + 0.4 * (1 - sat(cut * 2)) + bow * -0.2, 0.42, fade * 0.9, -1, -0.4, 0, B.chest)
        else grab(-0.46, 0.96, twist > 0 ? -0.2 : 0.12, fade * 0.85, -1, -0.3, -0.5, B.chest)
      }
    })

    /* ---- springs ---- */
    const wag = idle * (0.3 * sin(t * 2.2) * (0.4 + 0.6 * sat(sin(t * 0.37) * 2))) * (1 - nap) * (1 - S.guard * 0.7) + 0.5 * A.wag * sin(t * 13)
    tailBones.forEach((b, i) => {
      const curl = [0.12, 0.06, -0.02, -0.06, -0.1, -0.1][i]
      turnBone(
        b,
        curl * idle + S.run * [0.5, 0.05, -0.12, -0.24, -0.26, -0.2][i] - S.swim * 0.18 + tuck * 0.35 - S.air * 0.1 + 0.05 * sin(phase * 2 - i * 0.7) * S.stride + leanX * (i ? 0 : -0.5) + A.tail * [0.6, 0.5, 0.35, 0.2, 0.1, 0][i] + brake * [0.7, 0.3, 0.1, 0, 0, 0][i] + S.guard * (1 - S.stride) * [0.35, 0.15, 0, -0.05, -0.1, -0.1][i] + sit * [0.12, -0.05, -0.3, -0.42, -0.45, -0.35][i] - S.hurt * 0.15,
        wag * (0.5 + i * 0.16) - S.turn * 0.18 + sin(phase - i * 0.6) * 0.12 * S.stride - side * 0.07 + sit * [0.3, 0.45, 0.45, 0.4, 0.35, 0.3][i] - twist * 0.16 + S.guard * 0.05 * sin(t * 3.2 - i * 0.7),
        0,
      )
    })
    const wind = air[34] * 2.2
    push.set(air[32] * wind, 0, air[33] * wind)
    tail.update(dt, push)
    turnBone(B.cape0, -leanX * 0.35 + 0.12 * S.stride + 0.35 * S.run + S.glide * 0.6 - A.sp * 0.3, 0, 0)
    turnBone(B.cape1, 0.1 * S.stride + 0.25 * S.run, 0, 0)
    turnBone(B.cape2, 0.05 + 0.2 * S.run, 0, 0)
    push.multiplyScalar(2.4)
    cape.update(dt, push)
    feet.forEach((f, i) => {
      const flick = max(0, sin(t * 0.9 + f.s * 2.1)) ** 60,
        listen = gaze?.foe ? 0.22 : 0
      turnBone(
        f.ear,
        -0.5 * S.run - 0.12 * S.stride - 0.3 * S.air * sat(p.vy / 6) + 0.25 * S.air * sat(-p.vy / 6) - S.hurt * 0.7 - tuck * 0.5 - S.flop * 0.4 + 0.06 * sin(phase * 2) * S.stride + A.ears * 0.7 + listen * (1 - fade) - fade * 0.4 - nap * 0.35 - brake * 0.3,
        f.s * (0.25 * flick - 0.1 * S.look * f.s - A.ears * 0.25 - listen * 0.4),
        -f.s * (0.14 * S.run + 0.22 * flick + S.hurt * 0.45 + S.flop * 0.3 + 0.02 * sin(t * 1.7) - A.ears * 0.22 + fade * 0.25 + nap * 0.35),
      )
      ears[i].update(dt)
    })

    /* ---- face ---- */
    // Blinks come in ones and twos.
    const beat = (t * 0.31) % 1,
      wink = max(exp(-((beat - 0.5) ** 2) * 9000), exp(-((beat - 0.545) ** 2) * 9000) * (Math.floor(t * 0.31) % 3 === 0 ? 1 : 0))
    const ouch = sat(S.hurt * 1.4),
      angry = max(S.guard * 0.75, fade)
    const shut = sat(max(wink, topple, ouch * 0.85, nap, sit * 0.35, S.run * 0.12, A.lid, tuck * 0.5) + 0.06 * idle + brake * 0.1),
      squint = sat(max(A.squint, angry * 0.5, ouch * 0.7, A.smile * 0.45, sit * 0.35, pant * 0.2) + 0.08),
      open = sat(max(A.jaw, strike * 0.75, ouch * 0.7, pant * (0.32 + 0.16 * breath), brake * 0.35, topple * 0.2, S.glide * 0.22, tuck * 0.2, nap * 0.06)),
      brow = clamp(A.brow + S.glide * 0.5 - angry * 1.1 - S.run * 0.25 + ouch * 0.4 + brake * 0.8 + (flying && p.vy < -5 ? 0.8 : 0) + 0.12 * sin(t * 0.7) * idle, -1, 1),
      smile = sat(max(A.smile, S.glide * 0.9, S.ride * 0.55, pant * 0.5, sit * 0.5) + 0.18 * idle * (1 - angry))
    S.wide += ((angry > 0.4 ? 0.8 : A.brow > 0.7 || S.glide > 0.5 ? 1.22 : 1.06) - S.wide) * slow
    turnBone(B.jaw, open * 0.55, 0, 0)
    tongue.visible = fangs.visible = open > 0.1
    tongue.rotation.x = -0.1 - open * 0.16 + pant * 0.14 * breath
    tongue.position.set(0, -0.012, 0.15 + pant * 0.04)
    for (const [i, b] of [B.browL, B.browR].entries()) {
      const s = i ? 1 : -1
      b.position.copy(b.userData.rest)
      b.position.y += brow * 0.022 - ouch * 0.012
      b.rotation.z = s * (brow < 0 ? -brow * -0.34 : brow * -0.2)
    }
    for (const [i, b] of [B.lipL, B.lipR].entries()) {
      const s = i ? 1 : -1
      b.position.copy(b.userData.rest)
      b.position.y += smile * 0.02 - ouch * 0.012
      b.position.x += s * (smile * 0.013 + strike * 0.008)
      b.position.z -= smile * 0.012
    }
    for (const v of eyes) {
      const s = v.userData.side
      v.userData.lid.rotation.x = mix(-0.66, 0.62, shut)
      v.userData.lid.rotation.z = s * (-0.12 - max(0, brow) * 0.14 + max(0, -brow) * 0.42)
      // Shut eyes lie flatter in the fur.
      v.scale.z = 1 - 0.2 * shut
      v.userData.low.rotation.x = mix(0.78, 0.12, squint * (1 - shut * 0.6))
      v.userData.ball.rotation.set(-S.ey * -1, clamp(S.ex - s * 0.02, -0.4, 0.4), 0)
      v.userData.pupil.value = S.wide
    }
    // The coat trails behind the movement.
    const flow = clamp(speed * 0.045, 0, 0.55)
    fur.uniforms.drag.value.set(-S.turn * 0.12, 0.05 * sin(t * 3) + clamp(-p.vy * 0.03, -0.2, 0.3) * S.air, -flow)
    root.updateMatrixWorld(true)
    if (cutting && cut < 1) {
      inner.set(0.03, 0.06, 0.32).applyMatrix4(B.handR.matrixWorld)
      outer.set(0.045, 0.13, 1.06).applyMatrix4(B.handR.matrixWorld)
      free.setFromMatrixPosition(B.chest.matrixWorld)
      arc.update(inner, outer, (combo === 2 ? 1.25 : 0.9) * sat((cut - 0.12) * 9) * sat((1 - cut) * 3), free)
    } else arc.update(inner, outer, 0)
  }
  root.userData.arc = arc.mesh
  return root
}
