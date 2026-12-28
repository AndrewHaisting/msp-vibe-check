export function monitorStorage() {
  const gl = WebGL2RenderingContext.prototype
  const objects = new WeakMap()
  const mutable = new WeakMap()
  const types = { texture: 0, buffer: 0, renderbuffer: 0 }
  const live = { texture: 0, buffer: 0, renderbuffer: 0 }
  const unknown = new Set()
  const sizes = new Map()
  let high = 0, submitted = 0, released = 0, changed = 0

  function change(handle, type, bytes) {
    if (!handle) return
    const old = objects.get(handle) || 0
    if (old === bytes) return
    if (old) {
      live[type]--
      released += old
      sizes.set(old, sizes.get(old) - 1)
    }
    if (bytes) {
      live[type]++
      submitted += bytes
      sizes.set(bytes, (sizes.get(bytes) || 0) + 1)
    }
    objects.set(handle, bytes)
    types[type] += bytes - old
    high = Math.max(high, submitted - released)
    changed++
  }

  const formats = new Map()
  function register(bytes, names) {
    for (const name of names.split(' ')) if (gl[name] !== undefined) formats.set(gl[name], bytes)
  }
  register(1, 'ALPHA LUMINANCE RED R8 R8I R8UI STENCIL_INDEX8')
  register(2, 'RG LUMINANCE_ALPHA RG8 RG8I RG8UI R16F R16I R16UI RGB565 RGBA4 RGB5_A1 DEPTH_COMPONENT16')
  register(3, 'RGB RGB8 SRGB8')
  register(4, 'RGBA RGBA8 RGBA8I RGBA8UI SRGB8_ALPHA8 RGB10_A2 RG16F RG16I RG16UI R32F R32UI R32I R11F_G11F_B10F RGB9_E5 DEPTH_COMPONENT24 DEPTH_COMPONENT32F DEPTH24_STENCIL8')
  register(6, 'RGB16F')
  register(8, 'RGBA16F RGBA16I RGBA16UI RG32F RG32I RG32UI DEPTH32F_STENCIL8')
  register(12, 'RGB32F')
  register(16, 'RGBA32F RGBA32UI RGBA32I')
  function stride(format) {
    if (!formats.has(format)) unknown.add(format)
    return formats.get(format) ?? 0
  }

  function watch(name, after) {
    const original = gl[name]
    gl[name] = function(...args) {
      const result = original.apply(this, args)
      after(...args)
      return result
    }
  }

  let unit = gl.TEXTURE0, renderbuffer, vao
  const arrays = new Map(), bindings = new Map()
  const cube = gl.TEXTURE_CUBE_MAP
  const binding = target => unit * 65536 + target
  watch('activeTexture', value => { unit = value })
  watch('bindTexture', (target, handle) => bindings.set(binding(target), handle))
  watch('bindRenderbuffer', (target, handle) => { renderbuffer = handle })
  watch('bindVertexArray', value => { vao = value })
  const slot = target => target === gl.ELEMENT_ARRAY_BUFFER ? vao : target
  watch('bindBuffer', (target, handle) => arrays.set(slot(target), handle))
  watch('deleteVertexArray', handle => arrays.delete(handle))
  watch('deleteBuffer', handle => change(handle, 'buffer', 0))
  watch('deleteTexture', handle => change(handle, 'texture', 0))
  watch('deleteRenderbuffer', handle => change(handle, 'renderbuffer', 0))
  watch('bufferData', (target, data, usage, offset = 0, length = 0) => {
    const size = typeof data === 'number' ? data :
      length ? length * data.BYTES_PER_ELEMENT : data.byteLength - offset * (data.BYTES_PER_ELEMENT ?? 1)
    change(arrays.get(slot(target)), 'buffer', size)
  })
  watch('renderbufferStorage', (target, format, w, h) => change(renderbuffer, 'renderbuffer', w * h * stride(format)))
  watch('renderbufferStorageMultisample', (target, samples, format, w, h) =>
    change(renderbuffer, 'renderbuffer', Math.max(1, samples) * w * h * stride(format)))

  function allocate(target, levels, format, w, h, d = 1) {
    let pixels = 0
    for (let level = 0; level < levels; level++) {
      pixels += w * h * d
      w = Math.max(1, w >> 1)
      h = Math.max(1, h >> 1)
      if (target === gl.TEXTURE_3D) d = Math.max(1, d >> 1)
    }
    const bytes = pixels * stride(format) * (target === cube ? 6 : 1)
    change(bindings.get(binding(target)), 'texture', bytes)
  }
  watch('texStorage2D', allocate)
  watch('texStorage3D', allocate)
  function resized(target, format, w, h, d = 1) {
    const handle = bindings.get(binding(target))
    if (handle) mutable.set(handle, { format, w, h, d })
    allocate(target, 1, format, w, h, d)
  }
  watch('generateMipmap', target => {
    const image = mutable.get(bindings.get(binding(target)))
    if (!image) return
    const { format, w, h, d } = image
    const levels = 1 + Math.floor(Math.log2(Math.max(w, h, target === gl.TEXTURE_3D ? d : 1)))
    allocate(target, levels, format, w, h, d)
  })
  watch('texImage2D', (target, level, format, w, h, source) => {
    if (level) return
    if (target >= gl.TEXTURE_CUBE_MAP_POSITIVE_X && target <= gl.TEXTURE_CUBE_MAP_NEGATIVE_Z) target = cube
    if (source?.width) ({ width: w, height: h } = source)
    resized(target, format, w, h)
  })
  watch('texImage3D', (target, level, format, w, h, d) => {
    if (!level) resized(target, format, w, h, d)
  })
  window.storageSample = () => ({
    ...types, count: { ...live }, high, total: submitted - released, submitted, released, changed,
    unknown: [...unknown], largest: [...sizes].filter(([, count]) => count).sort((a, b) => b[0] - a[0]).slice(0, 10),
  })
}
