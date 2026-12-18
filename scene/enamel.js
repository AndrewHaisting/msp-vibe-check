import * as T from 'three'
import { surface } from './model.js'

function covered(shader) {
  for (const stage of ['vertex', 'fragment']) {
    const key = stage + 'Shader'
    for (const term of ['normal', 'color']) {
      const chunk = term + '_pars_' + stage
      shader[key] = shader[key].replace(
        '#include <' + chunk + '>',
        T.ShaderChunk[chunk].replaceAll('varying vec', 'centroid varying vec'),
      )
    }
  }
}

export function signFinish(color, options) {
  const mat = surface(color, options)
  mat.userData.signPaint = true
  mat.onBeforeCompile = covered
  return mat
}
