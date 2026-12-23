import * as T from 'three'
import { air, airUniform, airHead, setAir, sun } from './air.js'
import { lands, landWeights, weather } from './lands.js'
import { clamp } from './world.js'

const { sin, cos, PI, max, min, hypot, exp } = Math
const color = (h) => new T.Color(h)
// Keys of a day: [time, sun, horizon, zenith, glow, sun strength, sky strength]
const day = [
  [0, 0xffb070, 0xf3c9a0, 0x6f9fc8, 0xff9a4a, 2.5, 0.95],
  [90, 0xffd9a0, 0xe6dcc0, 0x5f9fd4, 0xffb868, 3.5, 1.15],
  [260, 0xffecc8, 0xc9dcde, 0x4a94d8, 0xffd9a0, 4.2, 1.25],
  [430, 0xffe0a8, 0xdcd6bc, 0x5597cf, 0xffc074, 3.9, 1.2],
  [560, 0xffb468, 0xf0c08a, 0x5b86b8, 0xff8f3c, 3.3, 1.05],
  [650, 0xff9a62, 0xd99a7c, 0x4a6496, 0xff7a40, 2.3, 0.9],
  [705, 0x9a86c0, 0x5a5478, 0x1c2850, 0x8a5a70, 1.0, 0.62],
  [735, 0x9ab8ff, 0x1d2f54, 0x070f26, 0x4a6aa8, 1.35, 0.5],
  [1e9, 0x9ab8ff, 0x1a2b50, 0x060d22, 0x42609c, 1.35, 0.5],
].map(([t, a, b, c, d, e, f]) => ({ t, sun: color(a), low: color(b), high: color(c), glow: color(d), power: e, fill: f }))
const out = { sun: color(0), low: color(0), high: color(0), glow: color(0), power: 1, fill: 1 }
const hue = new T.Color(),
  w = new Float64Array(8),
  haze = new T.Color(),
  tmp = new T.Color()

