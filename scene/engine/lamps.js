import { BufferGeometry, AdditiveBlending, DataTexture, Float32BufferAttribute, FloatType, GLSL3, HalfFloatType, InterleavedBuffer, InterleavedBufferAttribute, LinearFilter, NearestFilter, Points, RawShaderMaterial, RGBAFormat, RGBAIntegerFormat, Scene, UnsignedShortType, Vector4, WebGLRenderTarget } from 'three'

const most = 1023, wide = 128, cell = 4, box = 32, tight = .5

export function lampGrid(uniforms) {
  const book = new DataTexture(new Float32Array(most * 16), 4, most, RGBAFormat, FloatType)
  const integers = (w, h) => {
    const map = new DataTexture(new Uint16Array(w * h * 4), w, h, RGBAIntegerFormat, UnsignedShortType)
    map.internalFormat = 'RGBA16UI'
    map.minFilter = map.magFilter = NearestFilter
    map.needsUpdate = true
    return map
  }
  const cells = integers(wide * 2, wide), close = integers(box * box, box * 2)
  book.needsUpdate = true
  uniforms.lampBook = { value: book }
  uniforms.lampCells = { value: cells }
  uniforms.closeCells = { value: close }
  const frame = uniforms.lampFrame = { value: new Vector4(0, 0, cell, wide) }
  const closeFrame = uniforms.closeFrame = { value: new Vector4(0, 0, 0, tight) }
  const gains = new Float32Array(wide * wide * 8), closeGains = new Float32Array(box ** 3 * 8)

  function insert(gain, ids, at, slot, value, id) {
    if (value <= gain[at * 8 + 7]) return
    let k = 7
    while (k > 0 && gain[at * 8 + k - 1] < value) {
      gain[at * 8 + k] = gain[at * 8 + k - 1]
      ids[slot(at, k)] = ids[slot(at, k - 1)]
      k--
    }
    gain[at * 8 + k] = value
    ids[slot(at, k)] = id
  }
  const wideSlot = (at, k) => ((at / wide | 0) * wide * 2 + at % wide + (k > 3 ? wide : 0)) * 4 + (k & 3)
  const closeSlot = (at, k) => {
    const x = at % box, y = (at / box | 0) % box, z = at / (box * box) | 0
    return ((z + (k > 3 ? box : 0)) * box * box + x + y * box) * 4 + (k & 3)
  }

  function update(tiles, eye) {
    const left = (Math.floor(eye.x / 32) - 8) * 32, top = (Math.floor(eye.z / 32) - 8) * 32
    const low = [eye.x, eye.y, eye.z].map(v => (Math.floor(v / 2) - 4) * 2)
    const list = []
    for (const { tile: { lamps } } of tiles) for (let i = 0; i < lamps.length; i += 16) {
      const x = lamps[i], z = lamps[i + 2], reach = lamps[i + 3]
      if (x + reach < left || z + reach < top || x - reach > left + wide * cell || z - reach > top + wide * cell) continue
      list.push({ lamps, i, d: Math.hypot(x - eye.x, lamps[i + 1] - eye.y, z - eye.z) / Math.sqrt(reach) })
    }
    list.sort((a, b) => a.d - b.d)
    list.length = Math.min(list.length, most)
    frame.value.set(left, top, cell, wide)
    closeFrame.value.set(...low, tight)
    gains.fill(0); closeGains.fill(0)
    const ids = cells.image.data, nearIds = close.image.data, data = book.image.data
    ids.fill(0); nearIds.fill(0)
    list.forEach(({ lamps, i }, n) => {
      data.set(lamps.subarray(i, i + 16), n * 16)
      const [x, y, z, reach] = lamps.subarray(i, i + 4), power = Math.max(lamps[i + 4], lamps[i + 5], lamps[i + 6])
      const ends = [Math.min(0, lamps[i + 12]), Math.max(0, lamps[i + 12]), Math.min(0, lamps[i + 13]), Math.max(0, lamps[i + 13]), Math.min(0, lamps[i + 14]), Math.max(0, lamps[i + 14])]
      if (reach > 3) {
        const clamp = v => Math.max(0, Math.min(wide - 1, Math.floor(v / cell)))
        for (let v = clamp(z + ends[4] - reach - top); v <= clamp(z + ends[5] + reach - top); v++) for (let u = clamp(x + ends[0] - reach - left); u <= clamp(x + ends[1] + reach - left); u++) {
          const cx = left + (u + .5) * cell, cz = top + (v + .5) * cell
          const d = Math.max(0, Math.hypot(Math.max(x + ends[0] - cx, 0, cx - x - ends[1]), Math.max(z + ends[4] - cz, 0, cz - z - ends[5])) - 2.8)
          if (d < reach) insert(gains, ids, v * wide + u, wideSlot, power * (1 - (d / reach) ** 2) ** 2 / (d * d + 4), n + 1)
        }
      } else {
        const clamp = v => Math.max(0, Math.min(box - 1, Math.floor(v / tight)))
        const [a, b, c] = low
        if (x + ends[1] + reach < a || y + ends[3] + reach < b || z + ends[5] + reach < c || x + ends[0] - reach > a + 16 || y + ends[2] - reach > b + 16 || z + ends[4] - reach > c + 16) return
        for (let w = clamp(z + ends[4] - reach - c); w <= clamp(z + ends[5] + reach - c); w++) for (let v = clamp(y + ends[2] - reach - b); v <= clamp(y + ends[3] + reach - b); v++) for (let u = clamp(x + ends[0] - reach - a); u <= clamp(x + ends[1] + reach - a); u++) {
          const px = a + (u + .5) * tight - x, py = b + (v + .5) * tight - y, pz = c + (w + .5) * tight - z
          const l2 = lamps[i + 12] ** 2 + lamps[i + 13] ** 2 + lamps[i + 14] ** 2
          const t = l2 ? Math.max(0, Math.min(1, (px * lamps[i + 12] + py * lamps[i + 13] + pz * lamps[i + 14]) / l2)) : 0
          const d = Math.max(0, Math.hypot(px - t * lamps[i + 12], py - t * lamps[i + 13], pz - t * lamps[i + 14]) - .4)
          if (d < reach) insert(closeGains, nearIds, (w * box + v) * box + u, closeSlot, power * (1 - (d / reach) ** 2) / (d * d + .02), n + 1)
        }
      }
    })
    book.needsUpdate = cells.needsUpdate = close.needsUpdate = true
    return list.length
  }
  return { update }
}

