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
  const foliage = fabric(T, light, { side: T.DoubleSide })
  const glyphs = fabric(T, light, { map: letters.map, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 })
  const tools = { make, light, letters }

  const built = []
  const grown = (surface, solid) => (...parts) => stage(() => {
    for (const part of parts) part(tools)
    const mesh = make.finish(surface, block)
    light.cast(mesh, solid)
    built.push(mesh)
  })
  const section = grown(skin, true), garden = grown(foliage, false)
  const marking = part => stage(() => {
    part(tools)
    const mesh = make.finish(paint, block)
    mesh.renderOrder = 1
    built.push(mesh)
  })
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
  stage(() => built.push(letters.finish(glyphs, block)))
  stage(() => light.bake())
  return () => {
    for (const mesh of built) mesh.geometry.dispose()
    for (const thing of [skin, paint, foliage, glyphs, letters.map, light]) thing.dispose()
  }
}
