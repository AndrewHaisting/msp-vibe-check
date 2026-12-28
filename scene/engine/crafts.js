import { photos, weaves } from '../library/photos.js'
import craft from './shaders/craft.glsl'

const real = v => Number.isInteger(v) ? v + '.' : String(v)
const list = values => values.map(v => real(Math.round(v * 1e7) / 1e7)).join()
export const bakeName = (group, name) => `bake${group}_${name}`

function finishCode({ photo, scale = 1, roughness = .8, metalness = 0, strength = 0, pipe = false, polish = 1, ownLight = false, coat = '', glow = '' }, i) {
  const shelf = photos.indexOf(photo), weave = strength ? weaves.indexOf(photo) : -1
  return `
#define map ${real(shelf)}
void finish${i}(){
  lay(${real(shelf)},${real(weave)},${real(scale)},${real(strength)},${pipe});
  roughnessFactor=${real(roughness)};
  metalnessFactor=${real(metalness)};
  polish=${real(polish)};
  lampShare=${ownLight ? '0.' : '1.'};
  ${coat}
  vec3 normal=dented();
  outgoingLight=shade(site,normal,smoothFace,diffuseColor.rgb,roughnessFactor,metalnessFactor,vec3(0.),0.);
  ${glow}
}
#undef map
`
}

export function craftShader({ origin, turn, helpers, finishes, textures }, group) {
  const bakes = Object.keys(textures).map(name => `uniform sampler2D ${bakeName(group, name)};\n#define ${name} ${bakeName(group, name)}\n`).join('')
  const code = finishes.map(finishCode).join('').replaceAll('texture2D(map', 'photograph(map').replaceAll('texture2D(', 'texture(')
  return `const mat3 TURN=mat3(${list(turn)});\nconst vec3 ORIGIN=vec3(${list(origin)});\n` + craft
    .replace('CRAFTS', () => bakes + helpers.join('\n') + code)
    .replace('CHOICES', () => finishes.map((_, i) => `${i ? 'else ' : ''}if(which==${i})finish${i}();`).join('\n  '))
}
