import * as T from 'three'
import { unzlibSync } from 'three/examples/jsm/libs/fflate.module.js'
import scanInfo from '../assets/scans.json'
import scanData from '../assets/scans.bin'
import beastInfo from '../assets/beasts.json'
import beastData from '../assets/beasts.bin'
import files from 'textures:all'

// Every model is stored as small integers and expanded by the graphics chip.
let scanBytes, beastBytes
const view = (bytes, Kind, [at, n]) => new Kind(bytes.buffer, bytes.byteOffset + at, n)
const geometries = new Map()
export function scan(name) {
  if (geometries.has(name)) return geometries.get(name)
  scanBytes ??= unzlibSync(scanData)
  const e = scanInfo[name],
    g = new T.BufferGeometry()
  const p = view(scanBytes, Int16Array, e.p),
    uv = view(scanBytes, Uint16Array, e.t)
  const at = new Float32Array(p.length),
    st = new Float32Array(uv.length)
  for (let i = 0; i < p.length; i++) at[i] = (p[i] / 32767) * e.s
  for (let i = 0; i < uv.length; i++) st[i] = (uv[i] / 65535) * e.uv[1] + e.uv[0]
  // The teapot was scanned with its lid held up: put it back on.
  if (name === 'tea') for (let i = 1; i < at.length; i += 3) if (at[i] > 8.2) at[i] -= 4.35
  g.setAttribute('position', new T.BufferAttribute(at, 3))
  g.setAttribute('normal', new T.BufferAttribute(view(scanBytes, Int8Array, e.nr), 3, true))
  g.setAttribute('uv', new T.BufferAttribute(st, 2))
  g.setIndex(new T.BufferAttribute(view(scanBytes, Uint16Array, e.i), 1))
  g.userData = e
  g.computeBoundingSphere()
  geometries.set(name, g)
  return g
}
export const scans = scanInfo
export function beast(name) {
  beastBytes ??= unzlibSync(beastData)
  const e = beastInfo[name],
    g = new T.BufferGeometry()
  const p = view(beastBytes, Int16Array, e.p),
    at = new Float32Array(p.length)
  for (let i = 0; i < p.length; i++) at[i] = (p[i] / 32767) * e.s
  g.setAttribute('position', new T.BufferAttribute(at, 3))
  g.setAttribute('normal', new T.BufferAttribute(view(beastBytes, Int8Array, e.nr), 3, true))
  g.setAttribute('coat', new T.BufferAttribute(view(beastBytes, Uint8Array, e.c), 4, true))
  g.setAttribute('comb', new T.BufferAttribute(view(beastBytes, Int8Array, e.d), 3, true))
  g.setAttribute('skinIndex', new T.BufferAttribute(view(beastBytes, Uint8Array, e.b), 4))
  g.setAttribute('skinWeight', new T.BufferAttribute(view(beastBytes, Uint8Array, e.w), 4, true))
  g.setIndex(new T.BufferAttribute(view(beastBytes, Uint16Array, e.i), 1))
  g.userData = e
  g.computeBoundingSphere()
  return g
}
export const bonesOf = (name) => beastInfo[name].bones

/* Textures are decoded in the background. The loading screen follows this count. */
const pending = new Map()
export const progress = { asked: 0, done: 0 }
const images = new Map()
export function image(name) {
  if (images.has(name)) return images.get(name)
  progress.asked++
  const p = new Promise((yes, no) => {
    const el = new Image()
    el.onload = () => {
      progress.done++
      yes(el)
    }
    el.onerror = () => no(new Error('texture ' + name))
    el.src = files[name]
  })
  images.set(name, p)
  return p
}
export function texture(name, color = true, repeat = true) {
  const key = name + color
  if (pending.has(key)) return pending.get(key)
  const t = new T.Texture()
  t.flipY = false
  t.wrapS = t.wrapT = repeat ? T.RepeatWrapping : T.ClampToEdgeWrapping
  t.anisotropy = 4
  if (color) t.colorSpace = T.SRGBColorSpace
  image(name).then((el) => {
    t.image = el
    t.needsUpdate = true
  })
  pending.set(key, t)
  return t
}
// The five ground layers live in one array texture: one sampler, no seams.
export function layers(name, color) {
  const t = new T.DataArrayTexture(new Uint8Array(4 * 5), 1, 1, 5)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.minFilter = T.LinearMipmapLinearFilter
  t.magFilter = T.LinearFilter
  t.generateMipmaps = true
  t.anisotropy = 4
  if (color) t.colorSpace = T.SRGBColorSpace
  const box = { value: t }
  image(name).then((el) => {
    const c = document.createElement('canvas')
    c.width = el.width
    c.height = el.height
    const x = c.getContext('2d', { willReadFrequently: true })
    x.drawImage(el, 0, 0)
    const s = el.width
    const full = new T.DataArrayTexture(new Uint8Array(x.getImageData(0, 0, s, s * 5).data.buffer), s, s, 5)
    for (const k of ['wrapS', 'wrapT', 'minFilter', 'magFilter', 'generateMipmaps', 'anisotropy', 'colorSpace']) full[k] = t[k]
    full.needsUpdate = true
    box.value = full
  })
  return box
}
export const ready = async () => {
  while (progress.done < progress.asked) await Promise.all(images.values())
}
