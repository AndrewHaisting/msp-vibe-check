import * as T from 'three'
import { shadowTarget } from './depth.js'

export function partUniforms(depth, { emitter = [0, 0, 0, 0], length = 0 } = {}) {
  return {
    emitter: { value: new T.Vector4(...emitter) },
    halfTube: { value: length },
    partDepth: { value: depth },
    partProjection: { value: Array.from({ length: 4 }, () => new T.Matrix4()) },
    hasProjection: { value: false },
  }
}

export function projectionBook(renderer, compact) {
  const projections = new Map()
  function acquire(heading, profile, pages) {
    const key = JSON.stringify([heading, profile, pages.map(p => p.url)])
    if (!projections.has(key)) projections.set(key, { count: 0, shading: partLight(profile, renderer, compact) })
    const record = projections.get(key)
    record.count++
    return {
      shading: record.shading,
      release() {
        if (--record.count) return
        record.shading.dispose()
        projections.delete(key)
      },
    }
  }
  return {
    acquire,
    get bytes() {
      let size = 0
      for (const { shading } of projections.values()) size += shading.shadowBytes
      return size
    },
  }
}

function partLight(lighting, renderer, compact) {
  const uniforms = partUniforms(null, lighting)
  const shadow = lighting.shadow
  let target
  function project(shapes, light) {
    if (target || !shadow) return
    const half = shadow[3]
    const size = compact ? 384 : 768
    target = shadowTarget(size * 2, size * 2)
    const depth = target.depthTexture
    const scene = new T.Scene()
    for (const shape of shapes) scene.add(new T.Mesh(shape, light.depth))
    const center = new T.Vector3().fromArray(shadow)
    const lens = new T.OrthographicCamera(-half, half, half, -half, .001, half * 4)
    light.offscreen(() => {
      renderer.setRenderTarget(target)
      renderer.clear()
      for (let i = 0; i < 4; i++) {
        const dir = light.sun.clone().applyAxisAngle(new T.Vector3(0, 1, 0), -i * Math.PI / 2)
        lens.position.copy(center).addScaledVector(dir, half * 2)
        lens.lookAt(center)
        lens.updateMatrixWorld()
        uniforms.partProjection.value[i].multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse)
        target.viewport.set((i % 2) * size, Math.floor(i / 2) * size, size, size)
        renderer.setRenderTarget(target)
        renderer.render(scene, lens)
      }
    })
    uniforms.hasProjection.value = true
    uniforms.partDepth.value = depth
  }

  return {
    uniforms,
    project,
    get shadowBytes() { return target ? 3 * target.width * target.height : 0 },
    dispose() {
      target?.depthTexture.dispose()
      target?.dispose()
    },
  }
}
