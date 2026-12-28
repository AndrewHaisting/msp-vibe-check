import {
  BufferAttribute, BufferGeometry, ClampToEdgeWrapping, Color, DataTexture, DepthTexture, FloatType, Frustum, HalfFloatType, ImageBitmapLoader, InterleavedBuffer, InterleavedBufferAttribute, IntType,
  LessEqualCompare, LinearFilter, LinearMipmapLinearFilter, Matrix3, Matrix4, Mesh, OrthographicCamera, PerspectiveCamera, Plane, Points, RedFormat, RepeatWrapping, Scene, Texture,
  UnsignedIntType, UnsignedShortType, Uint32BufferAttribute, Vector2, Vector3, Vector4, WebGLRenderTarget,
} from 'three'
import { unfold } from '../compile/pages.js'
import { choose, prepare } from './selection.js'
import { direction, solar, yearDay } from './sun.js'
import { skyTable } from './sky.js'
import { rippleMap } from './ripples.js'
import { cloudFrame, graded, hazeAt } from './grade.js'
import { garden } from './garden.js'
import { glowMap, lampGrid } from './lamps.js'
import { loader } from './loader.js'
import { materials } from './materials.js'
import { noiseBook } from './noise.js'
import { photoShelves } from './photos.js'
import { bakeName } from './crafts.js'
import { openingPhotos, photos, weaves } from '../library/photos.js'

const roughShare = .009
export const profiles = {
  compact: { shadow: 1024, memory: 96e6, tolerance: 2, samples: 4, concurrency: 6, upload: 1.2e6, lampBudget: .6, glow: [3, 9, 21], clouds: 3072, photo: 512 },
  desktop: { shadow: 2048, memory: 256e6, tolerance: 1.5, samples: 4, concurrency: 10, upload: 2.5e6, lampBudget: 1, glow: [2, 6, 18], clouds: 6144, photo: 1024 },
}
const reaches = [3, 15, 75, 360, 1800]
const lampHour = elevation => Math.min(1, Math.max(0, (1.5 - elevation) / 5))

function triangle(material) {
  const shape = new BufferGeometry()
  shape.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
  const mesh = new Mesh(shape, material)
  mesh.frustumCulled = false
  return mesh
}

function shapeOf({ vertices, indices }) {
  const shape = new BufferGeometry()
  const words = new BufferAttribute(vertices, 4)
  shape.setAttribute('words', words)
  shape.setIndex(new BufferAttribute(indices, 1))
  return shape
}

const whole = attribute => Object.assign(attribute, { gpuType: IntType })
const layoutOf = (grid, step, center, pull) => new Matrix4().set(grid[0], pull, 0, center[0], grid[1], 0, 0, center[1], grid[2], 0, 0, center[2], step, 0, 0, 1)

