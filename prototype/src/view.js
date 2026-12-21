import { outerGarden } from './landscape.js'
import { wildlife } from './life.js'
import { fox } from './fox.js'
import { common } from './surfaces.js'
import { lens } from './lens.js'
import { adventure } from './adventure.js'
import * as T from 'three'
import { garden } from './garden.js'
import { vec, attach, button, resource, critter, poseCritter } from './models.js'
import {
  rng,
  loot,
  sites,
  nearest,
  outposts,
  dist,
  height,
  floor,
  available,
  solids,
  landmarks,
  clamp,
} from './world.js'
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
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
  const gl = renderer.getContext(),
    info = gl.getExtension('WEBGL_debug_renderer_info')
  const low = !!(info && /swiftshader|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)))
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 1, 0.08, 92),
    map = glowTexture()
  const sun = new T.DirectionalLight(0xffdf96, 2.34),
    sky = new T.HemisphereLight(0xfff8de, 0xffd0ac, 1.66)
  scene.add(sky, sun, sun.target)
  let quality = low || matchMedia('(pointer:coarse)').matches ? 1 : 2
  try {
    const saved = localStorage.getItem('terrier.graphics')
    if (['0', '1', '2'].includes(saved)) quality = Number(saved)
  } catch {}
  const shoot = lens(renderer, scene, camera)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(low ? 768 : 1536)
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 65 })
  sun.shadow.normalBias = 0.017
  sun.shadow.bias = -0.00038
  scene.fog = new T.FogExp2(0xffedb5, 0.026)
  const dome = new T.Mesh(
    new T.SphereGeometry(76, 20, 16),
    new T.ShaderMaterial({
      uniforms: { top: { value: new T.Color() }, sunset: { value: new T.Color() } },
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 v;uniform vec3 top;uniform vec3 sunset;
  void main(){ vec3 d=normalize(v);float p=max(0.,dot(d,normalize(vec3(.88,1.,-.73))));
  gl_FragColor=vec4(mix(sunset,top,smoothstep(.04,.77,d.y))+vec3(1.,.77,.5)*pow(p,60.),1.);
  #include <colorspace_fragment>
  }`,
    }),
  )
  scene.add(dome)
  function setQuality(index) {
    quality = index
    try {
      localStorage.setItem('terrier.graphics', String(index))
    } catch {}
    resize()
  }
  function resize() {
    renderer.shadowMap.enabled = sun.castShadow = quality > 0
    const w = innerWidth,
      h = innerHeight
    renderer.setPixelRatio(
      Math.min(
        [1, 1.3, 1.75][quality],
        devicePixelRatio,
        Math.sqrt([410000, low ? 650000 : 1100000, 2150000][quality] / (w * h)),
      ),
    )
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.fov = w < h ? 63 : 49
    camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize', resize)
  const updateGarden = garden(scene, low),
    house = scene.getObjectByName('stump'),
    obstacles = ['thimble', 'carrot', 'saucer'].map((name) => scene.getObjectByName(name))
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
  const characterShadows = [shadow(3.47), shadow(3.47)],
    disk = attach(scene, button())
  const items = {
    humus: resource('humus'),
    wood: resource('wood'),
    fiber: resource('fiber'),
    grain: resource('grain'),
  }
  const distant = {
    humus: items.humus,
    wood: resource('wood', true),
    grain: resource('grain', true),
    fiber: items.fiber,
  }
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
  const updateOutposts = outerGarden(scene, glow),
    updateWildlife = wildlife(scene, glow)
  const updateQuest = adventure(scene, avatars, glow, shadow)
  const halos = [
    [-4.25, 1.97, 3.8],
    [-1.75, 1.97, 3.8],
    [-3, 4.71, 3.24],
    [-1.04, 2.17, 2.84],
    [-4.85, 2.6, 2.84],
  ].map((p) => glow(scene, ...p, 1.24))
  const lamp = attach(scene, new T.PointLight(0xffbf6a, 0, 4))
  const porch = attach(scene, new T.PointLight(0xff9827, 6, 9), -3, 2.65, 4.25)
  const resources = loot.map(({ x, z, type }) => {
    const m = attach(scene, items[type].clone(), x, height(x, z) + 0.027, z)
    glow(m, 0, 1, 0, 0.31)
    const pad = attach(m, new T.Mesh(new T.PlaneGeometry(2.43, 1.73), shadowMat), 0, 0.017, 0)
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
  for (let i = 0; i < 4400; i++) seeds.push(random() * 200 - 100, random() * 13, random() * 200 - 100)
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
    overhead = 0,
    clearing = 0,
    night = 0,
    clock = 0
  function render(g, id, yaw, pitch, dt, zoom = 0) {
    clock += dt
    const player = g.players[id],
      level = floor(player.x, player.z)
    const nightTarget = g.time >= 720 ? 1 : clamp((g.time - 600) / 120, 0, 1) * 0.92
    night += Math.min(dt * 2.8, 1) * (nightTarget - night)
    common.forestTime.value = clock
    common.darkness.value = night
    const tone = blend(0xc5cba7, 0x0d2752, night)
    scene.fog.color.copy(tone)
    dome.material.uniforms.top.value.copy(blend(0x76c7df, 0x060b30, night))
    dome.material.uniforms.sunset.value.copy(tone)
    sky.color.copy(blend(0xe0f3ff, 0x95bafa, night))
    sky.groundColor.copy(blend(0xf3c798, 0x916a99, night))
    sky.intensity = 1.25 - night * 0.37
    sun.color.copy(blend(0xffdfa0, 0x72a0ff, night))
    sun.intensity = 3.5 - night * 1.94
    sun.target.position.set(player.x, level, player.z)
    sun.position.copy(sun.target.position).add(vec(16.72, 19, -13.87))
    porch.intensity = 8 + night * 32
    lamp.position.set(player.x + 0.74, level + player.y + 1.94, player.z + 1.23)
    lamp.intensity = 0.33 + night * (2.5 + 0.15 * Math.sin(clock * 6))
    lamp.distance = 5.1
    sparkle.opacity = 0.49 + night * 0.33 + 0.085 * Math.sin(clock * 4)
    halos.forEach((s) => s.scale.setScalar(0.9 + night * 1.41))
    pollen.position.set(
      Math.sin(clock * 0.31) * 1.6,
      Math.cos(clock * 0.8) * 0.54,
      Math.cos(clock * 0.24) * 1.5,
    )
    pollen.material.size = 0.12 + 0.23 * night
    resources.forEach((m, i) => {
      const d = dist(player, loot[i])
      m.visible = available(g, loot[i]) && d < 22
      if (!m.visible) return
      m.castShadow = d < 10
      m.geometry = (d > 9 ? distant : items)[loot[i].type].geometry
      m.children[0].position.y = 1.09 + 0.13 * Math.cos(i + clock * 3)
    })
    gems.forEach((m, i) => {
      m.visible = i > 2 && !g.notes.includes(i)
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
      if (!m.visible) return
      const aboard = g.boat.crew.includes(i)
      const floorY = aboard ? -0.12 + 0.026 * Math.sin(clock * 2) : floor(p.x, p.z)
      if (aboard) sh.visible = false
      sh.position.set(p.x, floorY + 0.053, p.z)
      m.position.set(p.x, floorY, p.z)
      m.rotation.z = p.down ? 1.39 : 0
      m.userData.animate(
        p,
        clock,
        b.held.includes(i),
        dt,
        aboard,
        g.boat.crew[1] === i && g.boat.paddling,
      )
    })
    enemies.forEach(({ base, bar }, i) => {
      const e = g.enemies[i]
      base.visible = !!e
      if (!e) return
      base.children[0].visible = !e.spider
      base.children[1].visible = e.spider
      const lunge = Math.sin(Math.PI * clamp(1 - ((e.spider ? 1.5 : 2) - e.cool) / 0.31, 0, 1))
      poseCritter(base.children[e.spider ? 1 : 0], e.spider, clock + i * 0.68, lunge)
      base.position.set(e.x, floor(e.x, e.z), e.z)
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
    const suspended = g.boss?.kind === 'weaver' && ['reel', 'web', 'fall'].includes(g.boss.state)
    overhead +=
      ((g.boss?.kind === 'hornet' ? g.boss.y * 0.68 : suspended ? g.boss.y : 0) - overhead) * alpha
    lift += (player.y - lift) * Math.min(1, alpha * 1.9)
    const fire = nearest(player, outposts)
    const close = clamp((24 - dist(player, fire)) / 12, 0, 1)
    const facing = clamp(
      ((player.x - fire.x) * Math.sin(yaw) + (player.z - fire.z) * Math.cos(yaw)) / 4,
      0,
      1,
    )
    clearing += (close * facing * (1 - flight) - clearing) * Math.min(1, dt * 3)
    const panorama = zoom ? 0 : clearing
    scene.fog.density = 0.026 - 0.007 * panorama
    const reach = zoom
      ? zoom
      : (innerWidth < innerHeight ? 5.65 : 5.38) +
        0.65 * player.hustle +
        3 * flight +
        2.45 * panorama +
        3.7 * combat +
        (g.boat.crew.includes(id) ? 2.4 : 0)
    const target = vec(
      player.x,
      level +
        (zoom
          ? 1.34 + player.y
          : 1.52 + 0.41 * panorama + overhead * 0.89 + lift * (0.32 + 0.65 * flight)),
      player.z,
    )
    const inclination = clamp(pitch + (zoom ? 0 : 0.13 * flight + 0.24 * combat), -0.21, 1.15)
    const vector = vec(
      Math.sin(yaw) * Math.cos(inclination),
      Math.sin(inclination),
      Math.cos(yaw) * Math.cos(inclination),
    )
    // Shift the camera and its target together. Include the offset in collision tests.
    const shoulder = panorama * 0.194
    vector.x += Math.cos(yaw) * shoulder
    vector.z -= Math.sin(yaw) * shoulder
    let distance = reach
    house.visible = true
    // Prevent the camera from crossing the stump or a tree.
    const huntSite = g.boss?.kind === 'hornet' ? 2 : g.boss?.kind === 'weaver' ? 1 : 0
    for (const o of solids) {
      if (o === landmarks[huntSite] && g.boss && dist(player, o) < 8) continue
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
    // Cut away the local landmark only when it blocks the view during the duel.
    obstacles.forEach((prop, i) => {
      const dx = prop.position.x - player.x,
        dz = prop.position.z - player.z
      const obstructed =
        g.boss &&
        dx * vector.x + dz * vector.z > 0 &&
        Math.abs(dx * vector.z - dz * vector.x) < 1.9 &&
        Math.hypot(dx, dz) < 8
      prop.visible = !(i === huntSite && obstructed)
    })
    updateOutposts(g, player, clock)
    updateWildlife(g, player, clock, night)
    updateQuest(g, player, clock, house.visible)
    halos.forEach((s) => (s.visible = house.visible))
    avatars[id].visible = distance > 1.82
    camera.position.copy(target).addScaledVector(vector, distance)
    camera.position.y = Math.max(camera.position.y, floor(camera.position.x, camera.position.z) + 0.47)
    updateGarden(g, clock, player, camera.position.distanceTo(target))
    const side = distance * shoulder
    camera.lookAt(target.x + Math.cos(yaw) * side, target.y, target.z - Math.sin(yaw) * side)
    dome.position.copy(camera.position)
    if (quality === 0) renderer.render(scene, camera)
    else
      shoot(
        camera.position.distanceTo(target),
        zoom ? 1.5 : Math.max(0.13, 0.89 - combat * 0.69 - flight * 0.51 - panorama * 0.54),
        quality,
      )
  }
  function project(o, y = 1.65) {
    const v = vec(o.x, floor(o.x, o.z) + y, o.z).project(camera)
    return v.z < 1 && v.z > 0 && Math.abs(v.x) < 0.93 && Math.abs(v.y) < 0.82
      ? [((v.x + 1) * innerWidth) / 2, ((1 - v.y) * innerHeight) / 2]
      : null
  }
  return {
    render,
    project,
    setQuality,
    get quality() {
      return quality
    },
  }
}
