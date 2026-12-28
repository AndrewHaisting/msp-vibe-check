import { AdditiveBlending, DoubleSide, FrontSide, GLSL3, RawShaderMaterial } from 'three'
import vertex from './shaders/vertex.glsl'
import noise from './shaders/noise.glsl'
import light from './shaders/light.glsl'
import survey from './shaders/survey.glsl'
import fabric from './shaders/fabric.glsl'
import rooms from './shaders/rooms.glsl'
import surface from './shaders/surface.glsl'
import plant from './shaders/plant.glsl'
import water from './shaders/water.glsl'
import dome from './shaders/dome.glsl'
import post from './shaders/post.glsl'
import blur from './shaders/blur.glsl'
import spark from './shaders/spark.glsl'
import halo from './shaders/halo.glsl'
import haloSprite from './shaders/halo-sprite.glsl'
import { craftShader } from './crafts.js'
import taproom from '../places/tyler-street/taproom.glsl'

const precise = 'precision highp float;\nprecision highp int;\nprecision highp sampler2D;\nprecision highp sampler2DShadow;\nprecision highp sampler2DArray;\n'
const screen = 'precision highp float;\nin vec3 position;\nout vec2 at;\nvoid main(){ at=position.xy; gl_Position=vec4(position.xy,DEPTH,1.); }\n'
const nothing = 'precision highp float;\nin vec3 site, face, tint;\nin vec3 along;\nflat in vec4 trait;\nflat in float frame;\n'
const shape = `${precise}in vec3 site, face, tint;
in vec3 along;
flat in vec4 trait;
flat in float frame;
#ifdef PLANT
in vec2 card;
uniform sampler2D sprays;
#endif
layout(location=0) out vec4 color;
void main(){
#ifdef PLANT
  if(trait.x==18.){
    float tile=floor(trait.z/4.);
    if(texture(sprays,(vec2(mod(tile,4.),floor(tile/4.))+mix(vec2(.02,.98),vec2(.98,.02),card))/4.,-1.).a<.3)discard;
  }
#endif
  color=vec4(tint*COVER,site.y);
}`

export function materials(uniforms, cascades, deep, crafts = []) {
  const make = (name, fragmentShader, { defines = {}, vertexShader = vertex, ...options } = {}) => new RawShaderMaterial({ name, glslVersion: GLSL3, vertexShader, fragmentShader, uniforms, defines, ...options })
  const lit = precise + '#define CASCADES ' + cascades + '\n' + noise + light
  const sheet = lit + survey + fabric + surface
  const never = 'vec3 lookIn('
  const plain = sheet.replace(sheet.slice(sheet.indexOf(never), sheet.indexOf('vec4 laneMarks(')), '')
  const glazed = lit + survey + fabric.replace(/vec3 clad\([\s\S]*$/, '') + rooms + taproom + surface
  const siteFirst = code => code.replace('uniform vec3 cameraPosition', 'vec3 site;\nuniform vec3 cameraPosition').replace('\nin vec3 ahead, face, tint;\nvec3 site;', '\nin vec3 ahead, face, tint;')
  const plants = { defines: { PLANT: 1 }, side: DoubleSide }
  return {
    layers: [
      make('solid', plain, { side: DoubleSide }),
      make('decal', plain, { defines: { DECAL: 1 }, side: DoubleSide }),
      make('glass', siteFirst(glazed), { defines: { GLASS: 1 }, side: FrontSide }),
      make('mesh', plain, { defines: { CUT: 1 }, side: DoubleSide }),
      make('water', lit + water, { side: DoubleSide }),
      ...crafts.map((group, i) => make('craft', lit + craftShader(group, i), { side: DoubleSide })),
    ],
    halo: make('halo', precise + haloSprite, { vertexShader: precise + halo, transparent: true, depthWrite: false, blending: AdditiveBlending, premultipliedAlpha: true }),
    spark: make('spark', precise + 'in vec3 glow;\nlayout(location=0) out vec4 color;\nvoid main(){ vec2 d=gl_PointCoord*2.-1.; color=vec4(glow*exp(-3.*dot(d,d)),0.); }', { vertexShader: precise + spark, transparent: true, depthWrite: false, blending: AdditiveBlending, premultipliedAlpha: true }),
    plant: make('plant', lit + survey + plant, { ...plants, alphaToCoverage: true }),
    cast: make('cast', nothing + 'void main(){}', { side: DoubleSide, colorWrite: false }),
    castPlant: make('cast plant', shape, { defines: { PLANT: 1, COVER: '1.' }, side: DoubleSide, colorWrite: false }),
    land: make('land', shape, { defines: { COVER: '1.' }, side: DoubleSide }),
    landWater: make('land water', shape, { defines: { COVER: 'vec3(-3.,1.,1.)' }, side: DoubleSide }),
    landPlant: make('land plant', shape, { defines: { PLANT: 1, COVER: '1.' }, side: DoubleSide }),
    dome: make('sky', lit + survey + dome, { vertexShader: screen.replace('DEPTH', deep ? '1e-9' : '.9999999'), depthWrite: false }),
    blur: make('blur', precise + blur, { vertexShader: screen.replace('DEPTH', '0.'), depthTest: false, depthWrite: false }),
    post: make('post', precise + post, { vertexShader: screen.replace('DEPTH', '0.'), depthTest: false, depthWrite: false }),
  }
}
