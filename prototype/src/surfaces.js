import * as T from 'three'
import { rng } from './world.js'
import leaves from '../textures/leafy_grass_diff.webp'
import leafNormal from '../textures/leafy_grass_nor_gl.webp'
import earth from '../textures/forest_ground_06_diff.webp'
import earthNormal from '../textures/forest_ground_06_nor_gl.webp'
import oak from '../textures/bark_brown_02_diff.webp'
import oakNormal from '../textures/bark_brown_02_nor_gl.webp'

// The same projected canopy filters both the sunlight on surfaces and the shafts in the mist.
function canopy() {
  const c = document.createElement('canvas'),
    s = 512,
    r = rng(5089)
  c.width = c.height = s
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, s, s)
  ctx.fillStyle = '#111'
  for (let i = 0; i < 36; i++) {
    const x = r() * s,
      y = r() * s,
      a = r() * 6.28
    for (let j = 0; j < 40; j++) {
      const px = x + (r() + r() - 1) * 87,
        py = y + (r() + r() - 1) * 73
      const w = 4 + r() * 14,
        h = w * (0.28 + r() * 0.6),
        angle = a + r() * 3.8
      ctx.globalAlpha = 0.25 + 0.68 * r()
      for (let u = -s; u <= s; u += s)
        for (let v = -s; v <= s; v += s) {
          ctx.beginPath()
          ctx.ellipse(px + u, py + v, w, h, angle, 0, Math.PI * 2)
          ctx.fill()
        }
    }
  }
  const tex = new T.CanvasTexture(c)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  return tex
}

const load = new T.TextureLoader()
function photo(url, color = false) {
  const tex = load.load(url)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.anisotropy = 2
  if (color) tex.colorSpace = T.SRGBColorSpace
  return { value: tex }
}
const common = { forestTime: { value: 0 }, darkness: { value: 0 }, crown: { value: canopy() } }
const maps = {
  bark: photo(oak, true),
  barkN: photo(oakNormal),
  soil: photo(earth, true),
  soilN: photo(earthNormal),
  green: photo(leaves, true),
  greenN: photo(leafNormal),
}
export const sunProject = `vec2 beam(vec3 p){
 return (p.xz+vec2(.88,-.73)*p.y)/18.+vec2(.11,.23)+.004*vec2(sin(forestTime*.76+p.z*.55),cos(forestTime*.54+p.x*.2));
}`
export { common }
const surfaceUV = `
 varying vec3 vGardenWorld;
 varying vec3 vGardenLocal;
 varying vec3 vOutdoorN;
`
const lighting = `
 uniform float forestTime,darkness;
 uniform sampler2D crown;
 ${sunProject}
 float mottling(vec3 pos){
  vec2 q=beam(pos);
  float mask=textureLod(crown,q,2.1).r;
  return mix(.15+.85*smoothstep(.15,.95,mask),1.,darkness);
 }
`
const terrain = `
 uniform sampler2D soil,soilN,green,greenN;
`
const terrainColor = `
 vec2 dirtUV=vGardenWorld.xz*vec2(.073,-.073);
 vec2 leafUV=vGardenWorld.xz*vec2(.055,-.055);
 vec3 dirt=texture2D(soil,dirtUV).rgb;
 vec3 grass=texture2D(green,leafUV).rgb;
 float mixGround=smoothstep(.17,.82,vColor.g+(grass.g-grass.r)*.88-1.6*(dirt.r-.105));
 vec3 grassTint=mix(vec3(.48,.97,.28),vec3(.21,.56,.14),.5+.45*sin(vGardenWorld.x*.48+vGardenWorld.z*.36));
 vec3 dry=mix(vec3(2.35,1.98,1.56),vec3(1.,.79,.65),.5+.45*cos(vGardenWorld.x*.45));
 diffuseColor.rgb=mix(dry*dirt*1.52,grassTint*grass*1.8,mixGround)*vColor.r;
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.7,.69,.32),vColor.b*mixGround);
`
const soilRelief = `
 vec3 bump=mix(texture2D(soilN,dirtUV).xyz,texture2D(greenN,leafUV).xyz,mixGround)*2.-1.;
 normal=normalize(normal+mat3(viewMatrix)*vec3(bump.x,0.,-bump.y)*.87);
`
const barkColor = `
 vec3 n=normalize(vOutdoorN);
 vec2 texX=vGardenLocal.zy*vec2(-.155,.145);
 vec2 texZ=vGardenLocal.xy*vec2(.155,.145);
 float w=smoothstep(.26,.86,abs(n.x));
 vec3 board=mix(texture2D(bark,texZ).rgb,texture2D(bark,texX).rgb,w);
 float woodMask=step(vColor.g*.85,vColor.r)*step(vColor.b*1.6,vColor.r)*(1.-step(.95,vColor.r));
 float moss=step(vColor.r*1.07,vColor.g);
 float gilt=step(.93,vColor.r)*step(.34,vColor.g);
 vec3 planks=diffuseColor.rgb;
 diffuseColor.rgb*=mix(vec3(1.),.14+board*5.45,woodMask);
 diffuseColor.rgb*=mix(1.,.48+board.r*2.9,moss);
 diffuseColor.rgb*=.72+.28*smoothstep(-.4,.85,n.y);
 totalEmissiveRadiance+=gilt*planks*vec3(1.,.83,.56)*(.82+darkness*.82);
`
const woodRelief = `
 vec3 reliefX=texture2D(barkN,texX).rgb*2.-1.;
 vec3 reliefZ=texture2D(barkN,texZ).rgb*2.-1.;
 normal=normalize(normal+mat3(viewMatrix)*mix(vec3(reliefZ.xy,0.),vec3(0.,reliefX.y,-reliefX.x),w)*.76*(woodMask+moss));
`
const backlight = `
 vec3 V=normalize(vViewPosition);
 float rim=pow(1.-clamp(dot(V,normal),0.,1.),3.);
 float lightEdge=max(dot(normal,directionalLights[0].direction)*.45+.53,0.);
 float filterSun=mottling(vGardenWorld);

 vec3 wax=vec3(1.,.77,.33)*(1.-darkness)+vec3(.11,.38,.72)*darkness;
`

