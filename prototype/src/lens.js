import * as T from 'three'
import { common, sunProject } from './surfaces.js'

// A short, depth-aware lens pass. Keep the action in focus and sample the distant
// background separately to avoid colour spilling over the silhouette of the fox.
export function lens(renderer, scene, camera) {
  const target = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
    colorSpace: T.SRGBColorSpace,
    samples: 0,
  })
  const pass = new T.Scene(),
    flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const uniforms = {
    ...common,
    frame: { value: target.texture },
    zbuffer: { value: target.depthTexture },
    pixel: { value: new T.Vector2() },
    bounds: { value: new T.Vector2(camera.near, camera.far) },
    eye: { value: camera.position },
    rayBasis: { value: new T.Matrix4() },
    focus: { value: 5.7 },
    aperture: { value: 1 },
  }
  function buildMaterial(taps, haze) {
    return new T.ShaderMaterial({
      defines: { LENS_TAPS: taps, MIST_TAPS: haze },
      depthWrite: false,
      depthTest: false,
      uniforms,
      vertexShader: `
     varying vec2 uv0;
     void main(){ uv0=uv; gl_Position=vec4(position.xy,0.,1.); }
   `,
      fragmentShader: `
   varying vec2 uv0;
   uniform sampler2D frame,zbuffer,crown;
   uniform mat4 rayBasis;
   uniform vec3 eye;
   uniform vec2 pixel,bounds;
   uniform float focus,aperture,forestTime,darkness;
   ${sunProject}
   float distanceAt(vec2 uv){
     return bounds.x*bounds.y/mix(bounds.y,bounds.x,texture2D(zbuffer,uv).r);
   }
   void main(){
     float d=distanceAt(uv0);
     float rel=(d-focus)/max(.2,d);
     float coc=smoothstep(.28,.92,abs(rel));
     float radius=(.81+aperture*coc*min(6.6,.0054/pixel.y));
     vec3 original=texture2D(frame,uv0).rgb;
     vec3 rgb=original*2.;
     float weight=2.,occlusion=0.;
     vec2 spoke=vec2(1.,0.);
     mat2 rot=mat2(-.73737,.67549,-.67549,-.73737);
     for(int i=0;i<LENS_TAPS;i++){
        spoke=rot*spoke;
        float t=(float(i)+.5)/float(LENS_TAPS);
        vec2 q=uv0+spoke*sqrt(t)*radius*pixel;
        float z=distanceAt(q);
        vec3 sampleColor=texture2D(frame,q).rgb;
        float w=smoothstep(-.4,.15,(z-d)/max(1.,d))*(1.+dot(sampleColor,sampleColor)*coc*.84);
        rgb+=sampleColor*w;
        weight+=w;
        vec2 stepAO=spoke*pixel.y*vec2(pixel.x/pixel.y,1.)*min(24.,(.03+t*.32)/(d*pixel.y));
        float nearer=d-distanceAt(uv0+stepAO);
        occlusion+=smoothstep(.025,.15,nearer)*(1.-smoothstep(.18,.91,nearer));
     }
     rgb/=weight;
     rgb*=1.-min(.46,occlusion*.75/float(LENS_TAPS));
     vec4 ray=rayBasis*vec4(uv0*2.-1.,1.,1.);
     vec3 line=ray.xyz;
     float haze=0.;
     float pathLen=min(d,34.);
     float seed=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
     for(int k=0;k<MIST_TAPS;k++){
       float travel=(float(k)+.4+seed*.29)*pathLen/float(MIST_TAPS);
       vec3 pos=eye+line*travel;
       float sun=textureLod(crown,beam(pos),2.65).r;
       haze+=smoothstep(.57,.98,sun)*smoothstep(0.,2.8,travel);
     }
     float scatter=pow(max(0.,dot(normalize(line),normalize(vec3(.88,1.,-.73)))),4.);
     rgb+=mix(vec3(1.,.725,.36),vec3(.048,.15,.43),darkness)*haze*8./float(MIST_TAPS)*pathLen*(.00028+.00155*scatter);
     vec2 p=uv0-.5;
     float vignette=smoothstep(.04,.57,dot(p,p));
     rgb*=1.-vignette*.4;
     rgb=mix(vec3(dot(rgb,vec3(.22,.69,.09))),rgb,1.12);
     rgb=max(vec3(.0),rgb-.007);
     rgb=rgb*(1.30+.13*darkness)/(1.+rgb*.44);
     rgb+=vec3(.003,.007,.012)*exp(-rgb*9.);
     gl_FragColor=vec4(rgb,1.);
     #include <colorspace_fragment>
     gl_FragColor.rgb+=vec3((seed-.5)*.009);
   }`,
    })
  }
  const cinematic = buildMaterial(12, 10),
    balanced = buildMaterial(6, 5)
  const screen = new T.Mesh(new T.PlaneGeometry(2, 2), balanced)
  pass.add(screen)
  const size = new T.Vector2()
  return (distance, aperture, quality) => {
    screen.material = quality === 2 ? cinematic : balanced
    renderer.getDrawingBufferSize(size)
    if (target.width !== size.x || target.height !== size.y) target.setSize(size.x, size.y)
    uniforms.pixel.value.set(1 / size.x, 1 / size.y)
    uniforms.focus.value = distance
    uniforms.aperture.value = aperture
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    // Convert clip coordinates to a world-space ray, without the camera translation.
    uniforms.rayBasis.value
      .copy(camera.matrixWorld)
      .setPosition(0, 0, 0)
      .multiply(camera.projectionMatrixInverse)
    renderer.setRenderTarget(null)
    renderer.render(pass, flat)
  }
}
