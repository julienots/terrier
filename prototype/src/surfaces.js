import * as T from 'three'
import { texture } from './assets.js'
import { clothe, crown } from './matter.js'
import { airUniform } from './air.js'

// The hand-built models of the clearing keep their vertex colours.
// Real grain, moss and wear are projected on them from the bark photograph.
const maps = () => ({ grain: { value: texture('bark') }, grainN: { value: texture('bark_n', false) } })
const head = `
varying vec3 vLocal;varying vec3 vLocalN;
uniform sampler2D grain,grainN;uniform mat3 normalMatrix;
`
const paint = (wood, lit = wood) => `
vec3 an=pow(abs(normalize(vLocalN)),vec3(4.));an/=an.x+an.y+an.z;
float ts=${wood ? '.16' : '.42'};
vec3 board=texture2D(grain,vLocal.zy*ts).rgb*an.x+texture2D(grain,vLocal.xz*ts).rgb*an.y+texture2D(grain,vLocal.xy*ts).rgb*an.z;
float bl=dot(board,vec3(.3,.6,.1));
float brown=step(vColor.g*.9,vColor.r)*step(vColor.b*1.7,vColor.r)*(1.-step(.82,vColor.r));
float moss=step(vColor.r*1.07,vColor.g);
float gilt=step(.93,vColor.r)*step(.34,vColor.g)*step(vColor.b,.5);
vec3 dye=diffuseColor.rgb;
diffuseColor.rgb*=mix(1.,.35+bl*${wood ? '5.2' : '4.4'},max(brown*.95,moss*.5));
diffuseColor.rgb*=mix(1.,.82+bl*1.5,1.-max(brown,moss));
float age=textureLod(crown,vGround.xz*.09+vGround.y*.07,2.).r;
diffuseColor.rgb*=.74+.36*age;
diffuseColor.rgb*=.7+.3*smoothstep(-.6,.8,vLocalN.y);
${lit ? 'totalEmissiveRadiance+=gilt*dye*vec3(1.,.74,.4)*(.5+air[1].w*2.6);' : ''}
`
const relief = (wood) => `
vec3 rx=texture2D(grainN,vLocal.zy*ts).rgb*2.-1.,rz=texture2D(grainN,vLocal.xy*ts).rgb*2.-1.;
normal=normalize(normal+normalMatrix*(vec3(0.,rx.y,-rx.x)*an.x+vec3(rz.xy,0.)*an.z)*${wood ? '1.1' : '.7'}*max(brown,moss*.6));
`
export function finish(material, kind) {
  const wood = kind === 'wood',
    leaf = kind === 'plant'
  return clothe(material, {
    kind: leaf ? 'leaf' : 'solid',
    key: 'painted-' + kind,
    veil: leaf,
    rim: 0.3,
    extra: {
      uniforms: maps(),
      vertexHead: 'varying vec3 vLocal;varying vec3 vLocalN;\n',
      vertex: 'vLocal=position;vLocalN=normal;\n',
      head,
      color: leaf ? '' : paint(wood, wood || kind === 'camp'),
      normal: leaf ? '' : relief(wood),
    },
  })
}
export const outdoors = (kind) => finish(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), kind)
export { crown, airUniform }
