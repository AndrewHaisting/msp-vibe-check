import { build } from 'esbuild'
import { Scene, Matrix4, BoxGeometry, Mesh, Vector3, Texture } from 'three'

// Generate the clearance field and verify flights against the very same
// meshes. Leave image data out of Node and omit the map when rebuilding it.
export async function study(withViewer = true) {
  const script = await build({
    stdin: {
      resolveDir: import.meta.dirname + '/..',
      contents: `
  export { structures } from './river/structures.js'
  export { bridge } from './bridge.js'
  export { city } from './city.js'
  export { crossings } from './reach.js'
  export { materials } from './model.js'
  export { terrain } from './river/terrain.js'
  export { floorHeight } from './river/ground.js'
  export { parkFloor, inPark } from './parkway/grade.js'
  export { streets } from './trails/streets.js'
  export { slope } from './bank.js'
  export { hillside } from './east-approach.js'
  export { constrain,flightFloor } from './navigation.js'
  ${withViewer ? "export * from '../viewer/voyage.js'" : ''}
  export * from './river/course.js'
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
  return { lib, scene: model(lib) }
}
function model(lib) {
  const scene = new Scene(),
    other = new Scene()
  lib.terrain(other)
  lib.slope(other, null)
  lib.hillside(other, { stone: { map: null } })
  lib.structures(scene)
  const m = lib.materials(() => new Texture())
  lib.city(scene, m, {}, { cast() {} })
  for (const name of ['bridge', 'crossings']) {
    lib[name](scene, m)
  }
  // The actual enamel and lights need a renderer. Reserve their entire frame.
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
  let n = 0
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
        n++
      }
    }
  })
  return n
}
