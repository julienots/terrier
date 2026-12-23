import * as T from 'three'
// One block of light, haze and weather shared by every shader in the garden.
// Three clones plain uniforms for each material but keeps typed arrays by reference.
export const air = new Float32Array(44)
const slot = (i) => i * 4
export const sun = new T.Vector3(0.6, 0.6, -0.5).normalize()
export function setAir(i, x, y, z, w) {
  const k = slot(i)
  air[k] = x
  air[k + 1] = y
  air[k + 2] = z
  if (w !== undefined) air[k + 3] = w
}
/* 0 sun direction, time          1 sun colour, night
   2 horizon colour, haze density 3 zenith colour, haze floor
   4 glow colour, wetness         5 player position, focus depth
   6 feet of both foxes           7 blight centre xz, clean radius, blight strength
   8 wind xz, gust, rain          9 cloud cover, canopy cover, lightning, ink
   10 tread radius A, B, clip near plants, unused */
export const airHead = `
uniform vec4 air[11];
vec3 skyColor(vec3 d){
  float up=clamp(d.y,0.,1.);
  vec3 c=mix(air[2].rgb,air[3].rgb,1.-pow(1.-up,3.2));
  float s=max(0.,dot(d,air[0].xyz));
  c+=air[4].rgb*(pow(s,5.)*.34+pow(s,42.)*.42);
  return c;
}
float luma(vec3 c){return dot(c,vec3(.25,.65,.1));}
vec3 throughAir(vec3 col,vec3 w,vec3 eye){
  float len=length(w);
  vec3 d=w/max(len,.001);
  #ifndef CLEAN
  if(air[7].w>.001){
    vec2 q=eye.xz+w.xz-air[7].xy;
    float edge=length(q)+3.*sin(q.x*.31+q.y*.17)+2.*sin(q.y*.43);
    float sick=air[7].w*smoothstep(air[7].z-9.,air[7].z+3.,edge);
    float l=luma(col);
    col=mix(col,vec3(l*.84+.004,l*.80+.004,l*.82+.007),sick*.72);
    float ring=smoothstep(8.,0.,abs(edge-air[7].z))*step(1.,air[7].z);
    col+=vec3(1.,.78,.32)*ring*ring*(.25+l*2.);
  }
  #endif
  // Mist lies in the hollows and thins out above the canopy.
  float base=air[3].w;
  float a=(eye.y-base)*.055,b=(eye.y+w.y-base)*.055;
  float thin=abs(b-a)<.001?exp(-max(a,0.)):(exp(-max(a,0.))-exp(-max(b,0.)))/(max(b,0.)-max(a,0.)+.0001);
  float f=len*air[2].w;
  float fog=1.-exp(-(f*f*.55+f*.45)*clamp(thin,.12,1.6));
  vec3 veil=skyColor(normalize(vec3(d.x,max(d.y,0.)*.35+.02,d.z)));
  return mix(col,veil,clamp(fog,0.,1.));
}
`
T.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vAir;\n#endif\n'
T.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvAir=mvPosition.xyz;\n#endif\n'
T.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\nvarying vec3 vAir;\n#ifndef HAS_AIR\n#define HAS_AIR\n' + airHead + '\n#endif\n#endif\n'
T.ShaderChunk.fog_fragment = '#ifdef USE_FOG\ngl_FragColor.rgb=throughAir(gl_FragColor.rgb,transpose(mat3(viewMatrix))*vAir,cameraPosition);\n#endif\n'
for (const name of ['basic', 'lambert', 'phong', 'standard', 'physical', 'points', 'sprite', 'toon', 'matcap'])
  if (T.ShaderLib[name]) T.ShaderLib[name].uniforms.air = { value: air }
export const airUniform = { value: air }