export function glowMap(uniforms, size = 512) {
  const target = new WebGLRenderTarget(size, size, { type: HalfFloatType, depthBuffer: false, magFilter: LinearFilter, minFilter: LinearFilter })
  uniforms.farGlow = { value: target.texture }
  const material = new RawShaderMaterial({
    glslVersion: GLSL3, uniforms: { farFrame: uniforms.farFrame }, transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending, premultipliedAlpha: true,
    vertexShader: `precision highp float;
      in vec4 lampAt; in vec4 lampGlow; uniform vec4 farFrame; out vec3 glow;
      void main(){
        gl_Position=vec4((lampAt.xz-farFrame.xy)/farFrame.z*2.,0.,1.);
        float wide=max(3.,lampAt.w*1.4/farFrame.w);
        gl_PointSize=wide;
        glow=lampGlow.rgb*lampAt.w*.0011*min(9.,pow(lampAt.w*1.4/farFrame.w/wide,2.));
      }`,
    fragmentShader: `precision highp float;
      in vec3 glow; out vec4 color;
      void main(){ vec2 d=gl_PointCoord*2.-1.; float f=max(0.,1.-dot(d,d)); color=vec4(glow*f*f,1.); }`,
  })
  const scene = new Scene()
  function draw(renderer, camera, tiles) {
    let count = 0
    for (const { tile } of tiles) count += tile.lamps.length
    const data = new Float32Array(Math.max(16, count))
    let at = 0
    for (const { tile } of tiles) { data.set(tile.lamps, at); at += tile.lamps.length }
    const shape = new BufferGeometry(), buffer = new InterleavedBuffer(data, 16)
    shape.setAttribute('position', new Float32BufferAttribute(new Float32Array(3), 3))
    shape.setAttribute('lampAt', new InterleavedBufferAttribute(buffer, 4, 0))
    shape.setAttribute('lampGlow', new InterleavedBufferAttribute(buffer, 4, 4))
    shape.setDrawRange(0, count / 16)
    const points = new Points(shape, material)
    points.frustumCulled = false
    scene.children = [points]
    const before = renderer.getRenderTarget()
    renderer.setRenderTarget(target)
    renderer.setClearColor(0, 0)
    renderer.clear()
    if (count) renderer.render(scene, camera)
    renderer.setRenderTarget(before)
    shape.dispose()
  }
  return { draw }
}
