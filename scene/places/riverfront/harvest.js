import * as T from 'three'
import * as F from '../../library/finishes.js'
import { encodeTone } from '../../compile/soup.js'

const swatches = {
  cement: [[.40, .38, .345], F.CONCRETE], red: [[.33, .15, .095], F.BRICK], iron: [[.55, .60, .57], F.STEEL],
  grass: [[.10, .13, .045], F.TURF], chips: [[.24, .17, .10], F.SOIL], gravel: [[.30, .28, .25], F.BALLAST], aggregate: [[.42, .40, .37], F.CONCRETE],
}
const white = new T.Color(1, 1, 1)
const has = (mesh, ...names) => names.every(name => mesh.geometry.attributes[name])
const ignored = mesh => mesh.material.blending === T.AdditiveBlending || has(mesh, 'root') || has(mesh, 'cell') || has(mesh, 'centerSize') || has(mesh, 'launch') || mesh.geometry.isInstancedBufferGeometry

function masonry(course) {
  const c = Math.abs(course)
  if (course < 0) return course > -2 ? [F.RIVETED, 0] : course > -10 ? [F.GLASS, 0] : [F.PLAIN, 0]
  if (c < .01) return [F.PLAIN, 0]
  if (c < .19) return [F.BRICK, 0]
  return c <= 2.5 ? [F.STONE, Math.round(c * 100)] : [F.CONCRETE, 0]
}

const byte = v => Math.round((v - Math.floor(v)) * 255)

function crafted(mesh, craftFor) {
  const { material, geometry: { attributes: { uv } } } = mesh, { folds, space, mask, ...craft } = material.userData.craft
  const variants = (mask ? ['float finishMask=0.;', 'float finishMask=1.;'] : ['']).map(prefix => craftFor({ ...craft, coat: prefix + craft.coat }, (space ?? mesh).matrixWorld))
  const colors = material.vertexColors && mesh.geometry.attributes.color, base = material.color, place = new T.Matrix4()
  return (i, instance, tint) => {
    if (mesh.isInstancedMesh) mesh.getMatrixAt(instance, place)
    const shade = colors ? [colors.getX(i), colors.getY(i), colors.getZ(i)] : [1, 1, 1], at = place.elements
    const [a, b] = folds ? [Math.round(255 * Math.abs(2 * (uv.getX(i) - Math.floor(uv.getX(i))) - 1)), Math.round(255 * (1 - uv.getY(i)))] : [byte(at[14] * .143), byte(at[12] * .143)]
    return { rgb: [base.r * tint.r * shade[0], base.g * tint.g * shade[1], base.b * tint.b * shade[2]], ...variants[mask?.({ x: at[12], y: at[13], z: at[14] }) ? 1 : 0], a, b }
  }
}

function roofHeading({ position, uv }, i) {
  for (const j of [i + 1, i - 1]) {
    if (j < 0 || j >= position.count) continue
    const x = position.getX(j) - position.getX(i), z = position.getZ(j) - position.getZ(i), u = uv.getX(j) - uv.getX(i), v = uv.getY(j) - uv.getY(i)
    const span = x * x + z * z, across = (x * u + z * v) / span, along = (z * u - x * v) / span
    if (Math.abs(Math.hypot(across, along) - 1) < .02) return Math.round((Math.atan2(-along, across) / (Math.PI / 2) % 1 + 1) % 1 * 255)
  }
  return 0
}