export function makeSky(scene) {
  const light = new T.DirectionalLight(0xffffff, 3),
    fill = new T.HemisphereLight(0xffffff, 0xffffff, 1)
  scene.add(light, light.target, fill)
  scene.fog = new T.Fog(0xffffff, 1, 2)
  const dome = new T.Mesh(
    new T.SphereGeometry(1, 32, 20),
    new T.ShaderMaterial({
      uniforms: { air: airUniform },
      side: T.BackSide,
      depthWrite: false,
      depthTest: true,
      vertexShader: 'varying vec3 v;void main(){v=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader: `varying vec3 v;
      ${airHead}
      float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      float cloud(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n2(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
      void main(){
        vec3 d=normalize(v);
        vec3 c=skyColor(d);
        float night=air[1].w,s=max(0.,dot(d,air[0].xyz));
        // The disc of the sun, then the moon with its seas.
        float disc=smoothstep(.99915,.99945,s);
        vec3 body=mix(air[1].rgb*9.,vec3(1.5,1.6,1.75)*(.72+.4*n2(d.xy*46.+9.)),night);
        c+=body*disc*step(.0,d.y+.05)+air[1].rgb*pow(s,900.)*.6;
        if(night>.02&&d.y>0.){
          vec2 q=d.xz/(d.y+.35)*34.;vec2 i=floor(q),f=fract(q)-.5;
          float k=h2(i);vec2 o=(vec2(h2(i+3.),h2(i+8.))-.5)*.7;
          float tw=.6+.4*sin(air[0].w*(1.5+k*3.)+k*40.);
          c+=vec3(.8,.9,1.2)*smoothstep(.075,.0,length(f-o))*step(.8,k)*tw*night*smoothstep(.02,.3,d.y)*(k*4.-2.9);
          float milky=smoothstep(.45,.9,n2(vec2(d.x*2.-d.z,d.y*3.)*2.))*smoothstep(.5,.0,abs(d.x*.6+d.z*.7-.1));
          c+=vec3(.05,.07,.12)*milky*night*n2(d.xz*30.);
        }
        if(d.y>.012){
          vec2 p=d.xz/(d.y+.12)*1.15+vec2(air[0].w*.006,air[0].w*.0035);
          float m=cloud(p),cover=air[9].x;
          float dens=smoothstep(.62-.32*cover,.98-.3*cover,m);
          float lit=clamp((m-cloud(p+air[0].xz*.22))*3.2+.55,0.,1.);
          vec3 shade=mix(air[2].rgb*.62+air[3].rgb*.22,air[2].rgb*.8+air[1].rgb*.24,lit);
          shade+=air[4].rgb*pow(s,6.)*.55*lit;
          shade=mix(shade,air[2].rgb*.55,cover*.35);
          c=mix(c,shade,dens*.88*smoothstep(.0,.16,d.y));
        }
        gl_FragColor=vec4(c,1.);
      }`,
    }),
  )
  dome.frustumCulled = false
  dome.renderOrder = 1
  scene.add(dome)
  let mist = 0,
    wet = 0,
    rain = 0,
    ready = false,
    shown = -1
  const place = new T.Vector3()
  function update(g, p, clock, dt, o) {
    const time = o.time ?? g.time
    let i = 1
    while (day[i].t < time) i++
    const a = day[i - 1],
      b = day[i],
      f = clamp((time - a.t) / (b.t - a.t), 0, 1)
    for (const k of ['sun', 'low', 'high', 'glow']) out[k].copy(a[k]).lerp(b[k], f)
    out.power = a.power + (b.power - a.power) * f
    out.fill = a.fill + (b.fill - a.fill) * f
    const night = clamp((time - 690) / 45, 0, 1)
    // The sun climbs, crosses and sets. Its steps are small enough to keep shadows still.
    const step = Math.round(time * 1.5) / 1.5
    if (step !== shown) {
      shown = step
      if (time < 712) {
        const u = clamp(step / 712, 0, 1),
          high = 0.27 + 0.72 * sin(PI * (0.06 + u * 0.88)) ** 1.2,
          az = 0.55 + u * 2.35
        sun.set(sin(az) * cos(high), sin(high), -cos(az) * cos(high))
      } else sun.set(0.52, 0.72, -0.46)
      sun.normalize()
    }
    const air0 = weather(g.day, min(time, 720)),
      k = ready ? 1 - exp(-dt * 0.8) : 1
    ready = true
    rain += ((o.rain ?? air0.rain) - rain) * k
    mist += ((o.mist ?? air0.mist) - mist) * k
    wet += ((rain > 0.1 ? 1 : 0) - wet) * (1 - exp(-dt * (rain > 0.1 ? 0.35 : 0.04)))
    const outer = clamp((hypot(p.x, p.z) - 96) / 60, 0, 1)
    landWeights(p.x, p.z, w)
    haze.setRGB(0, 0, 0)
    let sum = 0
    for (let j = 0; j < 8; j++) {
      const v = w[j] * outer
      sum += v
      tmp.set(lands[j].fog)
      haze.r += tmp.r * v
      haze.g += tmp.g * v
      haze.b += tmp.b * v
    }
    const share = Math.min(1, sum)
    if (sum > 0.001) haze.multiplyScalar(1 / sum)
    hue.copy(out.low)
    const l = hue.r * 0.3 + hue.g * 0.6 + hue.b * 0.1
    tmp.copy(haze).multiplyScalar(l / max(0.05, haze.r * 0.3 + haze.g * 0.6 + haze.b * 0.1))
    hue.lerp(tmp, 0.42 * share * (1 - night * 0.6))
    const grey = rain * 0.75 + mist * 0.3
    const dull = (c, v) => c.lerp(tmp.setRGB(l * v, l * v * 1.03, l * v * 1.07), grey * 0.8)
    dull(hue, 0.72)
    dull(out.high, 0.5)
    const force = out.power * (1 - rain * 0.72) * (1 - mist * 0.35)
    const deep = w[5] * outer // The glow wood stays dim even at noon.
    setAir(0, sun.x, sun.y, sun.z, clock)
    setAir(1, out.sun.r * force * (1 - deep * 0.35), out.sun.g * force * (1 - deep * 0.3), out.sun.b * force * (1 - deep * 0.2), night)
    const density = 0.0029 + 0.006 * mist + rain * 0.0025 + night * 0.0008 + deep * 0.0035 - 0.0012 * w[0] * outer + (o.fog || 0)
    setAir(2, hue.r * out.fill * 0.86, hue.g * out.fill * 0.86, hue.b * out.fill * 0.86, density)
    setAir(3, out.high.r, out.high.g, out.high.b, -5 + p.ground * 0.5)
    setAir(4, out.glow.r * (1 - grey), out.glow.g * (1 - grey), out.glow.b * (1 - grey), wet)
    const blow = 0.55 + 0.35 * sin(clock * 0.11) + 0.25 * sin(clock * 0.37) + rain * 0.7
    const turn = 0.7 + 0.5 * sin(clock * 0.021)
    setAir(8, cos(turn), sin(turn), blow, rain)
    setAir(9, clamp(0.36 + 0.2 * sin(g.day * 1.9) + rain * 0.62 + mist * 0.2, 0, 1), o.canopy ?? 1, 0, 0)
    light.color.setRGB(air[4], air[5], air[6])
    light.intensity = 1
    // Snap the shadow map to its own texels so the edges never crawl.
    const half = o.shadow || 26,
      texel = (half * 2) / light.shadow.mapSize.x
    light.target.position.set(p.x + o.dir.x * half * 0.42, p.ground, p.z + o.dir.z * half * 0.42)
    light.target.updateMatrixWorld()
    place.copy(sun).multiplyScalar(70)
    light.position.copy(light.target.position).add(place)
    light.updateMatrixWorld()
    light.shadow.camera.position.copy(light.position)
    light.shadow.camera.lookAt(light.target.position)
    light.shadow.camera.updateMatrixWorld()
    place.set(light.target.position.x, light.target.position.y, light.target.position.z)
    light.target.position.copy(grid(light, place, texel))
    light.position.copy(light.target.position).addScaledVector(sun, 70)
    fill.color.setRGB(
      air[12] * 0.62 + air[8] * 0.42,
      air[13] * 0.62 + air[9] * 0.42,
      air[14] * 0.62 + air[10] * 0.42,
    )
    fill.groundColor.setRGB(air[8] * 0.36 + air[4] * 0.045, air[9] * 0.33 + air[5] * 0.04, air[10] * 0.24 + air[6] * 0.03)
    fill.intensity = 2.5 * (1 + night * 0.7)
    return { night, rain, mist, wet, time }
  }
  const right = new T.Vector3(),
    up = new T.Vector3()
  function grid(l, at, texel) {
    right.setFromMatrixColumn(l.shadow.camera.matrixWorld, 0)
    up.setFromMatrixColumn(l.shadow.camera.matrixWorld, 1)
    const x = at.dot(right),
      y = at.dot(up)
    return at.addScaledVector(right, Math.round(x / texel) * texel - x).addScaledVector(up, Math.round(y / texel) * texel - y)
  }
  return { light, fill, dome, update }
}
