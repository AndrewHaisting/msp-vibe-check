import { DepthTexture, LessEqualCompare, LinearFilter, RedFormat, UnsignedIntType, UnsignedShortType, Vector2, WebGLRenderTarget } from 'three'

export function shadowSpan(lens) {
  return new Vector2(lens.right - lens.left, lens.top - lens.bottom).divideScalar(lens.far - lens.near)
}

export function prepareShadow(shadow, width, height) {
  shadow.camera.updateProjectionMatrix()
  shadow.mapSize.set(width, height)
  shadow.map = shadowTarget(width, height, UnsignedIntType)
}

export function shadowTarget(width, height, type = UnsignedShortType) {
  const depthTexture = new DepthTexture(width, height, type)
  depthTexture.compareFunction = LessEqualCompare
  depthTexture.minFilter = depthTexture.magFilter = LinearFilter
  return new WebGLRenderTarget(width, height, { format: RedFormat, depthTexture })
}