function painter(mesh, craftFor) {
  const { material, geometry } = mesh
  const at = geometry.attributes
  const seed = Math.abs(Math.round(mesh.matrixWorld.elements[12] * 7 + mesh.geometry.attributes.position.count * 13)) & 255
  if (has(mesh, 'strata')) return i => ({ rgb: [.12, .14, .05], finish: F.GROUND, seed: Math.round(127 + 127 * Math.max(-1, Math.min(1, at.strata.getX(i)))), a: Math.min(255, Math.max(0, at.strata.getY(i) * 2)), b: Math.round(Math.max(at.strata.getZ(i) * 100, 0)) })
  if (has(mesh, 'front', 'paint')) return i => {
    const kind = Math.round(at.front.getX(i))
    const rgb = [at.paint.getX(i), at.paint.getY(i), at.paint.getZ(i)]
    if (kind === -2) return { rgb, finish: F.MEMBRANE, seed: at.front.getY(i) & 255, a: 0, b: 100, heading: roofHeading(at, i) }
    if (kind === 11) return { rgb, finish: F.GLOW, seed: 1, a: 90, b: 40 }
    if (kind < 0 || kind === 5) return { rgb, finish: F.PLAIN, seed: at.front.getY(i) & 255, a: 0, b: 0 }
    return { rgb, finish: F.FACADE, facade: kind, seed: at.front.getY(i) & 15 }
  }
  if (has(mesh, 'layoutData')) return i => ({ rgb: pathTone(at.layoutData.getW(i)), finish: F.PATH, seed: Math.round(at.layoutData.getW(i)), a: 128 + 127 * Math.max(-1, Math.min(1, at.layoutData.getX(i) / Math.max(.1, Math.abs(at.layoutData.getZ(i))))), b: Math.min(255, Math.abs(at.layoutData.getZ(i)) * 8) })
  if (has(mesh, 'coating', 'finish') || mesh.instanceColor && has(mesh, 'finish')) return (i, instance, tint) => {
    const k = mesh.isInstancedMesh ? instance : i
    const glow = Math.abs(at.finish.getX(k)), light = at.finish.getY(k), course = at.finish.getZ(k)
    const rgb = mesh.isInstancedMesh ? [tint.r, tint.g, tint.b] : [at.coating.getX(i), at.coating.getY(i), at.coating.getZ(i)]
    if (glow > .6) return { rgb, finish: F.GLOW, seed: 1, a: 40, b: Math.min(255, glow * 8) }
    const [finish, b] = masonry(course)
    return { rgb: rgb.map(c => c * light), finish, seed, a: finish === F.GLASS ? 0 : 25, b: finish === F.GLASS ? 55 : b }
  }
  if (material.isShaderMaterial) {
    const name = mesh.name
    if (/falling water/.test(name)) return () => ({ rgb: [.8, .85, .9], finish: F.FOAM, seed: 1, a: 0, b: 0 })
    if (/wearing course/.test(name)) return () => ({ rgb: [.105, .1, .095], finish: F.ASPHALT, seed, a: 30, b: 0 })
    if (/Wire/.test(name)) return () => ({ rgb: [.2, .2, .2], finish: F.MESH, seed, a: 0, b: 0 })
    if (/Amber/.test(name)) return () => ({ rgb: [.8, .38, .03], finish: F.GLASS, seed, a: 0, b: 90 })
    if (/glass|curtain/.test(name)) return () => ({ rgb: [.2, .25, .28], finish: F.GLASS, seed, a: 0, b: 55 })
    if (/stainless|aluminum/.test(name)) return () => ({ rgb: [.62, .62, .62], finish: F.STEEL, seed, a: 5, b: 0 })
    if (/vaults/.test(name)) return () => ({ rgb: [.40, .32, .235], finish: F.STONE, seed, a: 45, b: 61 })
    if (/lamp light/.test(name)) return
    return () => ({ rgb: [.4, .37, .32], finish: F.CONCRETE, seed, a: 25, b: 0 })
  }
  const lit = material.emissive && material.emissiveIntensity * Math.max(material.emissive.r, material.emissive.g, material.emissive.b) > .35
  if ((material.userData.craft?.coat || material.userData.craft?.glow) && !lit) return crafted(mesh, craftFor)
  const emissive = material.emissive ? Math.max(material.emissive.r, material.emissive.g, material.emissive.b) * material.emissiveIntensity : 0
  const [swatch, textured] = swatches[material.map?.name] ?? [[1, 1, 1]]
  if (material.map && !swatches[material.map.name] && !material.map.isCanvasTexture && !material.map.isDataTexture) return
  const smooth = material.metalness > .3 || material.roughness < .5
  const finish = textured ?? (material.metalness > .3 ? F.STEEL : F.PLAIN)
  const base = material.color
  const worn = finish === F.STEEL ? (smooth ? 4 : 14) : 18
  return (i, instance, tint) => {
    const color = material.vertexColors && at.color ? [at.color.getX(i), at.color.getY(i), at.color.getZ(i)] : [1, 1, 1]
    const rgb = [base.r * color[0] * tint.r * swatch[0], base.g * color[1] * tint.g * swatch[1], base.b * color[2] * tint.b * swatch[2]]
    if (emissive > .35 && !material.emissiveMap) {
      const e = material.emissive, peak = Math.max(e.r, e.g, e.b)
      return { rgb: [e.r / peak * tint.r, e.g / peak * tint.g, e.b / peak * tint.b], finish: F.GLOW, seed: material.userData.look ?? 1, a: 45, b: Math.min(255, emissive * 9) }
    }
    return { rgb, finish, seed, a: worn, b: 0 }
  }
}

