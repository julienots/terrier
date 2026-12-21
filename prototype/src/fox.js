import * as T from 'three'
import { Model, TAU, attach, vec } from './models.js'
import { rng, clamp, floor } from './world.js'
import { outdoors } from './surfaces.js'

const { sin, cos, pow, sqrt, abs } = Math
const velvet = outdoors('fur')
const color = (value) => new T.Color(value)
function coated(model, group, ...at) {
  const mesh = attach(group, model.mesh(), ...at)
  mesh.material = velvet
  return mesh
}

// A ribbon of guard hair follows the surface normal at its root, then the
// natural direction of the coat. Batch the hairs with their underlying skin.
function tuft(m, p, n, dir, width, c) {
  const across = vec().crossVectors(n, dir)
  if (across.lengthSq() < 0.000001) across.set(1, 0, 0)
  across.setLength(width)
  const start = m.xyz.length / 3
  m.xyz.push(...p.clone().sub(across), ...p.clone().add(across), ...p.clone().add(dir))
  m.norm.push(...n, ...n, ...n)
  m.rgb.push(...c, ...c, ...c.clone().multiplyScalar(1.2))
  m.idx.push(start, start + 1, start + 2)
}
function section(m, rows, cols, surface) {
  for (let y = 0; y <= rows; y++)
    for (let x = 0; x <= cols; x++) {
      const [p, n, c] = surface(y / rows, (TAU * x) / cols)
      const k = m.xyz.length / 3
      m.xyz.push(...p)
      m.norm.push(...n)
      m.rgb.push(...c)
      if (x && y) m.idx.push(k - cols - 2, k - cols - 1, k, k - cols - 2, k, k - 1)
    }
}
function ear(side, coat, tip, r) {
  const ear = new Model()
  function skin(t, a) {
    const w = 0.207 * pow(1 - t, 0.66) * (0.91 + 0.43 * sin(t * Math.PI))
    const concave = Math.max(0, cos(a))
    const p = vec(
      sin(a) * w + side * (0.205 * t - 0.037 * sin(t * 4)),
      0.57 * t,
      cos(a) * w * 0.68 - 0.1 * t - 0.118 * concave ** 3 * sin(t * Math.PI),
    )
    const n = vec(sin(a), 0.21, cos(a)).normalize()
    const inside = cos(a) > 0.42 && t > 0.08 && t < 0.87
    const c = inside
      ? color(0x643333).lerp(color(0xf19a74), 0.3 + 0.68 * t)
      : color(t > 0.71 || cos(a) < -0.14 ? tip : coat)
    return [p, n, c]
  }
  section(ear, 18, 24, skin)
  for (let i = 0; i < 580; i++) {
    const t = r() * 0.96,
      a = TAU * r()
    const [p, n, c] = skin(t, a)
    const inner = cos(a) > 0.52
    const dir = vec(side * 0.35 + sin(a) * 0.37, 1, cos(a) * 0.29).multiplyScalar(0.016 + 0.047 * r())
    if (inner && t < 0.52) dir.set(-sin(a) * 0.068, 0.12 * r(), 0.05)
    tuft(
      ear,
      p,
      n,
      dir,
      0.004 + 0.005 * r(),
      inner && t < 0.52 ? color(0xf4d39c) : c.multiplyScalar(0.68 + r() * 0.9),
    )
  }
  return ear
}
function brush(coat, cream, r) {
  const tail = new Model()
  const curve = new T.CatmullRomCurve3([
    vec(0, 0, 0),
    vec(0.07, -0.044, -0.28),
    vec(0.27, 0.019, -0.62),
    vec(0.62, 0.27, -0.88),
    vec(0.81, 0.55, -0.92),
  ])
  function skin(t, a) {
    const d = curve.getTangent(t)
    const right = vec()
      .crossVectors(d, vec(0, 1, 0))
      .normalize()
    const up = vec().crossVectors(right, d)
    const n = right.multiplyScalar(cos(a)).addScaledVector(up, sin(a))
    const radius = 0.066 * (1 - t) + 0.233 * pow(sin(Math.PI * pow(t, 1.35)), 0.8)
    const p = curve.getPoint(t).addScaledVector(n, radius)
    const tip = t > 0.676 + 0.028 * cos(a * 7) + 0.018 * sin(a * 13)
    const c = color(tip ? cream : coat).multiplyScalar(0.66 + 0.26 * n.y + 0.13 * t)
    return [p, n, c, d]
  }
  section(tail, 38, 34, skin)
  for (let i = 0; i < 5100; i++) {
    const [p, n, c, d] = skin(0.025 + r() * 0.95, r() * TAU)
    d.addScaledVector(n, 0.22 + 0.38 * r()).multiplyScalar(0.037 + r() * 0.115)
    tuft(tail, p, n, d, 0.003 + r() * 0.01, c.multiplyScalar(0.66 + 0.7 * r()))
  }
  return tail
}
function muzzle(head, coat, cream, dark, r) {
  const orange = color(coat),
    ivory = color(cream)
  function face(t, a) {
    const y = 2 * t - 1,
      radius = sqrt(Math.max(0, 1 - y * y))
    const cheeks = Math.exp(-((y + 0.22) ** 2) * 14)
    const x = sin(a) * radius * (0.458 + 0.062 * cheeks)
    const z = cos(a) * radius * 0.407
    const norm = vec(sin(a) * radius, y, cos(a) * radius).normalize()
    const pt = vec(x, y * 0.43, z)
    const bib = clamp(
      10 * (-y - 0.64 + 0.53 * Math.abs(x) * 2 + Math.min(0, z * 0.8) + 0.065 * sin(a * 19)),
      0,
      1,
    )
    const c = orange
      .clone()
      .lerp(ivory, bib)
      .multiplyScalar(0.81 + 0.37 * y + 0.12 * cos(a) - 0.11 * Math.cos(4 * a) * Math.max(0, -cos(a)))
    return [pt, norm, c]
  }
  section(head, 36, 52, face)
  for (let i = 0; i < 5800; i++) {
    const [p, n, c] = face(r(), TAU * r())
    const cheek = abs(n.x) > 0.68 && abs(n.y + 0.24) < 0.34
    const d = vec(n.x * 0.85 + r() * 0.4 - 0.2, n.z > 0.32 ? n.y + 0.17 : -0.72 + r() * 0.36, -0.67)
    d.addScaledVector(n, 0.38)
      .normalize()
      .multiplyScalar((cheek ? 0.067 : 0.018) + r() * (cheek ? 0.07 : 0.038))
    tuft(head, p, n, d, 0.002 + r() * 0.007, c.multiplyScalar(0.59 + r() * 0.63))
  }
  head.ball(0, -0.116, 0.379, 0.21, 0.115, 0.187, cream, 0, 22)
  head.ball(0, -0.206, 0.42, 0.129, 0.054, 0.107, 0xffdbac, 0, 18)
  head.ball(0, -0.169, 0.485, 0.128, 0.021, 0.065, dark, 0, 16)
  for (const s of [-1, 1]) {
    head.ball(s * 0.096, -0.144, 0.447, 0.122, 0.083, 0.109, cream, s * 0.12, 18)
    head.ball(s * 0.208, 0.128, 0.351, 0.083, 0.021, 0.031, dark, -s * 0.25, 16)
    head.ball(s * 0.209, 0.158, 0.332, 0.05, 0.024, 0.021, cream, -s * 0.32, 12)
    for (let j = 0; j < 3; j++) {
      head.ball(
        s * (0.139 + 0.025 * j),
        -0.133 + 0.015 * (j % 2),
        0.521 - 0.02 * j,
        0.008,
        0.008,
        0.008,
        0x793f2b,
      )
      head.rod(
        [s * 0.162, -0.137 + 0.016 * j, 0.51],
        [s * (0.47 + 0.053 * j), -0.2 + j * 0.061, 0.48],
        0.0032,
        0.0007,
        0xf6d8b1,
        4,
      )
    }
  }
  head.ball(0, -0.063, 0.54, 0.092, 0.057, 0.062, 0x21161c, 0, 20)
  head.ball(0, -0.044, 0.59, 0.041, 0.013, 0.008, 0x866766, 0, 12)
}

