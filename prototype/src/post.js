import * as T from 'three'
import { airUniform } from './air.js'
import { lightHead, crown } from './matter.js'

const quad = 'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}'
const pass = (uniforms, fragmentShader, defines = {}) =>
  new T.ShaderMaterial({ uniforms, defines, vertexShader: quad, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false })
const half = (samples = 0) =>
  new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false })
const value = (v) => ({ value: v })

/* The picture is drawn in linear light, then goes through one short chain:
   shafts and contact shade at half size, a bloom pyramid, and one final pass
   for focus, exposure, colour and grain. */
export function makePost(renderer, scene, camera) {
  const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    screen = new T.Mesh(new T.PlaneGeometry(2, 2)),
    stage = new T.Scene()
  screen.frustumCulled = false
  stage.add(screen)
  const draw = (material, target) => {
    screen.material = material
    renderer.setRenderTarget(target)
    renderer.render(stage, flat)
  }
  let main = null
  const side = [half(), half()],
    down = Array.from({ length: 6 }, () => half()),
    up = Array.from({ length: 5 }, () => half())
  const basis = value(new T.Matrix4()),
    eye = value(new T.Vector3()),
    near = value(new T.Vector2(camera.near, camera.far)),
    pixel = value(new T.Vector2()),
    scale = value(new T.Vector2())
  const depth = value(null),
    frame = value(null)
  const reading = `
  varying vec2 uv0;
  uniform sampler2D zbuffer;uniform vec2 bounds;uniform mat4 basis;uniform vec3 eye;
  float distanceAt(vec2 uv){return bounds.x*bounds.y/mix(bounds.y,bounds.x,textureLod(zbuffer,uv,0.).r);}
  vec3 rayAt(vec2 uv){return (basis*vec4(uv*2.-1.,1.,0.)).xyz;}`
  const shared = { air: airUniform, crown, zbuffer: depth, bounds: near, basis, eye, pixel, scale }
  const makeSide = (taps, shade) =>
    pass(
      { ...shared },
      `${lightHead}${reading}
      uniform vec2 pixel,scale;
      void main(){
        float z=distanceAt(uv0);
        vec3 ray=rayAt(uv0);
        float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        // Sum the sunlight that slips through the leaves along the line of sight.
        float far=min(z,44.),sum=0.;
        for(int i=0;i<TAPS;i++){
          float k=(float(i)+grain)/float(TAPS);k*=k;
          vec3 p=eye+ray*(1.2+k*far);
          float m=textureLod(crown,beam(p),2.6).r;
          float low=exp(-max(0.,p.y-air[5].y)*.055);
          sum+=smoothstep(.5,.98,m)*low*(.35+k);
        }
        float shaft=sum/float(TAPS)*clamp(far/30.,0.,1.);
        float ao=1.;
        #if SHADE>0
        if(z<90.){
          float r=clamp(.62/z,.0,.12),hit=0.,n=0.;
          for(int i=0;i<SHADE;i++){
            float a=(float(i)+grain)*2.39996,l=sqrt((float(i)+.5)/float(SHADE));
            vec2 o=vec2(cos(a),sin(a))*l*r*vec2(scale.y/scale.x,1.);
            float d1=z-distanceAt(uv0+o),d2=z-distanceAt(uv0-o);
            // Opposite samples cancel on a plane and add up in a hollow.
            float s=max(0.,d1+d2-.012*z*l);
            hit+=min(s*1.7,1.)*smoothstep(1.6,.35,max(abs(d1),abs(d2))/(.5+l));n+=1.;
          }
          ao=1.-hit/n*.95;
        }
        #endif
        gl_FragColor=vec4(shaft,ao,z,1.);
      }`,
      { TAPS: taps, SHADE: shade },
    )
  const blur = pass(
    { source: value(null), pixel: value(new T.Vector2()) },
    `varying vec2 uv0;uniform sampler2D source;uniform vec2 pixel;
    void main(){
      vec3 c=texture2D(source,uv0).rgb;vec2 s=vec2(0.);float w=0.;
      for(int x=-2;x<2;x++)for(int y=-2;y<2;y++){
        vec3 q=texture2D(source,uv0+(vec2(x,y)+.5)*pixel).rgb;
        float k=1./(.02*c.z+abs(q.z-c.z)+.02);
        s+=q.rg*k;w+=k;
      }
      gl_FragColor=vec4(s/w,c.z,1.);
    }`,
  )
  const shrink = pass(
    { source: value(null), pixel: value(new T.Vector2()), first: value(0) },
    `varying vec2 uv0;uniform sampler2D source;uniform vec2 pixel;uniform float first;
    vec3 tap(vec2 o){vec3 c=min(texture2D(source,uv0+o*pixel).rgb,vec3(24.));return first>.5?c/(1.+max(c.r,max(c.g,c.b))):c;}
    void main(){
      vec3 c=tap(vec2(0.))*.25+(tap(vec2(-1.,-1.))+tap(vec2(1.,-1.))+tap(vec2(-1.,1.))+tap(vec2(1.,1.)))*.125+(tap(vec2(-2.,0.))+tap(vec2(2.,0.))+tap(vec2(0.,-2.))+tap(vec2(0.,2.)))*.0625;
      if(first>.5){c=c/max(.02,1.-max(c.r,max(c.g,c.b)));float l=max(c.r,max(c.g,c.b));c*=smoothstep(.75,2.4,l)*.9+.03;}
      gl_FragColor=vec4(c,1.);
    }`,
  )
  const grow = pass(
    { source: value(null), base: value(null), pixel: value(new T.Vector2()), mixing: value(0.7) },
    `varying vec2 uv0;uniform sampler2D source,base;uniform vec2 pixel;uniform float mixing;
    void main(){
      vec3 c=texture2D(source,uv0).rgb*.25;
      c+=(texture2D(source,uv0+pixel*vec2(1.,0.)).rgb+texture2D(source,uv0-pixel*vec2(1.,0.)).rgb+texture2D(source,uv0+pixel*vec2(0.,1.)).rgb+texture2D(source,uv0-pixel*vec2(0.,1.)).rgb)*.125;
      c+=(texture2D(source,uv0+pixel).rgb+texture2D(source,uv0-pixel).rgb+texture2D(source,uv0+pixel*vec2(1.,-1.)).rgb+texture2D(source,uv0+pixel*vec2(-1.,1.)).rgb)*.0625;
      gl_FragColor=vec4(texture2D(base,uv0).rgb+c*mixing,1.);
    }`,
  )
  const look = {
    exposure: value(1),
    focus: value(6),
    aperture: value(0.4),
    lift: value(new T.Vector3()),
    gain: value(new T.Vector3(1, 1, 1)),
    colour: value(1.08),
    hurt: value(0),
    veil: value(new T.Vector4(0, 0, 0, 0)),
    bloom: value(0.06),
    aim: value(new T.Vector4(0, 0, 0, 0)),
  }
  const makeFinal = (taps) =>
    pass(
      { ...shared, ...look, frame, glow: value(up[0].texture), side: value(side[1].texture) },
      `${lightHead}${reading}
      uniform sampler2D frame,glow,side;uniform vec2 pixel,scale;
      uniform float exposure,focus,aperture,colour,hurt,bloom;uniform vec3 lift,gain;uniform vec4 veil,aim;
      vec3 film(vec3 x){
        // A filmic shoulder that keeps saturated leaves and embers from burning out.
        float l=luma(x);
        vec3 c=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);
        float t=(l*(2.51*l+.03))/(l*(2.43*l+.59)+.14);
        return clamp(mix(c,x*(t/max(l,.0001)),.28),0.,1.);
      }
      void main(){
        vec2 q=uv0;
        // The air ripples around a shock wave.
        if(aim.z>0.){vec2 v=(q-aim.xy)*vec2(scale.x/scale.y,1.);float d=length(v);q-=v/max(d,.001)*aim.w*exp(-pow((d-aim.z)*16.,2.));}
        vec3 c=texture2D(frame,q).rgb;
        float z=distanceAt(q);
        #if TAPS>0
        float blurR=smoothstep(.35,1.6,(z-focus)/max(focus,1.)*.4)*aperture*7.+smoothstep(.5,.93,(focus-z)/focus)*aperture*8.;
        blurR*=scale.y/900.;
        if(blurR>.6){
          vec3 s=c;float w=1.;
          float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          for(int i=0;i<TAPS;i++){
            float a=(float(i)+grain)*2.39996,l=sqrt((float(i)+.5)/float(TAPS));
            vec2 o=vec2(cos(a),sin(a))*l*blurR*pixel;
            float zz=distanceAt(q+o);
            float k=zz>z-1.2?1.:.06;
            vec3 t=min(texture2D(frame,q+o).rgb,vec3(9.));
            k*=1.+luma(t)*.35;
            s+=t*k;w+=k;
          }
          c=s/w;
        }
        #endif
        vec2 extra=texture2D(side,q).rg;
        c*=mix(vec3(.10,.09,.13),vec3(1.),extra.g);
        vec3 ray=normalize(rayAt(q));
        float facing=pow(max(0.,dot(ray,air[0].xyz)),3.);
        c+=air[1].rgb*air[4].rgb*extra.r*(.045+.34*facing)*(1.-air[1].w*.55)*air[9].y;
        c+=texture2D(glow,q).rgb*bloom;
        c*=exposure;
        c=c*gain+lift*(1.-smoothstep(0.,.5,luma(c)));
        c=mix(vec3(luma(c)),c,colour);
        vec2 v=(uv0-.5)*vec2(1.05,1.12);
        c*=1.-.62*smoothstep(.22,.92,dot(v,v)*2.1);
        c=film(c*.92);
        if(hurt>.001){float e=smoothstep(.16,.62,length(v));c=mix(c,vec3(.42,.03,.015)+c*.4,e*hurt);}
        c=mix(c,veil.rgb,veil.a);
        c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));
        c+=(fract(sin(dot(gl_FragCoord.xy+fract(air[0].w)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.012;
        gl_FragColor=vec4(c,1.);
      }`,
      { TAPS: taps },
    )
  const sides = [makeSide(7, 0), makeSide(9, 5), makeSide(16, 9)],
    finals = [makeFinal(0), makeFinal(10), makeFinal(22)]
  let level = 1,
    w = 4,
    h = 4
  function resize(width, height, quality) {
    const samples = quality === 0 ? 0 : 4
    if (!main || main.samples !== samples) {
      main?.dispose()
      main = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType) })
    }
    level = quality
    w = width
    h = height
    main.setSize(w, h)
    frame.value = main.texture
    depth.value = main.depthTexture
    const s = quality === 2 ? 2 : 3
    side.forEach((t) => t.setSize(Math.ceil(w / s), Math.ceil(h / s)))
    let a = Math.ceil(w / 2),
      b = Math.ceil(h / 2)
    down.forEach((t, i) => {
      t.setSize(Math.max(2, a), Math.max(2, b))
      if (up[i]) up[i].setSize(Math.max(2, a), Math.max(2, b))
      a = Math.ceil(a / 2)
      b = Math.ceil(b / 2)
    })
    pixel.value.set(1 / w, 1 / h)
    scale.value.set(w, h)
  }
  const inverse = new T.Matrix4()
  function render() {
    const auto = renderer.shadowMap.autoUpdate
    renderer.setRenderTarget(main)
    renderer.render(scene, camera)
    renderer.shadowMap.autoUpdate = false
    api.calls = renderer.info.render.calls
    api.triangles = renderer.info.render.triangles
    eye.value.copy(camera.position)
    near.value.set(camera.near, camera.far)
    // Rays with a unit depth: position = eye + ray * distance.
    inverse.copy(camera.projectionMatrixInverse)
    const e = inverse.elements
    basis.value.set(e[0], 0, 0, 0, 0, e[5], 0, 0, 0, 0, -1, 0, 0, 0, 0, 1)
    inverse.extractRotation(camera.matrixWorld)
    basis.value.premultiply(inverse)
    draw(sides[level], side[0])
    blur.uniforms.source.value = side[0].texture
    blur.uniforms.pixel.value.set(1 / side[0].width, 1 / side[0].height)
    draw(blur, side[1])
    let from = main
    const steps = level === 0 ? 5 : 6
    for (let i = 0; i < steps; i++) {
      shrink.uniforms.source.value = from.texture
      shrink.uniforms.pixel.value.set(1 / from.width, 1 / from.height)
      shrink.uniforms.first.value = i ? 0 : 1
      draw(shrink, down[i])
      from = down[i]
    }
    for (let i = steps - 2; i >= 0; i--) {
      grow.uniforms.source.value = from.texture
      grow.uniforms.base.value = down[i].texture
      grow.uniforms.pixel.value.set(1 / from.width, 1 / from.height)
      grow.uniforms.mixing.value = 0.82
      draw(grow, up[i])
      from = up[i]
    }
    draw(finals[level], null)
    renderer.shadowMap.autoUpdate = auto
  }
  const api = { resize, render, look, calls: 0, triangles: 0 }
  return api
}
