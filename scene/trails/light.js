import * as T from 'three'

export const poolsGLSL = `
  uniform sampler2D pathLight;
  vec2 pathExposure(vec2 p) {
    vec2 uv=(p+vec2(1320.,1640.))/vec2(3840.,2304.);
    return texture2D(pathLight,clamp(uv,vec2(0.),vec2(1.))).rg;
  }
`

export function lightField(scene) {
  const pools = (scene.userData.pools = [])
  const gardens = (scene.userData.gardens = [])
  const grasses = (scene.userData.grasses = [])
  const plantings = (scene.userData.plantings = [])
  scene.userData.pathLight = null
  return { dab() {}, pool: (x, z, size = 1) => pools.push([x, z, size]), pools, gardens, grasses, plantings }
}
