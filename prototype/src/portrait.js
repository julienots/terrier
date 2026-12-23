// Small pictures of the real models, taken once and kept, for the menus of the camp.
import * as T from 'three'
import { shape, headAt } from './pieces.js'
import { mouse } from './creatures.js'
const curve = (v) => 255 * Math.min(1, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)
const W = 176,
  H = 152
export function makePortraits(renderer) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(26, W / H, 0.1, 80),
    target = new T.WebGLRenderTarget(W, H, { samples: 4 }),
    skin = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.74, side: T.DoubleSide })
  // The picture is read back as plain bytes, so the curve of the screen is applied here.
  skin.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <colorspace_fragment>', 'gl_FragColor=sRGBTransferOETF(gl_FragColor);')
  }
  const sun = new T.DirectionalLight(0xfff0d2, 3.1),
    rim = new T.DirectionalLight(0x9fd0ff, 1.1)
  sun.position.set(3, 5, 4)
  rim.position.set(-4, 3, -4)
  scene.add(new T.HemisphereLight(0xfff4dc, 0x6b5a40, 1.7), sun, rim)
  const body = new T.Mesh(undefined, skin),
    head = new T.Mesh(undefined, skin)
  const both = new T.Group()
  both.add(body, head)
  scene.add(both)
  const kept = new Map(),
    raw = new Uint8Array(W * H * 4),
    box = new T.Box3(),
    ball = new T.Sphere(),
    paper = document.createElement('canvas')
  paper.width = W
  paper.height = H
  const ink = paper.getContext('2d')
  return function picture(k, l = 1) {
    const name = k + ':' + Math.min(l, 12)
    if (kept.has(name)) return kept.get(name)
    // A soldier poses in his own skin; his colours still have to follow the curve of the screen.
    const guest = k.startsWith('mouse-') ? mouse(k.slice(6)) : null
    if (guest) {
      both.add(guest)
      for (let i = 0; i < 20; i++) guest.userData.animate({ i: 1, x: 0, z: 0, a: 0, s: 'idle', c: 0 }, 2 + i * 0.03, 0.03)
      guest.position.set(0, 0, 0)
    } else body.geometry = shape(k, l)
    body.visible = !guest
    const at = headAt[k]
    head.visible = !!at
    if (at) {
      head.geometry = shape(k + (k === 'sling' ? 'Arm' : 'Head'), l)
      head.position.y = at(l)
      head.rotation.x = k === 'sling' ? -0.72 : 0
    }
    both.rotation.y = guest ? 0.35 : k === 'wall' ? 0.35 : 0.55
    both.updateMatrixWorld(true)
    if (guest) box.min.set(-0.55, 0, -0.55), box.max.set(0.55, 1.5, 0.55)
    else box.setFromObject(both, true)
    box.getBoundingSphere(ball)
    const far = (ball.radius * 0.94) / Math.sin((camera.fov * Math.PI) / 360)
    camera.position.set(ball.center.x, ball.center.y + far * 0.34, ball.center.z + far * 0.94)
    camera.lookAt(ball.center)
    const before = renderer.getRenderTarget(),
      shadows = renderer.shadowMap.enabled,
      colour = renderer.getClearColor(new T.Color()),
      alpha = renderer.getClearAlpha(),
      auto = renderer.autoClear
    renderer.setRenderTarget(target)
    renderer.setClearColor(0, 0)
    renderer.autoClear = true
    renderer.shadowMap.enabled = false
    renderer.render(scene, camera)
    renderer.readRenderTargetPixels(target, 0, 0, W, H, raw)
    renderer.shadowMap.enabled = shadows
    renderer.autoClear = auto
    renderer.setClearColor(colour, alpha)
    renderer.setRenderTarget(before)
    const out = ink.createImageData(W, H)
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4,
          j = ((H - 1 - y) * W + x) * 4,
          a = raw[j + 3]
        for (let c = 0; c < 3; c++) out.data[i + c] = a ? guest ? curve((raw[j + c] / a) * 1.2) : Math.min(255, (raw[j + c] * 255) / a) : 0
        out.data[i + 3] = a
      }
    if (guest) both.remove(guest)
    ink.putImageData(out, 0, 0)
    const url = paper.toDataURL('image/png')
    kept.set(name, url)
    return url
  }
}
