import * as T from 'three'
import concrete from './assets/concrete_wall_007_diff.webp'
import concreteN from './assets/concrete_wall_007_nor_gl.webp'
import brick from './assets/red_brick_03_diff.webp'
import brickN from './assets/red_brick_03_nor_gl.webp'
import steel from './assets/rusty_metal_02_diff.webp'
import steelN from './assets/rusty_metal_02_nor_gl.webp'

export const V = (x, y, z) => new T.Vector3(x, y, z)
export function seedRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export const rand = seedRandom(41923)

export function surface(color, options = {}) {
  return new T.MeshStandardMaterial({ color, roughness: 0.85, ...options })
}
export function canvasMap(width, height, draw) {
  const el = document.createElement('canvas')
  el.width = width
  el.height = height
  draw(el.getContext('2d'))
  const tex = new T.CanvasTexture(el)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
export function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const obj = new T.Mesh(geometry, material)
  obj.position.set(x, y, z)
  obj.castShadow = obj.receiveShadow = true
  parent.add(obj)
  return obj
}

export async function materials() {
  const loader = new T.TextureLoader()
  const [cement, cementN, red, redN, iron, ironN] = await Promise.all(
    [concrete, concreteN, brick, brickN, steel, steelN].map(async (url, i) => {
      const t = await loader.loadAsync(url)
      if (!(i % 2)) t.colorSpace = T.SRGBColorSpace
      t.wrapS = t.wrapT = T.RepeatWrapping
      t.anisotropy = 4
      return t
    }),
  )
  function textured(color, map, normalMap, span, roughness = 0.89, metalness = 0.03) {
    const mat = surface(color, {
      map,
      normalMap,
      roughness,
      metalness,
      normalScale: new T.Vector2(0.55, 0.55),
    })
    mat.onBeforeCompile = (s) => {
      if (map === iron)
        s.fragmentShader = s.fragmentShader.replace(
          '#include <map_fragment>',
          `
        vec3 wear=texture2D(map,vMapUv).rgb;
        diffuseColor.rgb*=mix(vec3(.6,.68,.65),wear,.32);
      `,
        )
      s.vertexShader = s.vertexShader.replace(
        '#include <uv_vertex>',
        `
        #include <uv_vertex>
        #ifdef USE_INSTANCING
        vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        vec2 meters=abs(normal.x)>.9 ? size.zy : (abs(normal.y)>.9 ? size.xz : size.xy);
        vMapUv = uv*meters/${span.toFixed(2)} + instanceMatrix[3].xy*.13;
        vNormalMapUv=vMapUv;
        #endif`,
      )
    }
    mat.customProgramCacheKey = () => String(span)
    return mat
  }
  return {
    stone: textured(0xffeccf, cement, cementN, 5),
    mortar: textured(0xb9bec0, cement, cementN, 5),
    brick: textured(0xf2dfce, red, redN, 2.6),
    rail: textured(0x62a2ba, iron, ironN, 1.25, 0.36, 0.35),
    girder: textured(0x8bbbcc, iron, ironN, 4, 0.62, 0.18),
    dark: surface(0x18252a),
    rust: surface(0x402f28),
    glass: surface(0x36404a, { roughness: 0.22 }),
  }
}

export function batch(parent) {
  const batches = new Map()
  const boxShape = new T.BoxGeometry(),
    pole = new T.CylinderGeometry(0.5, 0.5, 1, 8)
  const bulb = new T.SphereGeometry(0.5, 8, 6)
  const up = V(0, 1, 0)
  function place(shape, mat, pos, size, rotation = new T.Quaternion(), tint = 0xffffff) {
    const key = shape.uuid + mat.uuid
    if (!batches.has(key)) batches.set(key, { shape, mat, items: [] })
    batches.get(key).items.push([new T.Matrix4().compose(pos, rotation, size), new T.Color(tint)])
  }
  function box(mat, x, y, z, w, h, d, tint, angle = 0) {
    place(boxShape, mat, V(x, y, z), V(w, h, d), new T.Quaternion().setFromAxisAngle(up, angle), tint)
  }
  function beam(mat, a, b, width, round = false) {
    const from = V(...a),
      to = V(...b),
      delta = to.clone().sub(from)
    place(
      round ? pole : boxShape,
      mat,
      from.lerp(to, 0.5),
      V(width, delta.length(), width),
      new T.Quaternion().setFromUnitVectors(up, delta.normalize()),
    )
  }
  function sphere(mat, x, y, z, size) {
    place(bulb, mat, V(x, y, z), V(size, size, size))
  }
  function finish() {
    for (const { shape, mat, items } of batches.values()) {
      const obj = new T.InstancedMesh(shape, mat, items.length)

      let index = 0
      function write([matrix, color]) {
        obj.setMatrixAt(index, matrix)
        obj.setColorAt(index++, color)
      }
      if (shape.userData.twigs) {
        const shuffle = seedRandom(113)
        // Split by centimetre of radius once. A count can then hide the
        // subpixel tips without touching any instance buffers in flight.
        const buckets = Array.from({ length: 65 }, () => [])
        for (const item of items) {
          const e = item[0].elements
          buckets[Math.min(64, Math.floor(100 * Math.hypot(e[0], e[1], e[2])))].push(item)
        }
        const ends = (obj.userData.branchEnds = new Uint32Array(buckets.length))
        for (let j = buckets.length - 1; j >= 0; j--) {
          const set = buckets[j]
          for (let k = set.length - 1; k > 0; k--) {
            const partner = Math.floor(shuffle() * (k + 1))
            const tmp = set[partner]
            set[partner] = set[k]
            set[k] = tmp
          }
          set.forEach(write)
          ends[j] = index
        }
      } else items.forEach(write)
      obj.castShadow = !mat.isMeshBasicMaterial
      obj.receiveShadow = true
      parent.add(obj)
    }
    batches.clear()
  }
  return { place, box, beam, sphere, finish }
}
