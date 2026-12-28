import * as T from 'three'
import { shadowSpan, shadowTarget } from './depth.js'

export function focusUniforms(depth) {
  return {
    focusDepth: { value: depth },
    focusSpan: { value: new T.Vector2() },
    focusSun: { value: new T.Matrix4() },
    focusMix: { value: 0 },
  }
}

export function focusShadows({ renderer, compact, toSun }, wide = false) {
  const w = wide ? 512 : 140, h = wide ? 288 : 100, range = wide ? 512 : 256
  const pixels = wide ? 3072 : 3584
  const width = Math.min(renderer.capabilities.maxTextureSize, compact ? pixels / 2 : pixels)
  const height = Math.round(width * (wide ? .375 : 5 / 7))
  const depth = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide })
  let scene
  const lens = new T.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 1, range * 2 + 1)
  lens.layers.set(1)
  const span = shadowSpan(lens)
  const center = new T.Vector3(), targetPoint = new T.Vector3()
  const projection = new T.Matrix4()
  const frustum = new T.Frustum()
  let target, previous = []

  function expose(position, floor, blocks, fresh) {
    const { light } = blocks[0]
    if (fresh) {
      center.set(position.x, floor + 6, position.z)
      lens.position.copy(center).addScaledVector(toSun, range + 1)
      lens.lookAt(center)
      lens.updateMatrixWorld()
      const e = lens.matrixWorldInverse.elements
      const u = e[12] * width / w, v = e[13] * height / h
      lens.projectionMatrix.elements[12] = (Math.round(u) - u) * 2 / width
      lens.projectionMatrix.elements[13] = (Math.round(v) - v) * 2 / height
      lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert()
      projection.multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse)
      frustum.setFromProjectionMatrix(projection)
    }
    blocks = blocks.filter(b => b.casters.length && (!b.box || frustum.intersectsBox(b.box)))
    if (!fresh) {
      fresh = previous.some(block => !blocks.includes(block))
      if (!fresh && previous.length === blocks.length) return
    }
    if (!target) {
      target = shadowTarget(width, height)
      scene = new T.Scene()
      scene.matrixWorldAutoUpdate = false
      scene.overrideMaterial = depth
    }
    for (const block of blocks) if (fresh || !previous.includes(block)) scene.children.push(...block.casters)
    try {
      light.offscreen(() => {
        renderer.setRenderTarget(target)
        if (fresh) renderer.clear()
        renderer.render(scene, lens)
      })
    } finally {
      scene.children.length = 0
    }
    previous = blocks
  }

  function reset() {
    previous = []
    target?.dispose()
    target = scene = null
  }

  function update(position, blocks, camera) {
    const first = blocks[0]
    const distance = first ? Math.max(position.y - first.floor, first.distance) : Infinity
    const mix = wide ? Number(Boolean(first)) : 1 - T.MathUtils.smoothstep(distance, 75, 125)
    if (!mix) {
      if (target) reset()
    } else {
      const contributors = blocks.filter(block => block.distance <= (wide ? 620 : 300))
      if (!contributors.length) contributors.push(first)
      if (wide && camera) {
        const direction = camera.getWorldDirection(targetPoint)
        position = direction.multiplyScalar(110).add(position)
      }
      const fresh = !target ||
        Math.hypot(center.x - position.x, center.z - position.z) > (wide ? 72 : 20) || Math.abs(center.y - first.floor - 6) > 8
      expose(position, first.floor, contributors, fresh)
    }
    for (const { light: { uniforms }, frame } of blocks) {
      if (wide) {
        uniforms.blockDepth.value = target.depthTexture
        uniforms.blockSun.value.multiplyMatrices(projection, frame)
        uniforms.blockSpan.value.copy(span)
        continue
      }
      uniforms.focusDepth.value = target?.depthTexture ?? uniforms.blockDepth.value
      uniforms.focusSun.value.copy(projection)
      uniforms.focusSpan.value.copy(span)
      uniforms.focusMix.value = mix
    }
  }
  return { update, reset, get bytes() { return target ? width * height * 3 : 0 } }
}
