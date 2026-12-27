import { recordingPen } from '../../compile/pen.js'

const nothing = () => {}

export function pretendBrowser(type) {
  const canvas = () => {
    const element = { width: 0, height: 0, style: {}, addEventListener: nothing, getContext: () => element.pen ??= recordingPen(type).pen }
    return element
  }
  globalThis.self ??= globalThis
  globalThis.document ??= { createElement: canvas }
  globalThis.Path2D ??= class { constructor() { return new Proxy(this, { get: () => nothing }) } }
  globalThis.ImageData ??= class { constructor(w, h) { this.data = new Uint8ClampedArray(w.length ?? w * h * 4) } }
  return {
    capabilities: { maxTextureSize: 4096 }, domElement: { addEventListener: nothing }, extensions: { has: () => true }, shadowMap: {},
    getRenderTarget: nothing, setRenderTarget: nothing, render: nothing, clear: nothing, initTexture: nothing,
    getContext: () => ({ isContextLost: () => true }),
  }
}
