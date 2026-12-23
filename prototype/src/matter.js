import * as T from 'three'
import { rng } from './world.js'
import { airHead } from './air.js'

// The same canopy filters the sun on every surface and the shafts in the mist.
function canopy() {
  const s = 512,
    r = rng(5089)
  if (typeof document === 'undefined') return new T.Texture()
  const c = document.createElement('canvas')
  c.width = c.height = s
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, s, s)
  ctx.fillStyle = '#111'
  for (let i = 0; i < 30; i++) {
    const x = r() * s,
      y = r() * s,
      a = r() * 6.28
    for (let j = 0; j < 36; j++) {
      const px = x + (r() + r() - 1) * 87,
        py = y + (r() + r() - 1) * 73
      const w = 4 + r() * 13,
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
export const crown = { value: canopy() }
export const lightHead = `
#ifndef HAS_AIR
#define HAS_AIR
${airHead}
#endif
#ifndef HAS_CROWN
#define HAS_CROWN
uniform sampler2D crown;
vec2 beam(vec3 p){
  vec2 s=air[0].xz/max(air[0].y,.24);
  return (p.xz-s*p.y)/21.+vec2(.11,.23)+.004*vec2(sin(air[0].w*.76+p.z*.35),cos(air[0].w*.54+p.x*.2));
}
float dapple(vec3 p){
  float mask=textureLod(crown,beam(p),1.8).r;
  float leafy=mix(1.,.16+.84*smoothstep(.15,.95,mask),air[9].y);
  float cloud=1.-.45*air[9].x*smoothstep(.35,.75,textureLod(crown,p.xz*.0011+air[0].w*.0016,4.).r);
  return mix(leafy,1.,air[1].w*.6)*cloud;
}
#endif
`
export const swayHead = `
#ifndef HAS_AIR
#define HAS_AIR
${airHead}
#endif
vec2 breeze(vec3 p,float k){
  float t=air[0].w;
  float gust=.55+.45*sin(t*.61-p.z*.043+p.x*.061)*sin(t*.23+p.x*.021);
  float w=sin(p.x*.41+t*1.9+p.z*.27)+.45*sin(t*4.3-p.x*1.1+p.z*.9);
  return air[8].xy*k*(gust*.75+w*.16)*air[8].z;
}
`
const world = `
 vec4 gp=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 gp=instanceMatrix*gp;
 #endif
 vGround=(modelMatrix*gp).xyz;
`
/* kind: solid, leaf, fur. Options:
   sway    height of the plant that bends fully
   veil    dissolve in front of the player
   gloss   strength of the broad highlight
   glow    emissive colour multiplied by the vertex colour
   extra   { vertex, vertexHead, head, color, light } snippets */
export function clothe(material, o = {}) {
  const kind = o.kind || 'solid',
    x = o.extra || {}
  material.customProgramCacheKey = () => JSON.stringify([kind, o.sway, o.veil, o.gloss, o.key, o.clean])
  if (o.clean) material.defines = { ...material.defines, CLEAN: 1 }
  material.onBeforeCompile = (s) => {
    s.uniforms.crown = crown
    Object.assign(s.uniforms, x.uniforms)
    s.vertexShader =
      'varying vec3 vGround;\n' +
      (o.sway || x.sway ? swayHead : '') +
      (x.vertexHead || '') +
      '\n' +
      s.vertexShader
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n' +
            (o.sway
              ? `{
          vec4 q=vec4(transformed,1.);
          #ifdef USE_INSTANCING
          q=instanceMatrix*q;
          float size=length(instanceMatrix[1].xyz);
          #else
          float size=1.;
          #endif
          q=modelMatrix*q;
          float k=clamp(position.y/${o.sway.toFixed(2)},0.,1.3);
          vec2 b=breeze(q.xyz,k*k*${(o.lean ?? 0.12 * o.sway).toFixed(3)});
          vec2 da=q.xz-air[6].xy,db=q.xz-air[6].zw;
          b+=da*max(0.,1.-length(da)/(air[10].x*1.25))*min(k*1.4,.8)/size+db*max(0.,1.-length(db)/(air[10].y*1.25))*min(k*1.4,.8)/size;
          #ifdef USE_INSTANCING
          b=vec2(dot(b,normalize(instanceMatrix[0].xz)),dot(b,normalize(instanceMatrix[2].xz)));
          #endif
          transformed.xz+=b;
        }`
              : '') +
            (x.vertex || ''),
        )
        .replace('#include <project_vertex>', '#include <project_vertex>\n' + world)
    s.fragmentShader =
      'varying vec3 vGround;\n' +
      lightHead +
      (x.head || '') +
      '\n' +
      s.fragmentShader
        .replace(
          '#include <clipping_planes_fragment>',
          '#include <clipping_planes_fragment>\n' +
            (o.veil
              ? `{
          vec3 e=vGround-cameraPosition,f=air[5].xyz+vec3(0.,1.,0.)-cameraPosition;
          float l=length(f),t=dot(e,f)/l;
          float off=length(e-f*(t/l));
          float keep=smoothstep(.55,1.5,length(e))*max(smoothstep(.35,1.6,off-.35*(1.-t/l)),smoothstep(l-1.3,l-.2,t));
          float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          if(keep<grain)discard;
        }`
              : ''),
        )
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + (x.color || ''))
        .replace(
          '#include <normal_fragment_maps>',
          '#include <normal_fragment_maps>\n' + (x.normal || ''),
        )
        .replace(
          '#include <opaque_fragment>',
          `{
      float shade=dapple(vGround);
      vec3 V=normalize(cameraPosition-vGround);
      vec3 N=normalize(transpose(mat3(viewMatrix))*normal);
      vec3 L=air[0].xyz;
      float rim=pow(1.-clamp(dot(V,N),0.,1.),3.);
      outgoingLight=reflectedLight.directDiffuse*shade+reflectedLight.indirectDiffuse+totalEmissiveRadiance;
      vec3 sky=skyColor(reflect(-V,N)*vec3(1.,.6,1.)+vec3(0.,.12,0.));
      ${
        kind === 'leaf'
          ? `float through=pow(clamp(dot(-V,L)*.5+.5,0.,1.),2.2)*(.35+.65*clamp(dot(-N,L),0.,1.));
      outgoingLight+=diffuseColor.rgb*air[1].rgb*shade*through*${((o.through ?? 0.62) * 0.4).toFixed(3)};
      outgoingLight+=sky*rim*.045;`
          : `outgoingLight+=sky*rim*(diffuseColor.rgb*.5+.03)*${(o.rim ?? 0.35).toFixed(2)};`
      }
      ${
        o.gloss
          ? `vec3 H=normalize(L+V);
      float spec=pow(max(0.,dot(N,H)),${(o.sharp ?? 34).toFixed(1)});
      outgoingLight+=air[1].rgb*spec*shade*${o.gloss.toFixed(2)}+sky*(.02+rim*.4)*${o.gloss.toFixed(2)};`
          : ''
      }
      float film=air[4].w*smoothstep(.2,.95,N.y);
      outgoingLight=mix(outgoingLight,outgoingLight*.62+sky*(.05+rim*.5),film*.8);
      ${x.light || ''}
      if(any(isnan(outgoingLight))||any(isinf(outgoingLight)))outgoingLight=diffuseColor.rgb*.2;
     }
     #include <opaque_fragment>`,
        )
  }
  return material
}
export const lambert = (p, o) => clothe(new T.MeshLambertMaterial(p), o)
