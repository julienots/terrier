import { adventure } from './adventure.js'
import * as T from 'three'
import { garden } from './garden.js'
import { vec, attach, button, resource, fox, critter } from './models.js'
import { rng, loot, sites, dist, height, floor, solids, landmarks, clamp } from './world.js'
function glowTexture() {
  const el = document.createElement('canvas')
  el.width = el.height = 64
  const c = el.getContext('2d'),
    g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
  for (const [a, b] of [
    [0, 1],
    [0.12, 0.91],
    [0.27, 0.46],
    [0.55, 0.18],
    [1, 0],
  ])
    g.addColorStop(a, 'rgba(255,255,255,' + b + ')')
  c.fillStyle = g
  c.fillRect(0, 0, 64, 64)
  return new T.CanvasTexture(el)
}
const blend = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t)
export function makeView(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  const gl = renderer.getContext(),
    info = gl.getExtension('WEBGL_debug_renderer_info')
  const low = !!(info && /swiftshader|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)))
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 1, 0.08, 92),
    map = glowTexture()
  const sun = new T.DirectionalLight(0xffdf96, 2.34),
    sky = new T.HemisphereLight(0xfff8de, 0xffd0ac, 1.66)
  scene.add(sky, sun, sun.target)
  renderer.shadowMap.enabled = !low
  renderer.shadowMap.type = T.PCFSoftShadowMap
  sun.castShadow = !low
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 65 })
  sun.shadow.normalBias = 0.026
  sun.shadow.bias = -0.00038
  scene.fog = new T.FogExp2(0xffedb5, 0.039)
  const dome = new T.Mesh(
    new T.SphereGeometry(76, 20, 16),
    new T.ShaderMaterial({
      uniforms: { top: { value: new T.Color() }, sunset: { value: new T.Color() } },
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 v;uniform vec3 top;uniform vec3 sunset;
  void main(){ vec3 d=normalize(v);float p=max(0.,dot(d,normalize(vec3(-.6,.4,-1.))));
  gl_FragColor=vec4(mix(sunset,top,smoothstep(.04,.77,d.y))+vec3(1.,.77,.5)*pow(p,60.),1.);
  #include <colorspace_fragment>
  }`,
    }),
  )
  scene.add(dome)
  function resize() {
    const w = innerWidth,
      h = innerHeight
    renderer.setPixelRatio(
      Math.min(low ? 0.85 : 1.55, devicePixelRatio, Math.sqrt((low ? 510000 : 1800000) / (w * h))),
    )
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.fov = w < h ? 68 : 54
    camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize', resize)
  const updateGarden = garden(scene, low),
    house = scene.getObjectByName('stump'),
    thimble = scene.getObjectByName('thimble')
  const avatars = [attach(scene, fox(false)), attach(scene, fox(true))]
  const shadowMat = new T.MeshBasicMaterial({
    transparent: true,
    map,
    color: 0x241409,
    opacity: 0.73,
    depthWrite: false,
  })
  function shadow(r) {
    const disc = new T.Mesh(new T.PlaneGeometry(r, r), shadowMat)
    disc.rotation.x = -Math.PI * 0.5
    scene.add(disc)
    return disc
  }
  const characterShadows = [shadow(2.42), shadow(2.42)],
    disk = attach(scene, button())
  const items = { wood: resource('wood'), fiber: resource('fiber'), grain: resource('grain') }
  const sparkle = new T.SpriteMaterial({
    map,
    transparent: true,
    color: 0xffe379,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  const glow = (group, x, y, z, size) => {
    const s = attach(group, new T.Sprite(sparkle), x, y, z)
    s.scale.setScalar(size)
    return s
  }
  const updateQuest = adventure(scene, avatars, glow, shadow)
  const halos = [
    [-4.25, 1.97, 3.8],
    [-1.75, 1.97, 3.8],
    [-3, 4.71, 3.24],
    [-1.04, 2.17, 2.84],
    [-4.85, 2.6, 2.84],
  ].map((p) => glow(scene, ...p, 1.24))
  const porch = attach(scene, new T.PointLight(0xff9827, 6, 9), -3, 2.65, 4.25)
  const resources = loot.map(({ x, z, type }) => {
    const m = attach(scene, items[type].clone(), x, height(x, z) + 0.027, z)
    glow(m, 0, 1, 0, 0.49)
    const pad = attach(m, new T.Mesh(new T.PlaneGeometry(1.92, 1.35), shadowMat), 0, 0.017, 0)
    pad.rotation.x = -Math.PI * 0.5
    return m
  })
  const gems = sites.map(({ x, z, color }) => {
    const g = attach(scene, new T.Group(), x, height(x, z) + 1.55, z)
    glow(g, 0, 0, 0, 1.83)
    g.add(new T.Mesh(new T.OctahedronGeometry(0.265), new T.MeshBasicMaterial({ color })))
    g.add(
      new T.Mesh(new T.TorusGeometry(0.44, 0.033, 6, 25), new T.MeshBasicMaterial({ color: 0xffea99 })),
    )
    return g
  })
  const mobs = [critter(false), critter(true)]
  const enemies = Array.from({ length: 19 }, () => {
    const base = attach(scene, new T.Group())
    base.add(...mobs.map((o) => o.clone()))
    const bar = attach(base, new T.Sprite(new T.SpriteMaterial({ color: 0xff644d })), 0, 1.74, 0)
    return { base, bar }
  })
  const missiles = Array.from({ length: 6 }, () => glow(scene, 0, 0, 0, 0.61))
  const seeds = [],
    random = rng(3005)
  for (let i = 0; i < 1650; i++) seeds.push(random() * 110 - 55, random() * 12, random() * 110 - 55)
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', new T.Float32BufferAttribute(seeds, 3))
  const pollen = attach(
    scene,
    new T.Points(
      geom,
      new T.PointsMaterial({
        map,
        size: 0.22,
        color: 0xffea87,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  )
  let lift = 0,
    flight = 0,
    combat = 0,
    night = 0,
    clock = 0
  function render(g, id, yaw, pitch, dt) {
    clock += dt
    const player = g.players[id],
      level = floor(player.x, player.z)
    const nightTarget = g.time >= 720 ? 1 : clamp((g.time - 600) / 120, 0, 1) * 0.92
    night += Math.min(dt * 1.52, 1) * (nightTarget - night)
    const tone = blend(0xffefb8, 0x1c3459, night)
    scene.fog.color.copy(tone)
    dome.material.uniforms.top.value.copy(blend(0x76c7df, 0x060b30, night))
    dome.material.uniforms.sunset.value.copy(tone)
    sky.color.copy(blend(0xfff8ef, 0x99b3ea, night))
    sky.groundColor.copy(blend(0xffd3aa, 0x8679c2, night))
    sky.intensity = 1.59 - night * 0.56
    sun.color.copy(blend(0xffe5a9, 0x739aff, night))
    sun.intensity = 2.36 - night * 0.76
    sun.target.position.set(player.x, level, player.z)
    sun.position.copy(sun.target.position).add(vec(-12, 19, -9))
    porch.intensity = 5 + night * 34
    sparkle.opacity = 0.79 + 0.087 * Math.sin(clock * 4)
    halos.forEach((s) => s.scale.setScalar(0.9 + night * 1.41))
    pollen.position.set(
      Math.sin(clock * 0.31) * 1.6,
      Math.cos(clock * 0.8) * 0.54,
      Math.cos(clock * 0.24) * 1.5,
    )
    pollen.material.size = 0.21 + 0.17 * night
    resources.forEach((m, i) => {
      m.visible = !g.taken[i] && dist(player, loot[i]) < 22
      if (m.visible) m.children[0].position.y = 1.09 + 0.13 * Math.cos(i + clock * 3)
    })
    gems.forEach((m, i) => {
      m.visible = i !== 0 && !g.notes.includes(i)
      m.rotation.y = clock * 1.24
      m.position.y = height(m.position.x, m.position.z) + 1.6 + 0.24 * Math.sin(clock * 2)
    })
    const b = g.button
    disk.visible = !b.home
    disk.position.set(b.x, floor(b.x, b.z) + (b.held.length ? 0.75 : 0.05), b.z)
    disk.rotation.x = b.held.length ? 0.12 : 0.08
    avatars.forEach((m, i) => {
      const p = g.players[i],
        sh = characterShadows[i]
      sh.visible = m.visible = i === 0 || g.duo
      const floorY = floor(p.x, p.z)
      sh.position.set(p.x, floorY + 0.053, p.z)
      m.position.set(p.x, floorY, p.z)
      m.rotation.y = p.angle
      m.rotation.z = p.down ? 1.39 : 0
      m.userData.animate(p, clock, b.held.includes(i))
    })
    enemies.forEach(({ base, bar }, i) => {
      const e = g.enemies[i]
      base.visible = !!e
      if (!e) return
      base.children[0].visible = !e.spider
      base.children[1].visible = e.spider
      base.position.set(e.x, floor(e.x, e.z) + 0.09 * Math.abs(Math.sin(clock * 8)), e.z)
      base.rotation.y = e.angle
      base.rotation.x = e.flash ? -0.41 : 0
      bar.scale.set((e.hp / e.max) * 1.54, 0.122, 1)
    })
    missiles.forEach((m, i) => {
      const a = g.arrows[i]
      m.visible = !!a
      if (!a) return
      const w = a.t / 0.24,
        x = a.x * w + a.tx * (1 - w),
        z = a.z * w + a.tz * (1 - w)
      m.position.set(x, floor(x, z) + 0.7 + w * (a.high ? 1.1 : 0.26) + 0.56 * Math.sin(w * Math.PI), z)
    })
    const alpha = 1 - Math.exp(-7 * Math.max(0, dt))
    flight += ((player.glide ? 1 : 0) - flight) * alpha
    combat += ((g.boss ? 1 : 0) - combat) * alpha
    lift += (player.y - lift) * Math.min(1, alpha * 1.9)
    const reach = (innerWidth < innerHeight ? 7.2 : 6.25) + 3 * flight + 2.55 * combat
    const target = vec(player.x, level + 1.49 + lift * (0.32 + 0.65 * flight), player.z)
    const inclination = clamp(pitch + 0.13 * flight + 0.24 * combat, -0.21, 1.15)
    const vector = vec(
      Math.sin(yaw) * Math.cos(inclination),
      Math.sin(inclination),
      Math.cos(yaw) * Math.cos(inclination),
    )
    let distance = reach
    house.visible = true
    // Prevent the camera from crossing the stump or a tree.
    for (const o of solids) {
      if (o === landmarks[0] && g.boss && dist(player, o) < 8) continue
      if (dist(player, o) > o.r + reach) continue
      const x = o.x - player.x,
        z = o.z - player.z
      const proj = x * vector.x + z * vector.z
      const len = vector.x ** 2 + vector.z ** 2
      const hit = proj * proj - len * (x * x + z * z - (o.r + (o === solids[0] ? 1.43 : 0.32)) ** 2)
      if (proj <= 0 || hit < 0) continue
      const limit = (proj - Math.sqrt(hit)) / len
      if (o === solids[0] && limit < reach + 1.25) {
        house.visible = false
        continue
      }
      distance = Math.min(distance, Math.max(0.15, limit))
    }
    // During the hunt, cut away the metal only when it would hide the whole player.
    const dx = thimble.position.x - player.x,
      dz = thimble.position.z - player.z
    const obstructed =
      g.boss &&
      dx * vector.x + dz * vector.z > 0 &&
      Math.abs(dx * vector.z - dz * vector.x) < 1.9 &&
      Math.hypot(dx, dz) < 8
    thimble.scale.y = obstructed ? 0.08 : 1
    updateQuest(g, player, clock, house.visible)
    halos.forEach((s) => (s.visible = house.visible))
    avatars[id].visible = distance > 1.82
    camera.position.copy(target).addScaledVector(vector, distance)
    camera.position.y = Math.max(camera.position.y, floor(camera.position.x, camera.position.z) + 0.47)
    updateGarden(g, clock, player, camera.position.distanceTo(target))
    camera.lookAt(target)
    dome.position.copy(camera.position)
    renderer.render(scene, camera)
  }
  function project(o, y = 1.65) {
    const v = vec(o.x, floor(o.x, o.z) + y, o.z).project(camera)
    return v.z < 1 && v.z > 0 && Math.abs(v.x) < 0.93 && Math.abs(v.y) < 0.82
      ? [((v.x + 1) * innerWidth) / 2, ((1 - v.y) * innerHeight) / 2]
      : null
  }
  return { render, project }
}
