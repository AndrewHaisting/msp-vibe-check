import { heading, toBlock, toRiver } from '../tyler/frame.js'
import { mason } from './tyler/mason.js'
import { fabric } from './tyler/fabric.js'
import { blockLight } from './tyler/light.js'
import { letterer } from './tyler/letters.js'
import { openGround, pavement, lotMarks, frontMarks } from './tyler/ground.js'
import { livefront, passage, northRow } from './tyler/front.js'
import { shed } from './tyler/shed.js'
import { bauhaus, patio, wingLoft } from './tyler/bauhaus.js'
import { lotLight, planting, alley } from './tyler/yard.js'
import { frost, westSheds, stacks, stacksYard } from './tyler/row.js'
import { avenue, avenueMarks, avenueShops, avenueFurniture, avenueTrees } from './tyler/central.js'
import { yards, streets, homes, grove, sectors } from './tyler/around.js'
import { utilities, signs, rearFence, tracks, wildEdge, lawns } from './tyler/works.js'

export default function tyler({ T, root, renderer, toSun, night, compact, stage }) {
  const block = new T.Group()
  const turn = new T.Matrix4().makeRotationY(heading)
  const [x, z] = toRiver(0, 0)
  block.position.set(x, 0, z)
  block.rotation.y = heading
  root.add(block)
  const make = mason(T), letters = letterer(T)
  const light = blockLight({ T, renderer, toSun, night, turn, compact })
  const skin = fabric(T, light)
  const paint = fabric(T, light, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, depthWrite: false })
  const foliage = fabric(T, light, { side: T.DoubleSide, leaves: true })
  const glyphs = fabric(T, light, { map: letters.map, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 })
  const tools = { make, light, letters }
  const shapes = { triangulate: path => T.ShapeUtils.triangulateShape(path.map(([x, z]) => new T.Vector2(x, z)), []) }

  const built = []
  function assemble(surface, parts, settle) {
    const waiting = [...parts]
    let steps
    function advance() {
      steps ??= waiting.shift()(tools, shapes)
      const limit = performance.now() + 3
      while (steps && performance.now() < limit) if (steps.next().done) steps = undefined
      return Boolean(steps || waiting.length)
    }
    stage(() => {
      if (steps || waiting.length) {
        advance()
        return true
      }
      return !make.build(3)
    })
    stage(() => {
      const mesh = make.finish(surface, block)
      if (!mesh) return
      built.push(mesh)
      settle?.(mesh)
    })
  }
  const section = (...parts) => assemble(skin, parts, mesh => light.cast(mesh))
  const garden = (...parts) => assemble(foliage, parts, mesh => light.cast(mesh, false))
  const marking = part => assemble(paint, [part], mesh => { mesh.renderOrder = 1 })
  const distant = (surface, ...parts) => assemble(surface, parts)
  stage(light.texture)
  stage(light.prepare)
  stage(light.open)
  section(openGround, pavement, avenue)
  marking(lotMarks)
  marking(frontMarks)
  marking(wingLoft)
  marking(avenueMarks)
  section(livefront)
  section(passage)
  section(northRow)
  section(shed)
  section(bauhaus)
  section(patio, lotLight)
  section(alley)
  section(frost)
  section(westSheds)
  section(stacks)
  section(utilities, signs)
  section(tracks, rearFence)
  section(avenueShops)
  section(avenueFurniture)
  garden(planting)
  garden(stacksYard)
  garden(avenueTrees)
  garden(wildEdge, lawns)
  distant(skin, yards, streets)
  for (let i = 0; i < sectors; i++) {
    distant(skin, homes(i))
    distant(foliage, grove(i))
  }
  stage(() => built.push(letters.finish(glyphs, block)))
  stage(() => renderer.initTexture(letters.map))
  stage(light.sortLamps)
  stage(light.bake)
  return () => {
    for (const mesh of built) mesh.geometry.dispose()
    for (const thing of [skin, paint, foliage, glyphs, letters.map, light]) thing.dispose()
  }
}