const dark = [.105, .1, .095], pale = [.42, .39, .345], stone = [.36, .325, .28]
const tones = { 0: pale, 1: dark, 2: [.10, .095, .09], 3: pale, 4: [.3, .26, .2], 5: dark, 6: dark, 7: [.24, .22, .19], 8: stone, 9: [.30, .19, .13], 10: dark, 11: [.55, .47, .34], 12: stone, 14: [.26, .24, .21], 15: [.10, .16, .045], 17: dark, 18: [.30, .19, .13] }
export const pathTone = kind => tones[Math.round(kind)] ?? pale

function hang(mesh, halo) {
  const at = new T.Matrix4(), tint = new T.Color()
  for (let n = 0; n < mesh.count; n++) {
    mesh.getMatrixAt(n, at)
    mesh.getColorAt(n, tint)
    at.premultiply(mesh.matrixWorld)
    halo(at.elements.slice(12, 15), tint.toArray(), at.getMaxScaleOnAxis())
  }
}

function crafter(workshop) {
  const frames = new Map()
  return (craft, matrix) => {
    const e = matrix.elements, frame = { origin: e.slice(12, 15), turn: [0, 1, 2, 4, 5, 6, 8, 9, 10].map(i => e[i]) }, key = JSON.stringify(frame)
    if (!frames.has(key)) frames.set(key, workshop(frame))
    return frames.get(key)(craft)
  }
}

export function harvest(root, { soup, halo, workshop }) {
  const craftFor = crafter(workshop)
  const position = new T.Vector3(), normal = new T.Vector3(), matrix = new T.Matrix4(), turn = new T.Matrix3(), tint = new T.Color()
  const skipped = new Map(), standin = root.userData.standins?.tyler
  root.traverse(mesh => {
    if (!mesh.isMesh || mesh === standin || !mesh.geometry.attributes.position?.count) return
    if (mesh.material.userData.halo) return hang(mesh, halo)
    const paint = ignored(mesh) ? undefined : painter(mesh, craftFor)
    if (!paint) return skipped.set(mesh.name || mesh.material.type, (skipped.get(mesh.name || mesh.material.type) ?? 0) + 1)
    const { attributes, index } = mesh.geometry
    soup.source = mesh
    const count = attributes.position.count
    const range = mesh.geometry.drawRange
    const corners = Math.min(index?.count ?? count, range.count === Infinity ? Infinity : range.start + range.count)
    const instances = mesh.isInstancedMesh ? mesh.count : 1
    for (let n = 0; n < instances; n++) {
      matrix.copy(mesh.matrixWorld)
      if (mesh.isInstancedMesh) {
        mesh.getMatrixAt(n, normalMatrix)
        matrix.multiply(normalMatrix)
      }
      const flipped = matrix.determinant() < 0
      turn.getNormalMatrix(matrix)
      tint.copy(white)
      if (mesh.instanceColor) mesh.getColorAt(n, tint)
      const first = soup.vertices
      for (let i = 0; i < count; i++) {
        position.fromBufferAttribute(attributes.position, i).applyMatrix4(matrix)
        if (attributes.normal) normal.fromBufferAttribute(attributes.normal, i).applyMatrix3(turn).normalize()
        else normal.set(0, 1, 0)
        const p = paint(i, n, tint)
        let { a = 0, b = 0, seed = 0 } = p
        if (p.facade !== undefined) {
          const v = i, uv = attributes.uv
          seed = p.facade << 4 | p.seed
          a = Math.round(uv.getX(v)) & 255
          b = Math.round(uv.getY(v)) & 255
          soup.vertex([position.x, position.y, position.z], [normal.x, normal.y, normal.z], encodeTone(...p.rgb), p.finish, seed, a, b)
          soup.traits[(soup.vertices - 1) * 12 + 7] = Math.round(uv.getX(v)) >> 8 | Math.round(uv.getY(v)) >> 8 << 4
          continue
        }
        soup.vertex([position.x, position.y, position.z], [normal.x, normal.y, normal.z], encodeTone(...p.rgb), p.finish, seed, a, b)
        if (p.heading !== undefined) soup.traits[(soup.vertices - 1) * 12 + 3] = p.heading
      }
      for (let i = range.start; i + 2 < corners; i += 3) {
        const [a, b, c] = index ? [index.getX(i), index.getX(i + 1), index.getX(i + 2)] : [i, i + 1, i + 2]
        soup.join(first + a, first + (flipped ? c : b), first + (flipped ? b : c))
      }
    }
  })
  return skipped
}
const normalMatrix = new T.Matrix4()
