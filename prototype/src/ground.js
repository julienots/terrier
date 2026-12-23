import * as T from 'three'
import { height } from './world.js'
import { cover, make } from './cover.js'
import { layers } from './assets.js'
import { lambert } from './matter.js'
import { worldRadius } from './lands.js'

const size = 48,
  { floor: whole, max, min, hypot, ceil } = Math
const byte = (v) => max(0, min(255, Math.round(v * 255)))
// The scrolling field: 128 metres of ground wrapped around the player, one texel per unit.
const N = 128
class Field {
  constructor() {
    this.heights = new Uint16Array(N * N * 4)
    this.tints = new Uint8Array(N * N * 4)
    const map = (data, type) => {
      const t = new T.DataTexture(data, N, N, T.RGBAFormat, type)
      t.wrapS = t.wrapT = T.RepeatWrapping
      t.minFilter = t.magFilter = T.LinearFilter
      return t
    }
    this.map = map(this.heights, T.HalfFloatType)
    this.tint = map(this.tints, T.UnsignedByteType)
    this.at = new Int32Array(N * N * 2).fill(1 << 28)
    this.o = make()
    this.queue = []
    this.x = this.z = NaN
  }
  texel(x, z) {
    const u = ((x % N) + N) % N,
      v = ((z % N) + N) % N,
      i = v * N + u
    if (this.at[i * 2] === x && this.at[i * 2 + 1] === z) return false
    this.at[i * 2] = x
    this.at[i * 2 + 1] = z
    const h = height(x, z),
      slope = hypot(height(x + 0.8, z) - h, height(x, z + 0.8) - h) / 0.8
    const o = cover(x, z, h, slope, this.o),
      k = i * 4,
      half = T.DataUtils.toHalfFloat
    this.heights[k] = half(h)
    this.heights[k + 1] = half(o.dense)
    this.heights[k + 2] = half(o.tall)
    this.heights[k + 3] = half(o.l + o.d)
    this.tints[k] = byte(o.tint[0])
    this.tints[k + 1] = byte(o.tint[1])
    this.tints[k + 2] = byte(o.tint[2])
    this.tints[k + 3] = byte(o.shade)
    return true
  }
  // Something was built or removed near the stump: those texels must be read again.
  forget(cx, cz, r) {
    for (let i = 0; i < N * N; i++) if (hypot(this.at[i * 2] - cx, this.at[i * 2 + 1] - cz) < r) this.at[i * 2] = 1 << 28
    this.left = true
  }
  update(px, pz, limit) {
    const x = whole(px),
      z = whole(pz)
    if (x !== this.x || z !== this.z || this.left) {
      this.x = x
      this.z = z
      const end = performance.now() + limit
      let changed = false
      this.left = false
      // Rows closest to the fox come first.
      for (let r = 0; r <= 62 && !this.left; r++)
        for (const v of r ? [z - r, z + r] : [z]) {
          for (let u = x - 62; u <= x + 62; u++) if (this.texel(u, v)) changed = true
          if (performance.now() > end) {
            this.left = true
            break
          }
        }
      if (changed) this.map.needsUpdate = this.tint.needsUpdate = true
    }
  }
}
export const field = new Field()