export async function createEngine(renderer, { base, catalog, images, worker, waterLevel, profile = 'desktop' }) {
  const settings = profiles[profile]
  renderer.autoClear = false
  renderer.shadowMap.enabled = false
  renderer.info.autoReset = false
  const gl = renderer.getContext()
  if (!gl.getExtension('EXT_color_buffer_float')) gl.getExtension('EXT_color_buffer_half_float')
  gl.getExtension('OES_texture_float_linear')
  const deep = renderer.extensions.has('EXT_clip_control')

  const book = skyTable()
  const depthMap = new DepthTexture(settings.shadow * 3, settings.shadow * 2, profile === 'compact' ? UnsignedShortType : UnsignedIntType)
  depthMap.compareFunction = LessEqualCompare
  depthMap.minFilter = depthMap.magFilter = LinearFilter
  const depthTarget = new WebGLRenderTarget(settings.shadow * 3, settings.shadow * 2, { format: RedFormat, depthTexture: depthMap })
  const land = [256, 4096].map(span => ({
    span, size: 512, ready: false, center: new Vector2(1e9, 0), stamp: -1e9,
    target: new WebGLRenderTarget(512, 512, { type: HalfFloatType, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true }),
  }))
  const uniforms = {
    sun: { value: new Vector3(0, 1, 0) }, sunColor: { value: new Vector3() }, ambient: { value: Array.from({ length: 5 }, () => new Vector3()) },
    night: { value: 0 }, clock: { value: 0 }, lens: { value: 1 }, season: { value: 219 }, exposure: { value: 1 }, noiseBook: { value: noiseBook() }, skyBook: { value: book.map },
    sunDepth: { value: depthMap }, cascades: { value: reaches.map(() => new Vector4(0, 0, .001, 0)) }, sunTurn: { value: new Matrix3() }, sunSpan: { value: settings.shadow }, spans: { value: reaches.map(() => 1) }, anchor: { value: new Vector3() },
    ripples: { value: rippleMap() }, mirrorMap: { value: null }, mirrorView: { value: new Matrix4() }, mirrorLevel: { value: new Vector2() },
    nearLand: { value: land[0].target.texture }, farLand: { value: land[1].target.texture },
    landFrame: { value: new Vector4(0, 0, land[0].span, land[0].span / 512) }, farFrame: { value: new Vector4(0, 0, land[1].span, land[1].span / 512) },
    streetChart: { value: null }, streetReady: { value: 0 }, meridian: { value: null }, meridianReady: { value: 0 }, sprays: { value: null }, bark: { value: null },
    lookAlong: { value: new Matrix3() }, frameMap: { value: null }, smallGlow: { value: null }, mediumGlow: { value: null }, largeGlow: { value: null }, dusk: { value: 0 },
    murk: { value: 0 }, skyTint: { value: new Vector3() }, sunShift: { value: new Vector3() }, skyShift: { value: new Vector3() }, cloudField: { value: null }, cloudFrame: { value: new Vector2() },
  }
  const crafts = catalog.crafts ?? []
  const shadow = new DataTexture(new Uint8Array(4), 1, 1)
  shadow.needsUpdate = true
  crafts.forEach(({ textures }, i) => { for (const name of Object.keys(textures)) uniforms[bakeName(i, name)] = { value: shadow } })
  const { shelves, fill } = photoShelves(renderer, (...request) => loadImage(...request), { photos, weaves, size: settings.photo })
  uniforms.photoShelf = { value: shelves.photos }
  uniforms.weaveShelf = { value: shelves.weaves }
  const kit = materials(uniforms, reaches.length, deep, crafts)
  const lamps = lampGrid(uniforms), glow = glowMap(uniforms)
  const plants = garden(renderer, uniforms, catalog)
  const mainBeds = plants.lists(), sideBeds = plants.lists(), mirrorBeds = plants.lists()
  const stream = loader({ base, workers: [worker(), worker()], concurrency: settings.concurrency })
  const root = prepare(unfold(catalog.tree)[0])
  const nodes = new Map(), pages = new Map()
  const stage = new Scene(), helper = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  stage.matrixWorldAutoUpdate = false
  const turns = { solid: 0, craft: 0, glass: 1, decal: 2, plant: 3, mesh: 3, water: 4, sky: 9, spark: 10, halo: 10 }
  const dome = triangle(kit.dome), finish = triangle(kit.post)
  dome.renderOrder = turns.sky
  const clip = new Matrix4(), view = new Frustum(), corner = new Vector3(), white = new Color(0)
  let frame = 0, version = 0, memory = 0, date = new Date(), sunMoved = true, relaxed = 1, last = { drawn: [], missing: 1, blur: 1e3 }, lampStamp = -1e9, lampVersion = -1, sky = {}
  const eyeLamp = new Vector3(1e9, 0, 0)

  const loadImage = (source, options = {}) => new ImageBitmapLoader().setOptions({ imageOrientation: options.flip ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...options.size && { resizeWidth: options.size[0] ?? options.size, resizeHeight: options.size[1] ?? options.size } }).loadAsync(source).then(image => {
    const map = new Texture(image)
    map.flipY = false
    map.generateMipmaps = true
    map.minFilter = LinearMipmapLinearFilter
    map.wrapS = map.wrapT = RepeatWrapping
    map.anisotropy = 4
    map.needsUpdate = true
    return map
  })

  function setTime(next) {
    date = next
    const position = solar(date)
    const to = direction(position)
    uniforms.sun.value.set(...to)
    const light = graded(position, to, book.update(to))
    uniforms.sunColor.value.set(...light.sun)
    light.ambient.forEach((c, i) => uniforms.ambient.value[i].set(...c))
    for (const name of ['skyTint', 'sunShift', 'skyShift']) uniforms[name].value.set(...light[name])
    uniforms.night.value = uniforms.dusk.value = lampHour(position.elevation)
    uniforms.cloudFrame.value.set(...cloudFrame(to, position.elevation, uniforms.night.value))
    uniforms.season.value = yearDay(date)
    uniforms.exposure.value = light.exposure
    sunMoved = true
    sky = { ...position, night: uniforms.night.value }
    return sky
  }

  function adopt(node, content) {
    const { origin, step, groups, vertices, indices, instances, sparks } = content
    const center = [0, 1, 2].map(k => (node.low[k] + node.high[k]) / 2)
    const meshes = []
    let shape
    if (vertices.length) {
      shape = shapeOf(content)
      for (const { layer, start, count } of groups) {
        const part = groups.length === 1 ? shape : new BufferGeometry()
        if (part !== shape) {
          part.setAttribute('words', shape.attributes.words)
          part.setIndex(shape.index)
        }
        part.setDrawRange(start, count)
        const mesh = new Mesh(part, kit.layers[layer])
        mesh.frustumCulled = mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false
        mesh.matrixWorld.copy(layoutOf(origin, step, center, layer === 1 ? Math.max(.012, node.error * 1.6 + .01) : 0))
        meshes.push({ mesh, layer, triangles: count / 3 })
      }
    }
    const dry = groups.find(g => g.layer === 4)?.start ?? indices.length
    let caster
    if (dry) {
      const part = new BufferGeometry()
      part.setAttribute('words', shape.attributes.words)
      part.setIndex(shape.index)
      part.setDrawRange(0, dry)
      caster = new Mesh(part, kit.cast)
      caster.frustumCulled = caster.matrixAutoUpdate = caster.matrixWorldAutoUpdate = false
      caster.matrixWorld.copy(layoutOf(origin, step, center, 0))
    }
    if (sparks.length) {
      const points = new Points(new BufferGeometry(), kit.spark), count = sparks.length / 12
      points.geometry.setAttribute('lampAt', whole(new InterleavedBufferAttribute(new InterleavedBuffer(new Uint16Array(sparks.buffer), 6), 4, 0)))
      points.geometry.setAttribute('flux', whole(new InterleavedBufferAttribute(new InterleavedBuffer(sparks, 12), 4, 8)))
      points.geometry.setDrawRange(0, count)
      points.matrixWorld.copy(layoutOf(content.glints.origin, content.glints.step, center, 0))
      points.frustumCulled = points.matrixAutoUpdate = points.matrixWorldAutoUpdate = false
      meshes.push({ mesh: points, after: kit.spark, triangles: 0 })
    }
    if (content.lamps.some((v, i) => i % 16 === 15 && v > 0)) {
      const points = new Points(new BufferGeometry(), kit.halo), buffer = new InterleavedBuffer(content.lamps, 16)
      for (const [name, at] of [['lampAt', 0], ['lampGlow', 4], ['lampRun', 12]]) points.geometry.setAttribute(name, new InterleavedBufferAttribute(buffer, 4, at))
      points.geometry.setDrawRange(0, content.lamps.length / 16)
      points.frustumCulled = points.matrixAutoUpdate = points.matrixWorldAutoUpdate = false
      meshes.push({ mesh: points, after: kit.halo, triangles: 0 })
    }
    const bytes = vertices.byteLength + indices.byteLength + sparks.byteLength
    node.tile = { caster, meshes, shape, bytes, plants: plants.plant(instances, content.plants), lamps: content.lamps }
    memory += bytes
    version++
    nodes.set(node.file, node)
    return bytes
  }

  function release(node) {
    const { meshes, bytes, plants: bed, shape, caster } = node.tile
    caster?.geometry.dispose()
    for (const { mesh } of meshes) mesh.geometry.dispose()
    shape?.dispose()
    bed?.free()
    node.tile = undefined
    memory -= bytes
    version++
    nodes.delete(node.file)
  }

  const asked = new Map()
  function want(node, urgency) {
    asked.set(node.file, node)
    stream.want(node.file, node.bytes, urgency)
  }

  function open(node) {
    const state = pages.get(node.page) ?? { tries: 0, after: 0 }
    pages.set(node.page, state)
    if (state.busy || performance.now() < state.after) return
    state.busy = true
    fetch(base + node.page + (state.tries ? '?retry=' + state.tries : '')).then(response => response.ok ? response.json() : Promise.reject(response.status)).then(children => {
      node.children = unfold(children).map(child => prepare(child, node.depth + 1, node))
      pages.delete(node.page)
    }).catch(() => {
      state.busy = false
      state.after = performance.now() + Math.min(12000, 500 * 2 ** state.tries++)
    })
  }

  function receive(limit) {
    let spent = 0
    while (spent < limit) {
      const next = stream.take()
      if (!next) break
      const model = asked.get(next.key)
      asked.delete(next.key)
      if (model?.model) {
        plants.adopt(model.index, model.part, shapeOf(next.content), next.content.groups, layoutOf(next.content.origin, next.content.step, [0, 0, 0], 0))
        spent += next.content.vertices.byteLength + next.content.indices.byteLength
        version++
      } else if (model && !model.tile) spent += adopt(model, next.content)
    }
    return spent
  }

  function trim() {
    if (memory < settings.memory) {
      relaxed = Math.max(1, relaxed * .995)
      return
    }
    const old = [...nodes.values()].filter(n => n.used < frame - 30 && n.depth > 3).sort((a, b) => a.used - b.used)
    for (const node of old) {
      if (memory < settings.memory * .9) return
      release(node)
    }
    if (memory > settings.memory) relaxed = Math.min(6, relaxed * 1.02)
  }

  const boxes = ({ low, high }) => {
    for (const { normal, constant } of view.planes) {
      if (normal.x * (normal.x > 0 ? high[0] : low[0]) + normal.y * (normal.y > 0 ? high[1] : low[1]) + normal.z * (normal.z > 0 ? high[2] : low[2]) + constant < 0) return false
    }
    return true
  }

  function put(target, camera, meshes, [x, y, w, h], clear) {
    stage.children = meshes
    renderer.setRenderTarget(target)
    target.viewport.set(x, y, w, h)
    target.scissor.set(x, y, w, h)
    target.scissorTest = true
    renderer.setRenderTarget(target)
    if (clear) renderer.clear()
    renderer.render(stage, camera)
  }

  const cascades = reaches.map(() => ({ center: new Vector3(1e9, 0, 0), version: -1, stamp: -1e9 }))
  const lens = new OrthographicCamera()
  lens.matrixAutoUpdate = lens.matrixWorldAutoUpdate = false
  const spin = new Matrix4(), up = new Vector3(0, 1, 0), side = new Vector3(), rise = new Vector3()

  function castShadows(eye, forward, now, all) {
    const { sun } = uniforms
    if (sun.value.y < -.03) return
    side.crossVectors(up, sun.value).normalize()
    rise.crossVectors(sun.value, side)
    uniforms.sunTurn.value.set(side.x, side.y, side.z, rise.x, rise.y, rise.z, sun.value.x, sun.value.y, sun.value.z)
    if (sunMoved) for (const c of cascades) c.version = -1
    sunMoved = false
    let done = 0
    const order = cascades.map((c, i) => i).sort((a, b) => (cascades[a].version < 0 ? -1 : 0) - (cascades[b].version < 0 ? -1 : 0) || cascades[a].stamp - cascades[b].stamp)
    for (const i of order) {
      const c = cascades[i], reach = reaches[i]
      const aim = corner.copy(eye).addScaledVector(forward, reach * .55)
      const u = aim.dot(side), v = aim.dot(rise), w = eye.dot(sun.value)
      const drift = Math.hypot(u - c.center.x, v - c.center.y)
      const stale = c.version !== version && now - c.stamp > (i < 2 ? 250 : 700)
      if (!all && c.version >= 0 && drift < reach * .22 && !stale) continue
      const texel = reach * 2 / settings.shadow
      c.center.set(Math.round(u / texel) * texel, Math.round(v / texel) * texel, w)
      c.version = version
      c.stamp = now
      const span = uniforms.spans.value[i] = 2 * Math.min(6500, reach * 1.6 / Math.max(.12, sun.value.y) + 260)
      Object.assign(lens, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0, far: span })
      lens.updateProjectionMatrix()
      spin.makeBasis(side, rise, sun.value)
      lens.matrixWorld.copy(spin).setPosition(corner.copy(side).multiplyScalar(c.center.x).addScaledVector(rise, c.center.y).addScaledVector(sun.value, w + span / 2))
      lens.matrixWorldInverse.copy(lens.matrixWorld).invert()
      view.setFromProjectionMatrix(clip.multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse))
      const near = last.drawn.filter(boxes)
      const meshes = []
      for (const { tile: { caster } } of near) if (caster) {
        caster.material = kit.cast
        meshes.push(caster)
      }
      sideBeds.fill(near, eye, 1e4 / Math.max(1, reach / 12), { coarsest: Math.min(4, i), smallest: i > 3 ? 40 : 4 })
      meshes.push(...sideBeds.meshes(kit.castPlant))
      const s = settings.shadow
      put(depthTarget, lens, meshes, [i % 3 * s, Math.floor(i / 3) * s, s, s], true)
      if (!all && ++done > 0) break
    }
    cascades.forEach((c, i) => uniforms.cascades.value[i].set(c.center.x - eye.dot(side), c.center.y - eye.dot(rise), c.version < 0 ? .001 : reaches[i], c.center.z - eye.dot(sun.value)))
  }

  const above = new OrthographicCamera()
  above.matrixAutoUpdate = above.matrixWorldAutoUpdate = false
  function surveyLand(eye, now, all) {
    land.forEach((level, i) => {
      const drift = Math.hypot(eye.x - level.center.x, eye.z - level.center.y)
      const stale = level.version !== version && now - level.stamp > 600 + i * 500
      if (!all && drift < level.span * .12 && !stale) return
      if (!all && i && land[0].stamp === now) return
      const texel = level.span / level.size * 8
      level.center.set(Math.round(eye.x / texel) * texel, Math.round(eye.z / texel) * texel)
      level.version = version
      level.stamp = now
      const half = level.span / 2
      Object.assign(above, { left: -half, right: half, top: half, bottom: -half, near: 0, far: 700 })
      above.updateProjectionMatrix()
      above.matrixWorld.makeBasis(new Vector3(1, 0, 0), new Vector3(0, 0, 1), new Vector3(0, 1, 0)).setPosition(level.center.x, 600, level.center.y)
      above.matrixWorld.elements[8] = 0
      above.matrixWorldInverse.copy(above.matrixWorld).invert()
      view.setFromProjectionMatrix(clip.multiplyMatrices(above.projectionMatrix, above.matrixWorldInverse))
      const near = last.drawn.filter(({ low, high }) => high[0] > level.center.x - half && low[0] < level.center.x + half && high[2] > level.center.y - half && low[2] < level.center.y + half)
      const meshes = []
      for (const { tile: { caster, meshes: parts } } of near) {
        if (caster) {
          caster.material = kit.land
          meshes.push(caster)
        }
        for (const { mesh, layer } of parts) if (layer === 4) {
          mesh.material = kit.landWater
          meshes.push(mesh)
        }
      }
      sideBeds.fill(near, eye, i ? 300 : 1500, { coarsest: 2, smallest: i ? 4 : 3 })
      meshes.push(...sideBeds.meshes(kit.landPlant))
      renderer.setClearColor(0x2e3022, 0)
      put(level.target, above, meshes, [0, 0, level.size, level.size], true)
      renderer.setClearColor(white, 0)
      uniforms[i ? 'farFrame' : 'landFrame'].value.set(level.center.x, level.center.y, level.span, level.span / level.size)
      if (i && uniforms.night.value > 0) glow.draw(renderer, helper, last.drawn)
      level.lit = uniforms.night.value
    })
    if (uniforms.night.value > 0 && land[1].lit !== uniforms.night.value) {
      glow.draw(renderer, helper, last.drawn)
      land[1].lit = uniforms.night.value
    }
  }

  const pupil = new PerspectiveCamera()
  pupil.matrixAutoUpdate = pupil.matrixWorldAutoUpdate = false
  pupil._reversedDepth = deep
  function reversed(work) {
    if (!deep) return work()
    renderer.state.buffers.depth.setReversed(true)
    const result = work()
    renderer.state.buffers.depth.setReversed(false)
    return result
  }
  function look(target, camera) {
    pupil.matrixWorld.copy(camera.matrixWorld)
    pupil.matrixWorldInverse.copy(camera.matrixWorldInverse)
    const from = camera.projectionMatrix.elements, to = pupil.projectionMatrix.copy(camera.projectionMatrix).elements
    if (deep) for (let i = 0; i < 4; i++) to[i * 4 + 2] = (from[i * 4 + 3] - from[i * 4 + 2]) / 2
    renderer.setRenderTarget(target)
    reversed(() => {
      renderer.clear()
      renderer.render(stage, pupil)
    })
  }

  let film, glows = []
  function targets(width, height) {
    if (film?.width === width && film.height === height) return
    film?.dispose()
    for (const { raw, soft } of glows) raw.dispose(), soft.dispose()
    film = new WebGLRenderTarget(width, height, { type: HalfFloatType, samples: settings.samples, magFilter: LinearFilter, minFilter: LinearFilter, generateMipmaps: false, resolveDepthBuffer: false })
    if (deep) film.depthTexture = new DepthTexture(width, height, FloatType)
    glows = settings.glow.map(divisor => {
      const scratch = () => new WebGLRenderTarget(Math.ceil(width / divisor), Math.ceil(height / divisor), { type: HalfFloatType, depthBuffer: false, magFilter: LinearFilter, minFilter: LinearFilter })
      return { raw: scratch(), soft: scratch() }
    })
  }
  const blur = kit.blur
  blur.uniforms = { frameMap: { value: null }, texel: { value: new Vector2() }, stage: { value: 0 } }
  const smear = triangle(blur)

  function mirrorOf(width, height) {
    const target = new WebGLRenderTarget(width, height, { type: HalfFloatType, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, resolveDepthBuffer: false })
    if (deep) target.depthTexture = new DepthTexture(width, height, FloatType)
    return target
  }

  function paint(target, mesh) {
    stage.children = [mesh]
    renderer.setRenderTarget(target)
    renderer.render(stage, helper)
  }

  function spreadGlow() {
    const { frameMap, texel, stage } = blur.uniforms
    let input = film
    glows.forEach(({ raw, soft }, i) => {
      frameMap.value = input.texture
      texel.value.set(1 / input.width, 1 / input.height)
      stage.value = i ? 1 : 0
      paint(raw, smear)
      frameMap.value = raw.texture
      texel.value.set(1 / raw.width, 1 / raw.height)
      stage.value = 2
      paint(soft, smear)
      input = soft
    })
    ;[uniforms.smallGlow.value, uniforms.mediumGlow.value, uniforms.largeGlow.value] = glows.map(g => g.soft.texture)
  }

  function aimDome(camera) {
    const m = camera.matrixWorld.elements, px = camera.projectionMatrix.elements[0], py = camera.projectionMatrix.elements[5]
    uniforms.lookAlong.value.set(m[0] / px, m[4] / py, -m[8], m[1] / px, m[5] / py, -m[9], m[2] / px, m[6] / py, -m[10])
  }

  function dress(tiles, skip) {
    const meshes = []
    let triangles = 0
    for (const { tile } of tiles) for (const { mesh, layer, after, triangles: n } of tile.meshes) {
      if (layer !== undefined && layer === skip || after && !uniforms.night.value) continue
      mesh.material = after ?? kit.layers[layer]
      mesh.renderOrder = turns[mesh.material.name]
      meshes.push(mesh)
      triangles += n
    }
    return { meshes, triangles }
  }

  const distance = ({ low, high }, eye) => Math.hypot(Math.max(low[0] - eye.x, 0, eye.x - high[0]), Math.max(low[1] - eye.y, 0, eye.y - high[1]), Math.max(low[2] - eye.z, 0, eye.z - high[2]))
  const nearestFirst = (tiles, eye) => tiles.map(tile => [distance(tile, eye), tile]).sort((a, b) => a[0] - b[0]).map(([, tile]) => tile)

  const inTurn = meshes => meshes.sort((a, b) => a.renderOrder - b.renderOrder)

  let mirror
  const glass = new PerspectiveCamera(), cut = new Plane(), edge = new Vector4(), far = new Vector4()
  glass.matrixAutoUpdate = glass.matrixWorldAutoUpdate = false
  function reflect(camera, width, height) {
    const eye = camera.position
    const level = waterLevel?.(eye.x + facing.x * 40, eye.z + facing.z * 40) ?? 0
    const near = eye.y > level + .05 && eye.y - level < 160
    uniforms.mirrorLevel.value.set(level, near && last.drawn.some(n => n.tile.meshes.some(m => m.layer === 4) && boxes(n)) ? 1 : 0)
    if (!uniforms.mirrorLevel.value.y) return
    const w = Math.round(width / 3), h = Math.round(height / 3)
    if (mirror?.width !== w || mirror.height !== h) {
      mirror?.dispose()
      mirror = mirrorOf(w, h)
    }
    const m = camera.matrixWorld.elements
    glass.matrixWorld.set(m[0], -m[4], m[8], m[12], -m[1], m[5], -m[9], 2 * level - m[13], m[2], -m[6], m[10], m[14], 0, 0, 0, 1)
    glass.position.set(m[12], 2 * level - m[13], m[14])
    glass.matrixWorldInverse.copy(glass.matrixWorld).invert()
    glass.projectionMatrix.copy(camera.projectionMatrix)
    cut.set(up, -level + .03).applyMatrix4(glass.matrixWorldInverse)
    edge.set(cut.normal.x, cut.normal.y, cut.normal.z, cut.constant)
    const p = glass.projectionMatrix.elements
    far.set((Math.sign(edge.x) + p[8]) / p[0], (Math.sign(edge.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14])
    edge.multiplyScalar(2 / edge.dot(far))
    aimDome(glass)
    view.setFromProjectionMatrix(clip.multiplyMatrices(glass.projectionMatrix, glass.matrixWorldInverse))
    uniforms.mirrorView.value.copy(clip)
    p[2] = edge.x
    p[6] = edge.y
    p[10] = edge.z + 1
    p[14] = edge.w
    const scale = h * p[5] / 2
    const { drawn } = choose(root, { eye: [m[12], 2 * level - m[13], m[14]], scale, tolerance: settings.tolerance * 2, inView: boxes, frame, want: (node, urgency) => want(node, Math.min(3, urgency * .02)), open: () => {} })
    const seen = nearestFirst(drawn.filter(n => n.high[1] > level && boxes(n)), eye)
    const { meshes } = dress(seen, 4)
    mirrorBeds.fill(seen, eye, scale, { coarsest: 2, smallest: 7 })
    meshes.push(...mirrorBeds.meshes(kit.plant, () => turns.plant), dome)
    uniforms.lens.value = scale
    uniforms.mirrorMap.value = null
    stage.children = inTurn(meshes)
    look(mirror, glass)
    uniforms.mirrorMap.value = mirror.texture
    uniforms.lens.value = height * camera.projectionMatrix.elements[5] / 2
  }

  let opened = false, drawable = false
  const sharp = () => last.blur <= roughShare * renderer.domElement.height * 1.05 && !plants.bare
  const settled = () => (uniforms.night.value <= 0 || !lamps.busy && lampVersion === version) && (uniforms.sun.value.y < -.03 || cascades.every(c => c.version === version)) && land.every(l => l.version === version)
  const facing = new Vector3(), ahead = new Vector3(), counts = {}
  function render(camera, { settle = false } = {}) {
    frame++
    const now = performance.now()
    renderer.info.reset()
    camera.updateMatrixWorld()
    camera.getWorldDirection(facing)
    const { width, height } = renderer.domElement
    targets(width, height)
    receive(settle ? Infinity : settings.upload)
    const scale = height * camera.projectionMatrix.elements[5] / 2
    uniforms.lens.value = scale
    const eye = camera.position
    uniforms.anchor.value.copy(eye)
    uniforms.murk.value = hazeAt(eye.y, uniforms.night.value)
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    view.setFromProjectionMatrix(clip)
    last = choose(root, { eye: [eye.x, eye.y, eye.z], scale, tolerance: settings.tolerance * relaxed, inView: boxes, frame, want, open, rough: roughShare * height })
    opened ||= sharp()
    if (opened && !root.tile) want(root, 1e6)
    plants.wanted((file, bytes, index, part) => want({ file, bytes, model: true, index, part }, part ? 6 : 60))
    stream.pump(Math.min(last.blur, 60) / 8)
    trim()
    if (!drawable) return true
    castShadows(eye, facing, now, settle)
    surveyLand(eye, now, settle)
    if (uniforms.night.value > 0) {
      ahead.copy(eye).addScaledVector(facing, 6)
      if (settle || !lamps.busy && now - lampStamp > 200 && (lampVersion !== version || eyeLamp.distanceTo(ahead) > 1.5)) {
        lamps.begin(last.drawn, eye, ahead)
        lampStamp = now
        lampVersion = version
        eyeLamp.copy(ahead)
      }
      counts.lamps = lamps.advance(settle ? Infinity : settings.lampBudget) ?? counts.lamps
    }
    view.setFromProjectionMatrix(clip)
    reflect(camera, width, height)
    view.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    const seen = nearestFirst(last.drawn.filter(boxes), eye)
    const { meshes, triangles } = dress(seen)
    counts.plants = mainBeds.fill(seen, eye, scale)
    meshes.push(...mainBeds.meshes(kit.plant, order => order < 2 ? -1 : turns.plant))
    aimDome(camera)
    meshes.push(dome)
    stage.children = inTurn(meshes)
    look(film, camera)
    if (uniforms.dusk.value > 0) spreadGlow()
    uniforms.frameMap.value = film.texture
    paint(null, finish)
    Object.assign(counts, { bare: plants.bare, tiles: seen.length, blur: last.blur, held: nodes.size, memory, missing: last.missing, pending: stream.pending, relaxed, triangles })
    return last.missing > 0 || stream.pending > 0 || !settled()
  }

  renderer.sortObjects = false
  renderer.debug.checkShaderErrors = false
  function inspectShaders() {
    const gl = renderer.getContext()
    for (const { program } of renderer.info.programs) if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const faults = gl.getAttachedShaders(program).map(shader => gl.getShaderInfoLog(shader)).filter(Boolean)
      throw Error('Shader failed to compile. ' + (faults.join('\n') || gl.getProgramInfoLog(program)))
    }
  }

  async function drawn() {
    const gl = renderer.getContext(), fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    gl.flush()
    while (gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED && !gl.isContextLost()) await new Promise(resolve => setTimeout(resolve, 8))
    gl.deleteSync(fence)
  }

  const shelve = names => names.flatMap(name => [fill('photos', name, images['photo ' + name]), ...weaves.includes(name) ? [fill('weaves', name, images['weave ' + name])] : []])

  function bake() {
    return crafts.flatMap(({ textures }, i) => Object.entries(textures).map(async ([name, file]) => {
      const map = await loadImage(base + file)
      map.wrapS = map.wrapT = ClampToEdgeWrapping
      renderer.initTexture(map)
      uniforms[bakeName(i, name)].value = map
    }))
  }

  async function warm() {
    const [sprays, bark, clouds] = await Promise.all([loadImage(images.leaves), loadImage(images.bark), loadImage(images.clouds), ...shelve(openingPhotos)])
    clouds.wrapT = ClampToEdgeWrapping
    uniforms.cloudField.value = clouds
    uniforms.sprays.value = sprays
    uniforms.bark.value = bark
    const shape = shapeOf({ vertices: new Uint32Array(12), indices: new Uint16Array(3) })
    shape.setAttribute('slot', new Uint32BufferAttribute([0, 0, 0], 1))
    const flat = triangle().geometry
    const camera = new OrthographicCamera()
    targets(renderer.domElement.width, renderer.domElement.height)
    const sparkle = new BufferGeometry()
    sparkle.setAttribute('lampAt', whole(new BufferAttribute(new Uint16Array(4), 4)))
    sparkle.setAttribute('flux', whole(new BufferAttribute(new Uint8Array(4), 4)))
    const aura = new BufferGeometry()
    for (const name of ['lampAt', 'lampGlow', 'lampRun']) aura.setAttribute(name, new BufferAttribute(new Float32Array(4), 4))
    const onto = async (target, list, geometry, Kind = Mesh) => {
      const scene = new Scene()
      scene.children = list.map(m => Object.assign(new Kind(geometry, m), { frustumCulled: false }))
      renderer.setRenderTarget(target)
      const compile = () => renderer.compileAsync(scene, camera)
      const done = target === film || target === small ? reversed(compile) : compile()
      renderer.setRenderTarget(null)
      await done
      trials.push(() => {
        renderer.setRenderTarget(target)
        renderer.setScissorTest(!target)
        if (!target) renderer.setScissor(0, 0, 1, 1)
        const draw = () => renderer.render(scene, camera)
        if (target === film || target === small) reversed(draw)
        else draw()
        renderer.setScissorTest(false)
      })
    }
    const trials = [], small = mirrorOf(4, 4)
    await Promise.all([
      onto(small, [...kit.layers, kit.plant], shape), onto(small, [kit.dome], flat),
      onto(film, [...kit.layers, kit.plant], shape), onto(film, [kit.dome], flat), onto(film, [kit.spark], sparkle, Points), onto(film, [kit.halo], aura, Points), onto(depthTarget, [kit.cast, kit.castPlant], shape),
      onto(land[0].target, [kit.land, kit.landWater, kit.landPlant], shape), onto(null, [kit.post], flat), onto(glows[0].raw, [blur], flat),
    ])
    inspectShaders()
    for (const trial of trials) {
      trial()
      renderer.setRenderTarget(null)
      await drawn()
    }
    small.depthTexture?.dispose()
    small.dispose()
    drawable = true
  }

  async function refine() {
    const show = loadImage(images.sprays).then(map => {
      renderer.initTexture(map)
      uniforms.sprays.value.dispose()
      uniforms.sprays.value = map
    })
    const sharpen = loadImage(images.sky, { size: [settings.clouds, settings.clouds / 4] }).then(map => {
      map.wrapT = ClampToEdgeWrapping
      renderer.initTexture(map)
      uniforms.cloudField.value.dispose()
      uniforms.cloudField.value = map
    })
    const kindle = loadImage(images.streetlight, { size: profile === 'compact' ? 1024 : 2048 }).then(map => {
      renderer.initTexture(map)
      uniforms.streetChart.value = map
      uniforms.streetReady.value = 1
    })
    await loadImage(images.meridian, { size: profile === 'compact' ? 2048 : 4096 }).then(map => {
      renderer.initTexture(map)
      uniforms.meridian.value = map
      uniforms.meridianReady.value = 1
    })
    await Promise.all([show, sharpen, kindle, ...shelve(photos.filter(name => !openingPhotos.includes(name))), ...bake()])
  }

  return {
    deep, warm, refine, render, setTime, uniforms, counts, settings,
    tick(seconds) { uniforms.clock.value = seconds % 3600 },
    get status() { return { sharp: sharp(), missing: last.missing, blur: last.blur, settled: settled(), pending: stream.pending, failing: stream.failing, downloaded: stream.downloaded } },
    get sky() { return sky },
    get drawn() { return last.drawn },
    invalidate() { sunMoved = true; version++; for (const l of land) l.version = -1 },
  }
}
