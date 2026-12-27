import { DepthTexture, LessEqualCompare, LinearFilter, RedFormat, UnsignedIntType, UnsignedShortType, WebGLRenderTarget } from 'three'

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
