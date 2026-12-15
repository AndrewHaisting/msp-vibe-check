import * as T from 'three'
import { surface } from './model.js'

// Many sockets and folds cover only part of a pixel. With MSAA the
// pixel center can fall outside their triangle, extrapolating a dark
// painted edge to white. Sample color and normal inside the coverage.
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
