import * as T from 'three'
import { airUniform, airHead } from './air.js'
import { floor, waterLevel } from './world.js'
const { random, max, min, sin, cos, PI } = Math

const pointHead = `uniform vec4 air[11];uniform float high;`
// Short-lived grains: sparks, dust, splashes, torn leaves.
class Cloud {
  constructor(scene, n, additive) {
    this.n = n
    this.k = 0
    this.live = 0
    this.at = new Float32Array(n * 3)
    this.look = new Float32Array(n * 4)
    this.data = Array.from({ length: n }, () => ({ life: 0 }))
    const g = (this.g = new T.BufferGeometry())
    g.setAttribute('position', new T.BufferAttribute(this.at, 3))
    g.setAttribute('look', new T.BufferAttribute(this.look, 4))
    this.high = { value: 800 }
    this.mesh = new T.Points(
      g,
      new T.ShaderMaterial({
        uniforms: { air: airUniform, high: this.high },
        transparent: true,
        depthWrite: false,
        blending: additive ? T.AdditiveBlending : T.NormalBlending,
        vertexShader: `${pointHead}attribute vec4 look;varying vec4 c;varying float s;
        void main(){c=vec4(fract(look.x)*2.,fract(look.y)*2.,fract(look.z)*2.,floor(look.x)/255.);vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;s=look.w;gl_PointSize=min(180.,look.w*high/max(.3,-p.z));}`,
        fragmentShader: `${airHead}varying vec4 c;varying float s;
        void main(){vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p);if(d>1.)discard;float f=1.-d;
        ${
          additive
            ? 'gl_FragColor=vec4(c.rgb*(f*f*1.4+pow(f,8.)*2.4)*c.a,1.);'
            : 'vec3 l=air[1].rgb*.22+skyColor(vec3(0.,1.,0.))*.5;gl_FragColor=vec4(c.rgb*l,f*f*(.55+.45*sin(gl_PointCoord.x*7.+s*90.)*sin(gl_PointCoord.y*6.+s*50.))*c.a);'
        }}`,
      }),
    )
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 7
    scene.add(this.mesh)
  }
  add(x, y, z, vx, vy, vz, life, size, colour, o = {}) {
    const d = this.data[this.k]
    Object.assign(d, { x, y, z, vx, vy, vz, life, full: life, size, r: ((colour >> 16) & 255) / 255, g: ((colour >> 8) & 255) / 255, b: (colour & 255) / 255, pull: o.pull ?? 6, drag: o.drag ?? 1.5, a: o.a ?? 1, grow: o.grow ?? 0, home: o.home || null, land: o.land })
    this.k = (this.k + 1) % this.n
  }
  update(dt) {
    let live = 0
    for (let i = 0; i < this.n; i++) {
      const d = this.data[i],
        k = i * 4
      if (d.life <= 0) {
        this.look[k + 3] = 0
        this.at[i * 3 + 1] = -999
        continue
      }
      live++
      d.life -= dt
      const f = Math.exp(-d.drag * dt)
      if (d.home) {
        const h = d.home(),
          u = 1 - d.life / d.full
        d.vx += (h.x - d.x) * dt * 60 * u
        d.vy += (h.y - d.y) * dt * 60 * u
        d.vz += (h.z - d.z) * dt * 60 * u
      }
      d.vx *= f
      d.vz *= f
      d.vy = d.vy * f - d.pull * dt
      d.x += d.vx * dt
      d.y += d.vy * dt
      d.z += d.vz * dt
      if (d.land !== undefined && d.y < d.land) ((d.y = d.land), (d.vy *= -0.3), (d.vx *= 0.6), (d.vz *= 0.6))
      const t = max(0, d.life / d.full)
      this.at[i * 3] = d.x
      this.at[i * 3 + 1] = d.y
      this.at[i * 3 + 2] = d.z
      this.look[k] = Math.floor(255 * min(1, t * 3) * d.a) + min(0.499, d.r * 0.499)
      this.look[k + 1] = min(0.499, d.g * 0.499)
      this.look[k + 2] = min(0.499, d.b * 0.499)
      this.look[k + 3] = d.size * (1 + d.grow * (1 - t)) * (d.grow ? 1 : 0.35 + 0.65 * t)
    }
    this.mesh.visible = live > 0
    if (live) this.g.attributes.position.needsUpdate = this.g.attributes.look.needsUpdate = true
  }
}
/* Pollen by day, fireflies by night, falling leaves everywhere: the swarm is a
   box of points that wraps around the player and lives on the graphics chip. */
