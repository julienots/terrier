import { pond } from './pond.js'
import { daisy, mushroom, underbrush } from './botany.js'
import { finish, outdoors, common } from './surfaces.js'
import * as T from 'three'
import { Model, TAU, attach, button } from './models.js'
import {
  home,
  height,
  packet,
  nest,
  shore,
  clip,
  trees,
  sites,
  rng,
  lake,
  dist,
  worldRadius,
  outposts,
  nearest,
} from './world.js'
const random = rng(731)
const wood = 0x8e4822,
  honey = 0xc27839,
  gold = 0xffc257,
  dark = 0x562c21,
  leaf = 0x729342
const sin = Math.sin,
  cos = Math.cos
function stump(root) {
  const m = new Model()
  m.post(0, -0.37, 0, 3.3, 2.52, 6.32, wood, 24)
  m.post(0, 5.9, 0, 2.66, 2.6, 0.24, 0xdd9753, 24)
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * TAU,
      x = sin(a),
      z = cos(a),
      r = 0.32 + random() * 0.13
    m.rod(
      [x * 3, 0, z * 3],
      [x * 2.39, 5.88 + random() * 0.38, z * 2.39],
      r,
      r * 0.73,
      [0x914726, 0x793d25, 0xac5d30, 0x82421f][i % 4],
    )
    if (i % 3 === 0 && i < 30 && i > 2) {
      m.rod([x * 2.72, 1.66, z * 2.72], [x * 4.3, -0.24, z * 4.3], 0.66, 0.35, wood)
      m.ball(x * 3.49, 0.79, z * 3.49, 0.56, 0.47, 0.69, leaf)
    }
    m.ball(
      x * 2.48,
      6.1 + random() * 0.14,
      z * 2.48,
      0.67,
      0.26 + random() * 0.36,
      0.6,
      i % 2 ? 0x659637 : 0x809939,
    )
  }
  m.post(0, 6.09, 0, 1.96, 2.1, 1.33, 0xbc6c31, 18)
  m.post(0, 7.36, 0, 2.73, 0.5, 1.51, 0x39684a, 16)
  m.ring(0, 7.39, 0, 2.69, 0.105, 0x9ca640, 'y', 16)
  m.ball(0, 8.85, 0, 0.58, 0.36, 0.57, 0xbe7934)
  m.post(0.95, 7.56, 0.5, 0.32, 0.3, 1.64, wood)
  m.post(0.95, 9.12, 0.5, 0.42, 0.45, 0.18, honey)
  for (const [x, y, z, r] of [
    [1.95, 2.17, 2.64, 0.52],
    [-1.85, 2.6, 2.66, 0.56],
    [0, 4.71, 2.87, 0.76],
    [0, 6.79, 2.08, 0.42],
  ]) {
    m.ball(x, y, z, r, r, 0.16, 0xffcf70, 0, 14)
    m.ring(x, y, z + 0.09, r, 0.11, dark)
    m.ring(x, y, z + 0.15, r - 0.057, 0.049, honey)
    m.box(x, y, z + 0.143, r * 2, 0.082, 0.08, wood)
    m.box(x, y, z + 0.143, 0.076, 2 * r, 0.086, wood)
    m.box(x, y - r - 0.071, z + 0.094, r * 2.61, 0.14, 0.53, honey)
  }
  m.box(0, 1.05, 3.24, 2.42, 2.1, 0.42, dark)
  m.ball(0, 1.95, 3.19, 1.23, 1, 0.29, dark)
  for (let i = -3; i <= 3; i++) {
    const h = 2.21 + 0.45 * Math.sqrt(1 - (i / 3) ** 2)
    m.box(i * 0.275, h / 2, 3.49, 0.254, h, 0.14, i % 2 ? 0x247261 : 0x2a8671)
  }
  m.ring(0, 1.99, 3.6, 0.358, 0.064, 0x562c1f)
  m.ball(0, 1.99, 3.59, 0.334, 0.334, 0.039, 0xffcf5a)
  m.ball(0.58, 0.93, 3.64, 0.119, 0.119, 0.139, gold)
  for (const x of [-1.25, 1.25]) {
    m.post(x, 0, 3.37, 0.132, 0.107, 2.85, honey)
    m.post(x, 1.77, 3.69, 0.167, 0.167, 0.422, 0xffe083)
    m.post(x, 2.18, 3.69, 0.26, 0.055, 0.17, dark)
    m.post(x, 1.66, 3.69, 0.184, 0.174, 0.144, dark)
  }
  for (let i = -3; i <= 3; i++)
    m.ball(
      i * 0.463,
      2.96 - 0.064 * Math.abs(i),
      3.29,
      0.49,
      0.158,
      0.792,
      i % 2 ? 0x57873d : 0x76a33c,
      -i * 0.17,
    )
  m.ring(0, 3.61, 0, 3.13, 0.185, dark, 'y', 26)
  for (let i = 0; i < 30; i++) {
    const a = (TAU * i) / 30
    m.box(sin(a) * 3.11, 3.63, cos(a) * 3.11, 0.68, 0.164, 0.862, honey, a)
    if (i % 2 === 0 && i !== 0) m.post(sin(a) * 3.44, 3.65, cos(a) * 3.44, 0.053, 0.049, 0.65, wood)
  }
  m.ring(0, 4.13, 0, 3.46, 0.043, 0xe6b574, 'y', 24)
  for (let i = 0; i < 18; i++) {
    const a = 0.9 + 0.123 * i
    m.box(sin(a) * 3.53, 0.1 + 0.205 * i, cos(a) * 3.53, 0.49, 0.176, 1.13, i % 2 ? honey : wood, a)
  }
  for (let i = -2; i <= 2; i++) m.box(0.78 * i, 0.045, 4.04, 0.74, 0.116, 1.24, 0xc3894e)
  const house = attach(root, m.mesh(), home.x, 0, 0)
  house.name = 'stump'
  house.material = outdoors('wood')
  const wheel = new Model()
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5,
      x = cos(a),
      y = sin(a)
    wheel.rod([0, 0, 0], [x * 1.1, y * 1.1, 0], 0.035, 0.035, dark)
    wheel.tri(
      [x * 0.33, y * 0.33, 0],
      [x * 1.05, y * 1.05, 0],
      [x * 1.05 - y * 0.4, y * 1.05 + x * 0.4, 0],
      0xf7cb84,
    )
  }
  wheel.ball(0, 0, 0, 0.16, 0.16, 0.12, honey)
  const mill = attach(root, wheel.mesh(), -4.9, 6.88, 2.67)
  const bench = new Model(),
    lift = new Model(),
    wall = new Model(),
    turret = new Model()
  for (const x of [-0.8, 0.8])
    for (const z of [-0.32, 0.32]) bench.post(x, 0, z, 0.095, 0.095, 0.75, dark)
  bench.box(0, 0.8, 0, 2.06, 0.144, 0.99, honey)
  bench.box(0.5, 0.925, 0, 0.56, 0.1, 0.76, 0xffdd8d)
  bench.post(-0.49, 0.84, 0, 0.199, 0.18, 0.5, 0xa0b2aa)
  attach(root, bench.mesh(), -5.67, 0, 3.56).name = 'bench'
  for (const x of [-0.86, 0.86]) lift.post(x, 0, 0, 0.092, 0.084, 4.51, wood)
  lift.box(0, 4.4, 0, 2, 0.22, 0.33, honey)
  for (const x of [-0.5, 0.5]) lift.post(x, 0, 0.14, 0.029, 0.029, 4.26, gold)
  const tower = attach(root, lift.mesh(), -0.44, 0, 3.61)
  tower.name = 'lift'
  const spool = attach(tower, button(), 0, 3.87, 0.14)
  spool.rotation.x = Math.PI / 2
  for (let i = -6; i <= 6; i++) {
    wall.post(i * 0.367, 0, 0, 0.183, 0.16, 1.22, i % 2 ? wood : honey)
    wall.post(i * 0.367, 1.22, 0, 0.166, 0, 0.367, 0xeeb26e)
  }
  wall.box(0, 0.634, 0, 4.86, 0.16, 0.44, dark)
  attach(root, wall.mesh(), -3, 0, 5.56).name = 'wall'
  turret.post(0, 0, 0, 0.68, 0.47, 1.49, wood)
  turret.ball(0, 1.65, 0, 0.62, 0.52, 0.62, 0xbb6a29)
  turret.rod([0, 1.67, 0], [0, 1.98, 0.93], 0.145, 0.193, 0x39464d)
  turret.post(0, 2, 0, 0.767, 0.094, 0.395, 0x688933)
  attach(root, turret.mesh(), 0.84, 0, 3.75).name = 'turret'
  const crate = new Model()
  crate.box(0, 0, 0, 1.17, 0.54, 0.67, honey)
  for (const x of [-0.41, 0.41]) crate.box(x, 0, 0, 0.063, 0.583, 0.709, dark)
  const basket = attach(tower, crate.mesh(), 0, 1, 0.27)
  return (g, t) => {
    const sentry = root.getObjectByName('turret')
    if (g.built.turret) {
      const enemy = nearest({ x: -0.55, z: 2.8 }, g.enemies)
      const yaw = enemy ? Math.atan2(enemy.x + 0.55, enemy.z - 2.8) : sin(t * 0.7) * 0.41
      sentry.rotation.y = yaw
      sentry.rotation.x = -Math.max(0, g.shot - 1.79) * 0.68
    }
    mill.rotation.z = t * 0.49 + 0.15 * sin(t * 0.52)
    spool.rotation.y = t * 1.75
    basket.position.y = 1.69 + sin(t * 1.95) * 1.23
    for (const id of ['bench', 'wall', 'lift', 'turret'])
      root.getObjectByName(id).visible = id === 'wall' ? g.wall > 0 : !!g.built[id]
  }
}
function landmark(m, id) {
  if (id === 0) {
    m.post(0, -0.2, 0, 1.87, 1.42, 3.67, 0x8b9b9d, 24)
    m.ring(0, 0.17, 0, 1.78, 0.168, 0xd9d3b4, 'y', 24)
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 19; i++) {
        const a = (TAU * (i + j * 0.5)) / 19,
          r = 1.75 - 0.056 * j
        m.ball(sin(a) * r, 0.79 + j * 0.448, cos(a) * r, 0.146, 0.15, 0.148, 0x4c5c5b, 0, 5)
      }
  } else if (id === 1) {
    // Raised shoulders, shallow growth scars and divided fronds on the giant carrot.
    m.post(0, -0.73, 0, 0.42, 1.35, 2.95, 0xe56421, 24)
    m.ball(0, 2.17, 0, 1.352, 0.75, 1.352, 0xf57827, 0, 24)
    m.ball(0, 2.84, 0, 0.64, 0.17, 0.68, 0x9f9e38)
    for (let i = 0; i < 27; i++) {
      const a = i * 2.39,
        y = 0.11 + i * 0.075,
        r = 0.423 + 0.315 * (y + 0.73)
      m.rod(
        [sin(a) * r, y, cos(a) * r],
        [sin(a + 0.33) * r, y + 0.02, cos(a + 0.33) * r],
        0.042,
        0.024,
        i % 3 ? 0xff9834 : 0xba461b,
      )
    }
    for (let i = 0; i < 9; i++) {
      const a = i * 2.39,
        h = 2.86 + sin(i * 1.1),
        reach = 2.41 - 0.18 * i
      const pt = (k, offset = 0) => [
        sin(a) * reach * k * k + cos(a) * offset,
        2.8 + k * h,
        cos(a) * reach * k * k - sin(a) * offset,
      ]
      for (let j = 1; j <= 6; j++) {
        m.rod(pt((j - 1) / 6), pt(j / 6), 0.122 - 0.012 * j, 0.114 - 0.012 * j, 0x8db339, 6)
        for (const s of [-1, 1]) {
          const tip = pt((j + 0.68) / 6, s * (0.66 - 0.078 * j))
          m.tri(pt((j - 0.9) / 6), pt(j / 6), tip, i % 2 ? 0x628c31 : 0x50852c, 0xa0bc45)
        }
      }
    }
    for (let i = 0; i < 4; i++) {
      const x = i * 2.39 - 3.3,
        y = 0.59 + 0.2 * sin(i)
      m.ball(x, y, -5, 1.26, 1.18, 1.31, i % 2 ? 0xd3452d : 0xf2ab35, 0, 14)
      for (let j = 0; j < 6; j++) {
        const a = (j * TAU) / 6
        m.tri(
          [x - 0.19, y + 1.23, -5],
          [x + 0.19, y + 1.23, -5],
          [x + 0.82 * sin(a), y + 0.95, -5 + 0.89 * cos(a)],
          0x558830,
        )
      }
      m.rod([x, y + 1, -5], [x + 0.28, y + 1.8, -5], 0.12, 0.072, 0x508230)
    }
  } else if (id === 2) {
    m.post(0, 0, 0, 1.54, 1.54, 1.18, 0x418fa3, 24)
    m.ring(0, 1.18, 0, 1.47, 0.087, 0xcad4b6, 'y')
    for (let i = 0; i < 24; i++)
      m.post(1.54 * sin((i * TAU) / 24), 0, 1.54 * cos((i * TAU) / 24), 0.06, 0.06, 1.19, 0x7ab8b8, 5)
  } else if (id === 3) {
    m.ball(0, 0.124, 0, 2.65, 1.36, 2.02, 0x7a4423)
    m.rod([0, 0.98, 0], [1.68, 7.15, 0], 0.213, 0.26, wood)
    for (let i = -1; i <= 1; i++)
      m.rod([i * 0.47, 1.1, 0], [i * 0.47 + 0.513, 3.1, 0], 0.12, 0.12, 0x94948b)
    m.box(0.55, 3.1, 0, 1.65, 0.3, 0.38, 0x94948b)
  } else if (id === 4) {
    m.post(0, 0, 0, 1.77, 1.77, 4.68, honey)
    for (let i = 0; i < 31; i++)
      m.ring(0, 0.49 + i * 0.122, 0, 1.815, 0.121, i % 4 ? 0xb73831 : 0xdc5940, 'y')
    for (const y of [0, 4.27]) m.post(0, y, 0, 2.2, 2.2, 0.37, 0xd69550)
    m.rod([0.5, 3.39, 0], [3.3, 8.3, 0], 0.065, 0.13, 0xacbab9)
    m.ring(3.43, 8.54, 0, 0.307, 0.08, 0xb0bbc1)
  } else if (id === 5) {
    for (let i = 0; i < 6; i++)
      for (let j = -2; j < 3; j++) {
        m.box(
          j * 3.9 + 1.84 * (i % 2),
          i * 1.48 + 0.38,
          -0.3,
          3.83,
          1.43,
          2.15,
          i % 3 ? 0x91644c : 0xaf795c,
        )
        for (let k = 0; k < 4; k++)
          m.ball(j * 3.9 + k, i * 1.48 + 1, 1, 0.95, 0.524, 0.27, k % 2 ? 0x537a33 : 0x356642)
      }
  } else {
    m.post(0, -2, -6, 4.93, 3.1, 43, 0x66371f, 16)
    for (let i = 0; i < 11; i++)
      m.rod([0, 5, -5], [cos(i * 2.4) * 6.8, 0, -5 + sin(i * 2.4) * 6.8], 1.02, 0.193, wood)
    m.ring(0, 2.4, 1, 1.48, 0.16, gold)
  }
}

