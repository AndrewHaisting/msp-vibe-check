import * as T from 'three'

export function shadowTarget(width, height) {
  const map = new T.DepthTexture(width, height, T.UnsignedShortType)
  map.minFilter = map.magFilter = T.LinearFilter
  map.compareFunction = T.LessEqualCompare
  return new T.WebGLRenderTarget(width, height, { format: T.RedFormat, depthTexture: map })
}

export function focusUniforms(depth) {
  return {
    focusDepth: { value: depth },
    focusSun: { value: new T.Matrix4() },
    focusMix: { value: 0 },
  }
}

export function focusShadows({ renderer, compact, toSun }) {
  const width = Math.min(renderer.capabilities.maxTextureSize, compact ? 1792 : 3584)
  const height = Math.round(width * 5 / 7)
  const depth = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide })
  let scene
  const lens = new T.OrthographicCamera(-70, 70, 50, -50, 1, 513)
  lens.layers.set(1)
  const center = new T.Vector3()
  const projection = new T.Matrix4()
  let target, previous = []

  function expose(position, floor, blocks) {
    center.set(position.x, floor + 6, position.z)
    lens.position.copy(center).addScaledVector(toSun, 257)
    lens.lookAt(center)
    lens.updateMatrixWorld()
    const e = lens.matrixWorldInverse.elements
    const u = e[12] * width / 140, v = e[13] * height / 100
    lens.projectionMatrix.elements[12] = (Math.round(u) - u) * 2 / width
    lens.projectionMatrix.elements[13] = (Math.round(v) - v) * 2 / height
    lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert()
    projection.multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse)
    if (!target) {
      target = shadowTarget(width, height)
      scene = new T.Scene()
      scene.matrixWorldAutoUpdate = false
      scene.overrideMaterial = depth
    }
    for (const block of blocks) scene.children.push(...block.casters)
    try {
      blocks[0].light.offscreen(() => {
        renderer.setRenderTarget(target)
        renderer.clear()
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

  function update(position, blocks) {
    const first = blocks[0]
    const distance = first ? Math.max(position.y - first.floor, first.distance) : Infinity
    const mix = 1 - T.MathUtils.smoothstep(distance, 75, 125)
    if (!mix) {
      if (target) reset()
    } else if (!target || blocks.length !== previous.length || blocks.some(block => !previous.includes(block)) ||
        Math.hypot(center.x - position.x, center.z - position.z) > 20 || Math.abs(center.y - first.floor - 6) > 8) {
      expose(position, first.floor, blocks)
    }
    for (const { light: { uniforms } } of blocks) {
      uniforms.focusDepth.value = target?.depthTexture ?? uniforms.blockDepth.value
      uniforms.focusSun.value.copy(projection)
      uniforms.focusMix.value = mix
    }
  }
  return { update, reset, get bytes() { return target ? width * height * 3 : 0 } }
}