function material(far) {
  const floorMap = layers('ground', true),
    floorN = layers('ground_n', false)
  const clip = { value: new T.Vector4(0, 0, 0, 0) }
  const m = lambert(
    {},
    {
      key: 'ground' + (far ? 'far' : ''),
      rim: 0.12,
      extra: {
        uniforms: { floorMap, floorN, clip },
        vertexHead: 'attribute vec4 blend4;attribute vec4 tint4;varying vec4 vBlend;varying vec4 vTint;\n',
        vertex: 'vBlend=blend4;vTint=tint4;\n',
        head: `
        precision highp sampler2DArray;
        uniform sampler2DArray floorMap,floorN;
        uniform vec4 clip;
        varying vec4 vBlend;varying vec4 vTint;
        vec3 groundN;`,
        color: `
        ${far ? 'if(vGround.x>clip.x&&vGround.x<clip.z&&vGround.z>clip.y&&vGround.z<clip.w)discard;' : ''}
        vec2 uv=vGround.xz*.118;
        float away=length(vGround-cameraPosition);
        float wide=smoothstep(12.,48.,away);
        vec2 dx=dFdx(uv),dy=dFdy(uv);
        float w[5];
        w[1]=vBlend.x;w[2]=vBlend.y;w[3]=vBlend.z;w[4]=vBlend.w;
        w[0]=max(0.,1.-w[1]-w[2]-w[3]-w[4]);
        vec3 mud=vec3(0.),rough=vec3(0.);
        float total=0.;
        for(int i=0;i<5;i++){
          if(w[i]<.03)continue;
          vec3 c=vec3(0.),n=vec3(0.);
          if(wide<.99){c+=textureGrad(floorMap,vec3(uv,float(i)),dx,dy).rgb*(1.-wide);n+=textureGrad(floorN,vec3(uv,float(i)),dx,dy).rgb*(1.-wide);}
          if(wide>.01){vec2 q=uv*.31+vec2(.37,.11)*float(i);c+=textureGrad(floorMap,vec3(q,float(i)),dx*.31,dy*.31).rgb*wide;n+=textureGrad(floorN,vec3(q,float(i)),dx*.31,dy*.31).rgb*wide;}
          float l=dot(c,vec3(.3,.6,.1));
          if(i==0)c=pow(vTint.rgb,vec3(2.2))*(l*3.6+.1);
          // The bright, raised parts of a layer win at the seams.
          float k=w[i]*w[i]*(.12+l*1.7+n.b*.35);
          mud+=c*k;rough+=n*k;total+=k;
        }
        mud/=max(total,.0001);rough/=max(total,.0001);
        groundN=rough;
        float broad=.86+.28*textureLod(crown,vGround.xz*.0135,3.).r;
        diffuseColor.rgb=mud*vTint.a*broad*(.55+.55*rough.b);`,
        normal: `
        vec2 lean=groundN.rg*2.-1.;
        normal=normalize(normal+mat3(viewMatrix)*vec3(lean.x,0.,-lean.y)*${far ? '.25' : '.85'});`,
      },
    },
  )
  m.userData.clip = clip.value
  return m
}
class Lattice {
  // A square of n cells with a skirt that hides the seam between two levels of detail.
  constructor(n) {
    this.n = n
    const w = n + 3,
      idx = []
    for (let v = 0; v < w - 1; v++)
      for (let u = 0; u < w - 1; u++) {
        const a = v * w + u
        idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1)
      }
    this.index = new T.BufferAttribute(new Uint16Array(idx), 1)
    this.free = []
  }
  take() {
    const old = this.free.pop()
    if (old) return old
    const c = (this.n + 3) ** 2,
      g = new T.BufferGeometry()
    g.setIndex(this.index)
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(c * 3), 3))
    g.setAttribute('normal', new T.BufferAttribute(new Int8Array(c * 4), 4, true))
    g.setAttribute('blend4', new T.BufferAttribute(new Uint8Array(c * 4), 4, true))
    g.setAttribute('tint4', new T.BufferAttribute(new Uint8Array(c * 4), 4, true))
    return g
  }
}
const o = make()
function* fill(g, lattice, x0, z0, span) {
  const n = lattice.n,
    step = span / n,
    w = n + 3,
    P = g.attributes.position.array,
    M = g.attributes.normal.array,
    B = g.attributes.blend4.array,
    C = g.attributes.tint4.array
  const grid = new Float32Array((n + 3) * (n + 3))
  for (let v = 0; v < w; v++) {
    for (let u = 0; u < w; u++) grid[v * w + u] = height(x0 + (u - 1) * step, z0 + (v - 1) * step)
    if (v % 4 === 3) yield
  }
  let low = 1e9,
    high = -1e9
  for (let v = 0; v < w; v++) {
    for (let u = 0; u < w; u++) {
      const cu = max(1, min(n + 1, u)),
        cv = max(1, min(n + 1, v)),
        k = v * w + u,
        skirt = cu !== u || cv !== v
      const x = x0 + (cu - 1) * step,
        z = z0 + (cv - 1) * step,
        h = grid[cv * w + cu]
      const dx = (grid[cv * w + cu + 1] - grid[cv * w + cu - 1]) / (2 * step),
        dz = (grid[(cv + 1) * w + cu] - grid[(cv - 1) * w + cu]) / (2 * step)
      const l = 127 / hypot(dx, 1, dz)
      P[k * 3] = x
      P[k * 3 + 1] = h - (skirt ? 0.5 + step * 0.45 : 0)
      P[k * 3 + 2] = z
      M[k * 4] = -dx * l
      M[k * 4 + 1] = l
      M[k * 4 + 2] = -dz * l
      low = min(low, h)
      high = max(high, h)
      cover(x, z, h, hypot(dx, dz), o)
      B[k * 4] = byte(o.s)
      B[k * 4 + 1] = byte(o.l)
      B[k * 4 + 2] = byte(o.d)
      B[k * 4 + 3] = byte(o.r)
      C[k * 4] = byte(o.tint[0])
      C[k * 4 + 1] = byte(o.tint[1])
      C[k * 4 + 2] = byte(o.tint[2])
      C[k * 4 + 3] = byte(o.shade)
    }
    if (v % 2 === 1) yield
  }
  g.boundingSphere = new T.Sphere(new T.Vector3(x0 + span / 2, (low + high) / 2, z0 + span / 2), hypot(span * 0.71, (high - low) / 2 + 1))
  for (const a in g.attributes) g.attributes[a].needsUpdate = true
}
export function makeGround(scene, low) {
  const near = material(false),
    far = material(true)
  const lattices = [new Lattice(low ? 32 : 48), new Lattice(16)]
  const root = new T.Group()
  scene.add(root)
  const chunks = new Map()
  // A coarse mesh of the whole world stands behind the detailed squares.
  const wide = new T.BufferGeometry(),
    n = 116,
    full = (worldRadius + 40) * 2
  const horizon = new T.Mesh(wide, far)
  {
    const l = new Lattice(n),
      g = l.take()
    for (const _ of fill(g, l, -full / 2, -full / 2, full));
    const P = g.attributes.position.array
    for (let i = 1; i < P.length; i += 3) P[i] -= 0.9
    for (const k in g.attributes) wide.setAttribute(k, g.attributes[k])
    wide.setIndex(g.index)
    wide.boundingSphere = g.boundingSphere
    horizon.frustumCulled = false
    root.add(horizon)
  }
  let job = null
  const rings = low ? 1.6 : 2.2
  function level(cu, cv, px, pz) {
    const dx = max(0, Math.abs(px - (cu + 0.5) * size) - size / 2),
      dz = max(0, Math.abs(pz - (cv + 0.5) * size) - size / 2),
      d = hypot(dx, dz)
    return d < size * 0.62 ? 0 : d < size * rings ? 1 : -1
  }
  function update(px, pz, limit = 3) {
    const u0 = whole(px / size),
      v0 = whole(pz / size),
      reach = ceil(rings) + 1
    let best = null,
      bestD = 1e9
    for (let u = u0 - reach; u <= u0 + reach; u++)
      for (let v = v0 - reach; v <= v0 + reach; v++) {
        const l = level(u, v, px, pz)
        if (l < 0) continue
        const key = u + ',' + v,
          c = chunks.get(key)
        if (c && (c.level === l || (c.level === 0 && l === 1 && hypot(px - (u + 0.5) * size, pz - (v + 0.5) * size) < size * 1.6))) continue
        const d = hypot(px - (u + 0.5) * size, pz - (v + 0.5) * size) + (c ? 30 : 0)
        if (d < bestD) ((bestD = d), (best = { key, u, v, level: l }))
      }
    const end = performance.now() + limit
    while (performance.now() < end) {
      if (!job) {
        if (!best) break
        const lattice = lattices[best.level],
          g = lattice.take()
        job = { ...best, g, lattice, run: fill(g, lattice, best.u * size, best.v * size, size) }
        best = null
      }
      if (job.run.next().done) {
        const old = chunks.get(job.key)
        if (old) {
          root.remove(old.mesh)
          lattices[old.level].free.push(old.mesh.geometry)
        }
        const mesh = new T.Mesh(job.g, near)
        mesh.receiveShadow = true
        root.add(mesh)
        chunks.set(job.key, { mesh, level: job.level, u: job.u, v: job.v })
        job = null
      }
    }
    for (const [key, c] of chunks)
      if (hypot(px - (c.u + 0.5) * size, pz - (c.v + 0.5) * size) > size * (rings + 1.9)) {
        root.remove(c.mesh)
        lattices[c.level].free.push(c.mesh.geometry)
        chunks.delete(key)
      }
    // Hide the coarse mesh under the largest full square around the player.
    let r = 0
    square: for (; r <= reach; r++) for (let u = u0 - r; u <= u0 + r; u++) for (let v = v0 - r; v <= v0 + r; v++) if (!chunks.has(u + ',' + v)) break square
    r--
    if (r < 0) far.userData.clip.set(1e6, 1e6, -1e6, -1e6)
    else far.userData.clip.set((u0 - r) * size + 0.4, (v0 - r) * size + 0.4, (u0 + r + 1) * size - 0.4, (v0 + r + 1) * size - 0.4)
    return !!job || !!best
  }
  return { update, settle: (x, z) => { while (update(x, z, 50)); field.update(x, z, 1e9) } }
}