function path(x, z) {
  const d = Math.hypot(x, z)
  const trail = Math.min(Math.abs(x), Math.abs(z), Math.abs(d - 76))
  return Math.min(
    d > 54 ? trail : 100,
    Math.abs(x + 2 - 2.27 * sin(z * 0.22)),
    Math.abs(z - 4.1 - 1.6 * sin(x * 0.21)),
    Math.abs(x - 0.84 * z),
  )
}
function vegetation(scene, low) {
  // Clip close foreground plants along the line of sight to the player.
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const focusDepth = { value: 6 }
  const footprints = { value: new T.Vector4(500, 500, 500, 500) }
  function plantMesh(model, shadows) {
    const patch = model.mesh(shadows)
    const pos = patch.geometry.attributes.position
    const sway = new Float32Array(pos.count)
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) - height(pos.getX(i), pos.getZ(i))
      sway[i] = Math.max(0, Math.min(y, 6))
    }
    patch.geometry.setAttribute('sway', new T.BufferAttribute(sway, 1))
    patch.material = material
    return patch
  }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uDepth = focusDepth
    shader.uniforms.wind = common.forestTime
    shader.uniforms.foxFeet = footprints
    shader.vertexShader =
      'uniform float wind; uniform vec4 foxFeet; attribute float sway; varying vec3 vGarden;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      float gust=.65+.35*sin(.54*wind-position.z*.09+position.x*.17);
      float wave=sin(position.x*.56+wind*1.72+position.z*.24)+.42*cos(wind*3.17-position.x*.7);
      vec2 da=position.xz-foxFeet.xy,db=position.xz-foxFeet.zw;
      vec2 push=dot(da,da)<dot(db,db)?da:db;
      float lean=1.-smoothstep(.2,1.34,length(push));
      float flexibility=min(1.,sway*1.6);
      transformed.xz+=vec2(.094,.046)*wave*sway*gust;
      transformed.xz+=push*(.75*lean*flexibility);
      transformed.y-=lean*.23*flexibility;
      #include <project_vertex>
      vGarden=mvPosition.xyz;`,
      )
    shader.fragmentShader =
      'uniform float uDepth; varying vec3 vGarden;\n' +
      shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `
      #include <clipping_planes_fragment>
      float depth = -vGarden.z;
      float radius = min(3.0, 1.5 + 0.36 * (uDepth - depth));
      if(depth<1.6 || (depth<uDepth-0.45 && length(vGarden.xy)<radius)) discard;`,
      )
  }
  finish(material, 'plant')
  const patches = []
  const tips = [0xc0cf31, 0x92be40, 0xc1ca59, 0x7bb23a, 0x9aca44]
  const span = Math.ceil(worldRadius / 15)
  for (let u = -span; u < span; u++)
    for (let v = -span; v < span; v++) {
      const radial = Math.hypot((u + 0.5) * 15, (v + 0.5) * 15)
      if (radial > worldRadius + 11) continue
      const m = new Model()
      for (let i = 0; i < (radial > 54 ? 108 : 186); i++) {
        const x = (u + random()) * 15,
          z = (v + random()) * 15,
          y = height(x, z)
        if (Math.hypot(x, z) < 4.2 || lake(x, z) < 7.5) continue
        const edge = path(x, z) > 1.77
        const clear =
          !edge ||
          outposts.some((pt) => dist(pt, { x, z }) < 6) ||
          dist({ x, z }, nest) < 9 ||
          dist({ x, z }, shore) < 7 ||
          dist({ x, z }, packet) < 5 ||
          dist({ x, z }, home) < 17 ||
          sites.some((s) => dist(s, { x, z }) < 3.6)
        if (i < 14 && !clear) {
          if (i < 2) daisy(m, x, y, z, 1.3 + random() * 3.4)
          else if (i < 4) mushroom(m, x, y, z, random() * 2 + 0.66)
          else
            m.ball(
              x,
              y - 0.18,
              z,
              0.6 + random(),
              0.4 + random(),
              0.8,
              [0x658237, 0x82826a, 0x8c9343][i % 3],
              0.1,
              6,
            )
        }
        if (!edge && random() < 0.58) continue
        const size = clear ? 0.29 : random() < 0.12 ? 3.82 : 1.19
        for (let j = 0; j < 5; j++) {
          const angle = random() * TAU,
            r = (0.36 + random()) * size,
            h = r * 0.71
          const sx = sin(angle),
            sz = cos(angle),
            w = r * 0.048
          const a = [x + w * sz, y - 0.062, z - w * sx],
            b = [x - w * sz, y - 0.062, z + w * sx]
          const c = [x - w * sz + r * 0.13 * sx, y + h * 0.7, z + w * sx + r * 0.13 * sz],
            d = [x + w * sz + r * 0.13 * sx, y + h * 0.7, z - w * sx + r * 0.13 * sz]
          const tip = [x + sx * r * 0.56, y + h, z + sz * r * 0.56]
          m.tri(a, b, c, 0x49721f, 0x709a28)
          m.tri(a, c, d, 0x577d27, 0x739c28)
          m.tri(d, c, tip, 0x739c28, tips[j])
        }
      }
      const patch = plantMesh(m, false)
      scene.add(patch)
      patches.push({ patch, x: u * 15 + 7.5, z: v * 15 + 7.5 })
    }
  const m = new Model()
  for (const [x, z, h] of [
    [-8, 3, 2.25],
    [-7.3, 4, 1.06],
    [4, 6, 1.89],
    [5.3, 5, 1.13],
    [7, -3, 3.8],
    [-1, -8, 2.5],
  ])
    mushroom(m, x, height(x, z), z, h, true)
  for (const [x, z, h] of [
    [-7, 1, 6],
    [-6, 4.4, 4],
    [5, 1, 4],
    [7, 2, 6],
    [9, -4, 7],
    [-14, 8, 6],
    [5, 12, 4],
    [-5, 14, 4],
  ])
    daisy(m, x, height(x, z), z, h, true)
  for (let i = 0; i < 80; i++) {
    const a = (i * TAU) / 80,
      r = 7.8 + random() * 1.25,
      x = 26 + (sin(a) * r) / 0.85,
      z = 17 + cos(a) * r,
      h = 1 + random() * 3
    m.post(x, -0.75, z, 0.065, 0.044, h, 0x789534, 5)
    m.post(x, h - 0.76, z, 0.15, 0.13, 0.69, 0x8c461b, 6)
  }
  // The forgotten garden spade
  const shovel = new Model()
  shovel.rod([9, -0.6, -14], [17, 19, -14], 0.575, 0.44, 0x996034)
  shovel.rod([9, -0.6, -14], [12, 7, -14], 0.882, 0.71, 0x646a56)
  shovel.ball(10.36, 2, -14, 2.6, 4, 0.411, 0x686b58, -0.38, 14)
  shovel.ring(17.39, 19.5, -14, 1.49, 0.33, 0x975528)
  scene.add(shovel.mesh())
  // Split dense patches around the house for frustum culling on small GPUs.
  const beds = new Map()
  underbrush((x, z) => {
    const u = Math.floor(x / 7),
      v = Math.floor(z / 7),
      key = u + ',' + v
    if (!beds.has(key)) beds.set(key, { x: u * 7 + 3.5, z: v * 7 + 3.5, model: new Model() })
    return beds.get(key).model
  }, path)
  const shrubs = []
  for (const { model, x, z } of beds.values()) {
    const patch = plantMesh(model, false)
    scene.add(patch)
    shrubs.push({ patch, x, z })
  }
  const plants = plantMesh(m, true)
  scene.add(plants)
  return (g, p, depth) => {
    const [a, b] = g.players
    footprints.value.set(a.y < 0.7 ? a.x : 500, a.z, g.duo && b.y < 0.7 ? b.x : 500, b.z)
    focusDepth.value = depth
    for (const bed of shrubs) bed.patch.visible = dist(bed, p) < (low ? 18 : 28)
    for (const t of patches) t.patch.visible = dist(t, p) < (low ? 24 : 42)
  }
}
export function garden(scene, low) {
  const ground = new T.PlaneGeometry(224, 224, low ? 210 : 270, low ? 210 : 270)
  ground.rotateX(-Math.PI / 2)
  const pos = ground.getAttribute('position'),
    colors = []
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      h = height(x, z),
      d = Math.hypot(x, z)
    pos.setY(i, h)
    const light = 0.84 + 0.17 * sin(x * 0.43 + z * 0.13) * cos(z * 0.51) + 0.21 * random()
    const track = Math.max(0, Math.min(1, 1.42 - path(x, z) * 1.13 + random() * 0.44))

    const base = Math.max(0, Math.min(1, (Math.hypot(x + 3, z) - 2.4) / 2.8))
    const shade = Math.min(
      ...[
        [4, 6],
        [5.3, 5],
        [-8, 3],
        [-7.3, 4],
      ].map(([u, v]) => Math.min(1, Math.hypot(x - u, z - v) / 1.88)),
    )
    colors.push(
      light * (0.35 + 0.65 * base) * (0.4 + 0.6 * shade),
      1 - Math.max(track, Math.max(0, 1.3 - d / 5)),
      T.MathUtils.smoothstep(z, 26, 38),
    )
  }
  ground.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  ground.computeVertexNormals()
  const mesh = new T.Mesh(ground, outdoors('earth'))
  mesh.receiveShadow = true
  scene.add(mesh)
  const updatePond = pond(scene)
  const grove = [],
    trunkMat = outdoors('wood')
  const finishBark = trunkMat.onBeforeCompile
  trunkMat.customProgramCacheKey = () => 'outdoor-grove'
  trunkMat.onBeforeCompile = (shader, renderer) => {
    finishBark.call(trunkMat, shader, renderer)
    shader.vertexShader =
      'uniform float forestTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float rustle=forestTime*1.57+position.x*.17+position.z*.11;
      transformed.xz+=smoothstep(5.,16.,position.y)*vec2(.34*sin(rustle)+.13*sin(1.7*rustle),.19*cos(rustle));
    `,
      )
  }
  const groveRandom = rng(14)
  for (const { x, z, r } of trees) {
    const canopy = dist({ x, z }, clip) < 15 ? 7 : 0
    const trunks = new Model()
    const y = height(x, z)
    trunks.post(x, y - 2, z, r * 1.2, r * 0.66, 34, 0x653c27)
    const outer = Math.hypot(x, z) > 65
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 5
      trunks.rod(
        [x + r * sin(a) * 0.73, y + 3, z + r * cos(a) * 0.73],
        [x + r * 1.62 * sin(a), y - 0.32, z + r * 1.62 * cos(a)],
        r * 0.32,
        r * 0.21,
        0x684029,
      )
      // Forks and layers of leaf clusters break up the skyline at walking height.
      const fork = [x + sin(a) * r * 1.9, y + canopy + 7 + groveRandom() * 4, z + cos(a) * r * 1.9]
      trunks.rod([x, y + 3.5, z], fork, r * 0.44, r * 0.18, 0x71442d, 8)
      for (let j = 0; j < (outer ? 1 : 3); j++) {
        const turn = a + (j - 1) * 0.86
        const reach = 2 + groveRandom() * 4.1
        const end = [
          fork[0] + sin(turn) * reach,
          fork[1] - 1 + groveRandom() * 4,
          fork[2] + cos(turn) * reach,
        ]
        trunks.rod(fork, end, r * 0.16, 0.059, 0x57422c, 5)
        for (let l = 0; l < (outer ? 2 : 4); l++) {
          const [sx, sy, sz] = end
          trunks.ball(
            sx + groveRandom() * 3 - 1.5,
            sy + groveRandom() * 2 - 1,
            sz + groveRandom() * 3 - 1.5,
            1.9,
            0.55 + groveRandom() * 0.44,
            2.1,
            [0x485c1a, 0x374b26, 0x829e3d, 0x526925][l],
            groveRandom() * 0.65 - 0.325,
            5,
          )
        }
      }
      trunks.ball(
        x + sin(a) * 4,
        y + canopy + 12 + random() * 7,
        z + cos(a) * 4,
        5,
        3.4,
        5,
        i % 2 ? 0x486635 : 0x718433,
        0,
        7,
      )
    }
    const trunk = trunks.mesh()
    trunk.material = trunkMat
    scene.add(trunk)
    grove.push({ x, z, trunk })
  }
  for (const { x, z, id } of sites) {
    const m = new Model()
    landmark(m, id)
    const prop = attach(scene, m.mesh(), x, height(x, z - 3), z - 3)
    if (id === 6) prop.material = outdoors('wood')
    if (id === 0) prop.name = 'thimble'
    if (id === 1) prop.name = 'carrot'
    if (id === 2) prop.name = 'saucer'
  }
  const setPlants = vegetation(scene, low)
  const setHome = stump(scene)
  // Flecks of fallen leaves and grit mark the quieter paths around home.
  const litter = new Model()
  for (let i = 0; i < 2100; i++) {
    const x = random() * 40 - 20,
      z = random() * 40 - 20,
      y = height(x, z) + 0.023
    const w = random() * 0.1 + 0.019
    const pathColor = path(x, z) < 2 ? 0xa57442 : 0x42642c
    litter.tri(
      [x - w, y, z],
      [x, y, z - w * 0.9],
      [x + w * 1.6, y + 0.02, z + w],
      i % 3 ? pathColor : 0xe7be52,
    )
  }
  scene.add(litter.mesh(false))
  return (g, t, p, depth) => {
    setPlants(g, p, depth)
    updatePond(g, t, p)
    setHome(g, t)
    for (const tree of grove) tree.trunk.visible = dist(p, tree) < (low ? 37 : 61)
  }
}