export function fox(gray) {
  const root = new T.Group(),
    pivot = attach(root, new T.Group(), 0, 0.89, 0),
    body = attach(pivot, new T.Group()),
    head = attach(body, new T.Group(), 0, 1.407, 0.032)
  const coat = gray ? 0x96a8b6 : 0xdf581a,
    dark = gray ? 0x292739 : 0x40211c,
    cream = 0xffecd0
  const scarf = gray ? 0xffac2a : 0x1b8c83,
    trim = gray ? 0x9c5030 : 0x0b443d,
    leather = 0x713823
  const r = rng(gray ? 307 : 135)
  const face = new Model(),
    ears = [],
    eyes = [],
    legs = [],
    arms = []
  muzzle(face, coat, cream, dark, r)
  if (gray) {
    face.ball(0, 0.35, -0.056, 0.396, 0.193, 0.356, 0x7d4825, 0, 24)
    face.ring(0, 0.32, -0.045, 0.38, 0.037, 0xb67a42, 'y', 26)
    face.rod([0, 0.505, 0], [0.093, 0.627, 0], 0.053, 0.032, 0x563119)
  }
  coated(face, head)
  const iris = new Model()
  iris.ball(0, 0, 0, 0.098, 0.117, 0.053, 0x27131a, 0, 22)
  iris.ball(0, -0.014, 0.016, 0.083, 0.098, 0.05, gray ? 0x337984 : 0x994014, 0, 20)
  iris.ball(0, 0.004, 0.037, 0.067, 0.088, 0.04, 0x100b15, 0, 20)
  iris.ball(-0.028, 0.051, 0.07, 0.023, 0.024, 0.012, 0xffffff, 0, 14)
  iris.ball(0.029, -0.037, 0.074, 0.01, 0.009, 0.006, 0xfff2d5, 0, 10)
  const glass = iris.mesh()
  glass.material = new T.MeshPhongMaterial({ vertexColors: true, specular: 0x78605b, shininess: 54 })
  for (const s of [-1, 1]) {
    const earMesh = coated(ear(s, coat, dark, r), head, s * 0.265, 0.247, -0.055)
    ears.push(earMesh)
    const eye = attach(head, glass.clone(), s * 0.211, 0.008, 0.352)
    eye.rotation.y = s * 0.37
    eyes.push(eye)
  }
  const b = new Model()
  b.ball(0, 0.75, 0, 0.303, 0.4, 0.257, coat, 0, 20)
  b.ball(0, 0.77, 0.13, 0.238, 0.357, 0.182, cream, 0, 22)
  b.post(0, 0.49, 0, 0.341, 0.269, 0.36, trim, 22)
  for (let i = 0; i < 3; i++)
    b.ball(
      0,
      0.979 + 0.052 * i,
      0,
      0.383 - 0.011 * i,
      0.088,
      0.33,
      i === 1 ? trim : scarf,
      (i - 1) * 0.142,
      24,
    )
  b.ball(-0.278, 0.972, -0.197, 0.132, 0.122, 0.147, scarf, 0, 16)
  for (const s of [-1, 1]) {
    b.rod([s * 0.155, 0.961, -0.229], [s * 0.162, 0.597, -0.223], 0.041, 0.039, leather)
    b.rod([s * 0.254, 0.965, 0.158], [s * 0.215, 0.513, 0.211], 0.037, 0.03, leather)
  }
  b.post(0, 0.53, 0, 0.342, 0.342, 0.091, leather, 28)
  b.box(0, 0.582, 0.349, 0.116, 0.087, 0.033, 0xeeb15a)
  b.box(0, 0.582, 0.37, 0.065, 0.044, 0.008, 0x673923)
  // Rounded leather pouch, contrasting stitches, brass clasp and tiny bedroll.
  b.ball(0.031, 0.731, -0.261, 0.295, 0.212, 0.149, 0x522416, 0, 22)
  b.ball(0.031, 0.803, -0.301, 0.287, 0.149, 0.124, 0x964c28, 0, 24)
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.038
    b.ball(0.03 + x, 0.691 + x * x * 1.04, -0.392 + 0.74 * x * x, 0.009, 0.009, 0.009, 0xecac65)
  }
  b.rod([-0.216, 0.924, -0.303], [0.303, 0.924, -0.303], 0.071, 0.071, 0xa78750, 16)
  for (const x of [-0.131, 0.204]) b.ring(x, 0.924, -0.303, 0.072, 0.016, leather, 'x')
  b.box(0.03, 0.744, -0.416, 0.063, 0.17, 0.029, leather)
  b.ball(0.03, 0.711, -0.445, 0.029, 0.03, 0.019, 0xfcca65)
  coated(b, body)
  const ribbons = []
  for (let i = 0; i < 2; i++) {
    const flap = new Model()
    const end = [-0.16, -0.25 - i * 0.13, -0.14 - i * 0.092]
    flap.rod([0, 0, 0], end, 0.074, 0.048, i ? scarf : trim, 9)
    flap.rod(end, [end[0], end[1] - 0.042, end[2] - 0.019], 0.048, 0.038, 0xffc971)
    ribbons.push(coated(flap, body, -0.273, 0.961, -0.238))
  }
  const tail = coated(brush(coat, cream, r), body, 0, 0.441, -0.19)
  for (const s of [-1, 1]) {
    const thigh = new Model(),
      boot = new Model(),
      arm = new Model()
    thigh.ball(0, -0.103, 0, 0.124, 0.184, 0.128, coat, s * 0.11, 16)
    thigh.ball(0, -0.221, 0.015, 0.105, 0.105, 0.118, dark, 0, 14)
    boot.post(0, -0.181, 0, 0.093, 0.105, 0.205, dark, 14)
    boot.ball(0, -0.213, 0.055, 0.12, 0.102, 0.179, 0x47231c, 0, 18)
    boot.ball(0, -0.275, 0.062, 0.127, 0.046, 0.183, 0x22161a, 0, 16)
    boot.ring(0, -0.089, 0, 0.106, 0.019, 0xba7b42, 'y')
    const hip = coated(thigh, body, 0.147 * s, 0.535, 0)
    legs.push({ hip, ankle: coated(boot, hip, 0, -0.214, 0) })
    arm.ball(0, -0.156, 0, 0.105, 0.195, 0.122, coat, s * 0.194, 16)
    arm.ball(s * 0.045, -0.328, 0.034, 0.099, 0.156, 0.096, dark, 0, 16)
    arm.ring(s * 0.042, -0.277, 0, 0.109, 0.022, leather, 'y')
    if (s === 1) {
      arm.rod([0.04, -0.39, -0.134], [0.04, -0.305, 0.705], 0.031, 0.003, 0xe3e0c8, 12)
      arm.rod([0.04, -0.368, 0.118], [0.04, -0.361, 0.161], 0.091, 0.089, 0xb77128, 12)
      arm.ring(0.04, -0.38, -0.146, 0.05, 0.019, 0xd99043)
    }
    arms.push(coated(arm, body, 0.334 * s, 0.94, 0))
  }
  let stride = 0,
    turn = 0,
    landing = 0,
    wasAirborne = false
  root.userData.animate = (p, clock, held, dt, aboard = false, paddling = false) => {
    const k = 1 - Math.exp(-14 * dt)
    stride += ((aboard ? 0 : clamp(p.speed / 4, 0, 1)) - stride) * k
    const offset = Math.atan2(sin(p.angle - root.rotation.y), cos(p.angle - root.rotation.y))
    if (dt === 0 || !root.userData.posed) root.rotation.y = p.angle
    else root.rotation.y += offset * (1 - Math.exp(-19 * dt))
    root.userData.posed = true
    turn += (clamp(offset, -1, 1) - turn) * k
    const t = clock + (gray ? 1.7 : 0),
      phase = p.steps
    const walk = stride * sin(phase),
      air = p.y > 0.04
    const effort = p.hit > 0 ? sin(p.hit * 9.8) : 0
    const run = p.hustle * stride
    const grasp = sin((Math.PI * p.reach) / 0.46)
    const paddle = paddling ? sin(clock * 7) : 0
    if (wasAirborne && !air) landing = 1
    wasAirborne = air
    const crouch = sin(Math.PI * landing)
    landing = Math.max(0, landing - dt * 4.5)
    // Spin around the fox's centre of mass while the feet tuck in.
    const roll = air ? 0 : clamp((0.85 - p.dash) / 0.37, 0, 1)
    const tuck = sin(Math.PI * roll)
    pivot.rotation.x = roll === 1 ? 0 : TAU * roll * roll * (3 - 2 * roll)
    pivot.position.y = 0.89 + p.y + tuck * 0.23
    body.position.y =
      -0.89 +
      (air
        ? 0
        : 0.012 +
          0.009 * sin(t * 3) -
          0.055 * abs(walk) +
          run * 0.047 * cos(phase * 2) -
          0.092 * crouch -
          0.058 * grasp)
    body.rotation.x = held
      ? 0.23
      : p.glide
        ? 0.21
        : 0.11 * stride + run * 0.13 + 0.31 * grasp + 0.16 * crouch + 0.13 * paddle + 0.35 * tuck
    body.rotation.y = effort * -0.68 + walk * (0.064 + run * 0.076) + 0.23 * paddle
    body.rotation.z = -turn * 0.15 + walk * 0.04 + grasp * 0.091
    head.rotation.y = 0.18 * sin(t * 1.4) * (1 - stride) + turn * 0.48
    head.rotation.z = -body.rotation.z * 0.67 + 0.036 * sin(t * 1.22)
    head.rotation.x = -body.rotation.x * 0.66 + 0.033 * sin(t * 2.7) - 0.033 + 0.48 * grasp + 0.62 * tuck
    tail.rotation.y = -0.14 + 0.26 * sin(t * 2.09) + walk * 0.19 - turn * 0.64
    tail.rotation.x = 0.085 * cos(t * 2.75) - 0.23 * stride + 0.167 + 0.13 * walk - 0.54 * tuck
    tail.rotation.z = 0.115 * sin(t * 3)
    const blink = 1 - 0.96 * Math.pow(Math.max(0, cos(t * 1.66)), 220)
    for (const [i, s] of [-1, 1].entries()) {
      eyes[i].scale.y = blink
      ears[i].rotation.z = -s * (0.036 + 0.22 * stride + 0.21 * Math.max(0, cos(t * 2.5 + i)) ** 64)
      ears[i].rotation.x = -0.051 + walk * 0.09 - 0.48 * stride - 0.35 * run - 0.83 * tuck
      ribbons[i].rotation.x = 0.255 * sin(t * 4 + i) + 0.52 * stride + (run + Number(p.glide)) * 0.43
      ribbons[i].rotation.y = turn * 0.72 + 0.28 * sin(t * 7 + i) * stride
      const lift =
        air || aboard
          ? 0
          : clamp(
              floor(p.x + 0.147 * s * cos(root.rotation.y), p.z - 0.147 * s * sin(root.rotation.y)) -
                floor(p.x, p.z),
              -0.08,
              0.08,
            )
      const knee = air
        ? 0.63
        : Math.max(0, cos(phase) * s) * stride * (0.86 + 0.26 * run) +
          0.88 * crouch +
          0.67 * grasp +
          tuck * 1.35
      legs[i].hip.position.y = 0.535 + lift
      legs[i].hip.rotation.x = air
        ? 0.27 + s * 0.35
        : walk * s * (0.79 + 0.23 * run) - knee * 0.51 - 0.94 * tuck - body.rotation.x
      legs[i].ankle.rotation.x = knee
      arms[i].rotation.z = p.glide ? s * 3.03 : s * (0.083 + (air ? 0.93 : 0) + (aboard ? 0.31 : 0))
      arms[i].rotation.x = p.glide
        ? 0
        : held
          ? -1.28
          : aboard
            ? -0.82 + paddle * 0.59
            : -walk * s * (0.72 + 0.32 * run) - (i ? effort * 1.61 : grasp * 1.34) - tuck * 1.69
    }
  }
  return root
}
