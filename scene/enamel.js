import { surface } from './model.js'

export function signFinish(color, options = {}) {
  const mat = surface(color, options)
  mat.userData.craft = { roughness: options.roughness ?? .85, metalness: options.metalness ?? 0, coat: '', glow: '' }
  return mat
}

export function weather(mat, { helpers, coat = '', textures = {}, ...rest }) {
  const { craft } = mat.userData
  Object.assign(craft, rest, { coat: craft.coat + coat, helpers: [...craft.helpers ?? [], ...helpers ? [helpers] : []], textures: { ...craft.textures, ...textures } })
}