function swarm(scene, n, high) {
  const seed = new Float32Array(n * 4)
  for (let i = 0; i < seed.length; i++) seed[i] = random()
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3))
  g.setAttribute('seed', new T.BufferAttribute(seed, 4))
  const mood = { value: new T.Vector4(0, 0, 0, 0) }
  const m = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms: { air: airUniform, high, mood },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `${pointHead}uniform vec4 mood;attribute vec4 seed;varying vec3 c;
      void main(){float t=air[0].w;vec3 b=vec3(46.,11.,46.);
      vec3 p=seed.xyz*b+vec3(air[8].x,0.,air[8].y)*t*(.35+seed.w*.4)*air[8].z+vec3(sin(t*.5+seed.w*50.),sin(t*.37+seed.x*60.)*.8,cos(t*.43+seed.z*50.))*1.1;
      vec3 o=vec3(air[5].x,air[5].y+3.6,air[5].z);
      p=p-b*floor((p-o)/b+.5);
      float fly=step(seed.w,.24+mood.x*.5);
      float blink=pow(.5+.5*sin(t*(1.+seed.x*1.6)+seed.y*40.),3.);
      vec3 day=air[1].rgb*vec3(1.,.86,.5)*.085;
      vec3 bug=mix(vec3(.75,1.5,.25),vec3(.25,1.2,1.7),mood.x)*blink*2.2;
      float night=max(air[1].w,mood.x*.8);
      c=mix(day,bug*fly,night)*(1.-air[8].w)*mood.y;
      vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
      c*=smoothstep(.6,2.5,-v.z)*smoothstep(26.,14.,-v.z);
      gl_PointSize=mix(.035,.16,night*fly)*(.6+seed.y)*high/max(.4,-v.z);}`,
      fragmentShader: 'varying vec3 c;void main(){vec2 p=gl_PointCoord*2.-1.;float f=max(0.,1.-dot(p,p));gl_FragColor=vec4(c*(f*f+pow(f,10.)*2.),1.);}',
    }),
  )
  m.frustumCulled = false
  m.renderOrder = 7
  scene.add(m)
  return mood
}
function leaves(scene, n) {
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([0, 0, -1, 0.42, 0.06, -0.1, 0, 0.1, 0.1, -0.42, 0.06, -0.1, 0, 0, 1], 3))
  g.setIndex([0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 3])
  const seed = new Float32Array(n * 4)
  for (let i = 0; i < seed.length; i++) seed[i] = random()
  g.setAttribute('seed', new T.InstancedBufferAttribute(seed, 4))
  const hue = { value: new T.Vector4(1, 0.6, 0.2, 1) }
  const m = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms: { air: airUniform, hue },
      side: T.DoubleSide,
      vertexShader: `uniform vec4 air[11];uniform vec4 hue;attribute vec4 seed;varying vec3 c;varying vec3 w;
      void main(){float t=air[0].w;vec3 b=vec3(44.,15.,44.);
      vec3 p=seed.xyz*b+vec3(air[8].x*air[8].z*1.7*t,-t*(.7+seed.w*.55),air[8].y*air[8].z*1.7*t)+vec3(sin(t*1.1+seed.w*40.),0.,cos(t*.9+seed.x*40.))*1.2;
      vec3 o=vec3(air[5].x,air[5].y+7.,air[5].z);p=p-b*floor((p-o)/b+.5);
      float a=t*(1.4+seed.x*2.)+seed.y*30.,e=t*(1.+seed.z*2.3)+seed.w*30.;
      float grow=step(seed.w,hue.w)*smoothstep(-.3,1.2,p.y-air[5].y)*smoothstep(14.,10.,p.y-air[5].y);
      vec3 q=position*(.13+.09*seed.y)*grow;
      q.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*q.yz;q.xz=mat2(cos(e),sin(e),-sin(e),cos(e))*q.xz;
      w=p+q;c=hue.rgb*(.55+.8*seed.x)*(air[1].rgb*.2*(.6+.6*abs(sin(a)))+air[2].rgb*.35);
      gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: `${airHead}varying vec3 c;varying vec3 w;void main(){gl_FragColor=vec4(throughAir(c,w-cameraPosition,cameraPosition),1.);}`,
    }),
  )
  m.frustumCulled = false
  scene.add(m)
  return hue
}
function rainfall(scene, n) {
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3))
  g.setIndex([0, 1, 2, 2, 1, 3])
  const seed = new Float32Array(n * 4)
  for (let i = 0; i < seed.length; i++) seed[i] = random()
  g.setAttribute('seed', new T.InstancedBufferAttribute(seed, 4))
  const m = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms: { air: airUniform },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `uniform vec4 air[11];attribute vec4 seed;varying float a;
      void main(){float t=air[0].w;vec3 b=vec3(26.,15.,26.);vec3 v=vec3(air[8].x*3.,-19.-seed.w*5.,air[8].y*3.);
      vec3 p=seed.xyz*b+v*t;p=p-b*floor((p-cameraPosition)/b+.5);
      vec3 s=normalize(cross(v,p-cameraPosition));
      p+=s*position.x*max(.011,length(p-cameraPosition)*.0016)-v*.044*position.y;a=air[8].w*step(seed.w,air[8].w)*(1.-position.y);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `${airHead}varying float a;void main(){gl_FragColor=vec4(air[2].rgb*1.35+air[1].rgb*.12+vec3(.03,.04,.055),min(.8,a*.62));}`,
    }),
  )
  m.frustumCulled = false
  m.renderOrder = 8
  scene.add(m)
  return m
}
export function makeFx(scene, low) {
  let splash = 0
  const sparks = new Cloud(scene, low ? 240 : 420, true),
    dust = new Cloud(scene, low ? 140 : 260, false),
    mood = swarm(scene, low ? 380 : 800, sparks.high),
    leaf = leaves(scene, low ? 46 : 90),
    rain = rainfall(scene, low ? 500 : 1100)
  const spray = (cloud, n, x, y, z, o) => {
    for (let i = 0; i < n; i++) {
      const a = random() * 2 * PI,
        r = o.wide * Math.sqrt(random()),
        v = o.speed * (0.4 + 0.6 * random())
      cloud.add(x + r * sin(a), y + random() * (o.tall || 0.1), z + r * cos(a), sin(a) * v + (o.vx || 0), o.up * (0.5 + 0.5 * random()), cos(a) * v + (o.vz || 0), o.life * (0.6 + 0.4 * random()), o.size * (0.6 + 0.7 * random()), Array.isArray(o.colour) ? o.colour[(random() * o.colour.length) | 0] : o.colour, o)
    }
  }
  return {
    mood,
    leaf,
    sparks,
    dust,
    resize: (h, fov) => (dust.high.value = sparks.high.value = h / Math.tan((fov * PI) / 360) / 2),
    step(x, z, y, kind, force = 1) {
      if (kind === 'water') spray(sparks, 5, x, y + 0.1, z, { wide: 0.2, speed: 1.4, up: 3 * force, life: 0.5, size: 0.055, colour: 0x9fc8d8, pull: 10, a: 0.35 })
      else spray(dust, (3 * force) | 0, x, y + 0.05, z, { wide: 0.12, speed: 0.6 * force, up: 0.9, life: 0.55, size: 0.17, colour: kind === 'sand' ? 0xd8b878 : kind === 'grass' ? 0x8a9a50 : 0x9a7a54, pull: 0.4, drag: 3, a: 0.3, grow: 1.6 })
    },
    hit(x, y, z, warm = true) {
      spray(sparks, 14, x, y, z, { wide: 0.2, speed: 6, up: 4, life: 0.42, size: 0.1, colour: warm ? [0xffd27a, 0xff8a3a, 0xfff0c0] : [0xbfe8ff, 0xffffff], pull: 12 })
      sparks.add(x, y, z, 0, 0, 0, 0.13, 1.7, warm ? 0xffb060 : 0x9fd8ff, { pull: 0, grow: 0.6, a: 0.6 })
      spray(dust, 5, x, y, z, { wide: 0.2, speed: 2.6, up: 2, life: 0.6, size: 0.12, colour: 0x3a2320, pull: 9 })
    },
    burst(x, y, z, n = 26) {
      spray(sparks, n, x, y, z, { wide: 0.5, tall: 0.6, speed: 3.4, up: 4.6, life: 1.1, size: 0.13, colour: [0xffa040, 0xffd890, 0xff5a20], pull: 3 })
      spray(dust, n * 0.6, x, y, z, { wide: 0.5, tall: 0.5, speed: 2.4, up: 2.6, life: 1.2, size: 0.4, colour: [0x3a2524, 0x57363a], pull: 0.8, drag: 2.4, a: 0.5, grow: 1.4 })
    },
    bloomOut(x, y, z, r) {
      for (let i = 0; i < 7; i++) {
        const a = random() * 6.28
        sparks.add(x + sin(a) * r, y + random() * 2, z + cos(a) * r, sin(a) * 2, 1.4 + random() * 2, cos(a) * 2, 1.6, 0.2, [0xffd870, 0xfff2c0, 0xb8f090][i % 3], { pull: -0.3, drag: 0.8 })
      }
    },
    gather(x, y, z, home, colour = 0xffd870, n = 9) {
      for (let i = 0; i < n; i++) sparks.add(x, y, z, (random() - 0.5) * 6, 2 + random() * 3, (random() - 0.5) * 6, 0.55 + random() * 0.25, 0.14, colour, { pull: 0, drag: 3, home })
    },
    dustRing(x, z, r, n = 18, colour = 0x9a8060) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.28,
          X = x + sin(a) * r,
          Z = z + cos(a) * r
        dust.add(X, floor(X, Z) + 0.2, Z, sin(a) * 3.4, 0.9, cos(a) * 3.4, 0.9, 0.5, colour, { pull: 0.2, drag: 2.6, a: 0.42, grow: 1.6 })
      }
    },
    embers(x, y, z) {
      sparks.add(x + (random() - 0.5), y, z + (random() - 0.5), (random() - 0.5) * 0.6, 1.2 + random(), (random() - 0.5) * 0.6, 1.7, 0.07, 0xff9a40, { pull: -0.2, drag: 0.5 })
    },
    update(dt, wet) {
      rain.visible = wet > 0.02
      // Drops burst on the ground around the fox.
      const at = airUniform.value
      splash += wet > 0.1 ? min(dt, 0.05) * 70 * wet : 0
      for (; splash > 1; splash--) {
        const a = random() * 6.283,
          r = 1 + Math.sqrt(random()) * 13,
          X = at[20] + sin(a) * r,
          Z = at[22] + cos(a) * r,
          Y = Math.max(floor(X, Z), waterLevel) + 0.06
        for (let i = 0; i < 2; i++) dust.add(X, Y, Z, (random() - 0.5) * 1.1, 1 + random() * 1.1, (random() - 0.5) * 1.1, 0.26, 0.07, 0xc4d4e2, { pull: 9, drag: 0.4, a: 0.7 })
      }
      sparks.update(dt)
      dust.update(dt)
    },
  }
}