// Extend Three's lighting pass so objects still cast shadows, take lantern light and share the fog.
export function finish(material, kind) {
  const before = material.onBeforeCompile
  material.customProgramCacheKey = () => 'outdoor-' + kind
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer)
    Object.assign(shader.uniforms, common, maps)
    shader.vertexShader =
      surfaceUV +
      '\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
     #include <project_vertex>
     vGardenWorld=(modelMatrix*vec4(transformed,1.)).xyz;
     vGardenLocal=position;
     vOutdoorN=mat3(modelMatrix)*normal;
   `,
      )
    const ground = kind === 'earth',
      wood = kind === 'wood',
      foliage = kind === 'plant',
      fur = kind === 'fur'
    const define = ground ? terrain : wood ? 'uniform sampler2D bark,barkN;' : ''
    shader.fragmentShader =
      surfaceUV +
      lighting +
      define +
      '\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          '#include <color_fragment>\n' + (ground ? terrainColor : wood ? barkColor : ''),
        )
        .replace(
          '#include <normal_fragment_maps>',
          '#include <normal_fragment_maps>\n' +
            (ground ? soilRelief : wood ? woodRelief : fur ? 'if(!gl_FrontFacing)normal=-normal;' : ''),
        )
        .replace(
          '#include <opaque_fragment>',
          backlight +
            `
     outgoingLight=mix(reflectedLight.indirectDiffuse*.74+totalEmissiveRadiance,outgoingLight,${fur ? '.62+.38*filterSun' : 'filterSun'});
     ${
       foliage
         ? `
     float through=max(dot(-normal,directionalLights[0].direction),0.);
     outgoingLight+=wax*diffuseColor.rgb*filterSun*(.085+through*.59+rim*.36);
     `
         : ''
     }
     ${
       fur
         ? `
     outgoingLight+=wax*rim*(.026+lightEdge*lightEdge*.83)*(.07+diffuseColor.rgb);
     // A broad sky reflection shapes the fur even when the sun is behind it.
     float fill = smoothstep(-.43,1.,dot(normal,normalize(vec3(-.84,.93,.6))));
     outgoingLight*=.73+.36*fill;
     outgoingLight+=diffuseColor.rgb*(vec3(.09,.076,.057)+fill*vec3(.58,.47,.36))*(1.-darkness*.59);
     float sheen=pow(max(0.,dot(normal,normalize(vec3(.71,.61,.32)))),6.);
     outgoingLight+=vec3(.23,.135,.041)*sheen*(1.-darkness*.76);
     `
         : ''
     }
     #include <opaque_fragment>
    `,
        )
  }
  return material
}
export function outdoors(kind) {
  return finish(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), kind)
}
