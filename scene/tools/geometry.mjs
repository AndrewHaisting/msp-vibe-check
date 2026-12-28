import { geometryCatalog, tiledGeometry } from './compiled.mjs'
import { residentTiles } from '../engine/resident.js'
import { build } from 'esbuild'
import { Scene, Matrix4, BoxGeometry, Mesh, Vector3, Texture } from 'three'

export async function study() {
  const script = await build({
    stdin: {
      resolveDir: import.meta.dirname + '/..',
      contents: `
  export { surveyDecks, walkingDeck } from './geography/floors.js'
  export { masonry } from './library/masonry.js'
  export { bridge } from './bridge.js'
  export { buildingMaterials } from './library/building.js'
  export { city } from './engine/city.js'
  export { crossings } from './reach.js'
  export { materials } from './model.js'
  export { terrain } from './river/terrain.js'
  export { floorHeight } from './geography/ground.js'
  export { parkFloor, inPark } from './geography/parkway-grade.js'
  export { slope } from './bank.js'
`,
    },
    bundle: true,
    target: 'node22',
    platform: 'node',
    minify: true,
    loader: { '.bin': 'binary', '.glsl': 'text', '.webp': 'empty', '.jpg': 'empty', '.avif': 'empty' },
    format: 'esm',
    write: false,
  })
  const lib = await import(
    'data:text/javascript;base64,' + Buffer.from(script.outputFiles[0].contents).toString('base64')
  )
  const catalog = await geometryCatalog()
  const { tiles, sites } = catalog
  const scene = model(lib, residentTiles(tiles, sites))
  const structures = await tiledGeometry(page => ['section', 'riveted', 'profile', 'wearing', 'lining', 'aluminum', 'ashlar'].includes(page.surface), catalog)
  scene.add(structures)
  return { lib, scene, catalog }
}
function model(lib, resident) {
  const scene = new Scene(),
    other = new Scene()
  lib.terrain(other)
  lib.slope(other, null)
  lib.surveyDecks(resident.tiles)
  const m = lib.materials(() => new Texture())
  lib.city(scene, {}, { cast() {}, instances() {} }, resident)
  resident.mount(scene, { ...lib.masonry(scene, { value: 0 }), ...lib.buildingMaterials(m, { value: 0 }) })
  for (const name of ['bridge', 'crossings']) {
    lib[name](scene, m)
  }
  const sign = new Mesh(new BoxGeometry(19.5, 30, 4))
  sign.position.set(0.36, 20, 2.78)
  sign.rotation.y = 0.32
  sign.name = 'sign'
  scene.add(sign)
  scene.updateMatrixWorld()
  return scene
}
export function triangles(scene, add) {
  const world = new Matrix4(),
    a = new Vector3(),
    b = a.clone(),
    c = b.clone()
  scene.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry.attributes.position || obj.userData.moving) return
    const p = obj.geometry.attributes.position,
      idx = obj.geometry.index?.array
    const end = idx?.length ?? p.count
    const count = obj.isInstancedMesh ? obj.count : 1
    for (let j = 0; j < count; j++) {
      if (obj.isInstancedMesh) {
        obj.getMatrixAt(j, world)
        world.premultiply(obj.matrixWorld)
      } else world.copy(obj.matrixWorld)
      for (let i = 0; i < end; i += 3) {
        a.fromBufferAttribute(p, idx ? idx[i] : i).applyMatrix4(world)
        b.fromBufferAttribute(p, idx ? idx[i + 1] : i + 1).applyMatrix4(world)
        c.fromBufferAttribute(p, idx ? idx[i + 2] : i + 2).applyMatrix4(world)
        add(a, b, c, obj.name)
      }
    }
  })
}
