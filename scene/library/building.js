import { fadeMaterial } from '../engine/reveal.js'
import { surface } from '../model.js'

export function worldMaterial(source) {
  const material = source.clone()
  const key = source.customProgramCacheKey(), compile = source.onBeforeCompile
  material.customProgramCacheKey = () => key + '|world'
  material.onBeforeCompile = shader => {
    compile.call(material, shader)
    shader.vertexShader = shader.vertexShader.replace('instanceMatrix[3].xy', '(modelMatrix*instanceMatrix[3]).xy')
  }
  return material
}

export function afterDark(material, night) {
  const key = material.customProgramCacheKey(), compile = material.onBeforeCompile
  material.customProgramCacheKey = () => key + '|after-dark'
  material.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer)
    shader.uniforms.evening = night
    shader.fragmentShader = 'uniform float evening;\n' + shader.fragmentShader.replace(
      '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance*=evening;')
  }
  return material
}

export function buildingMaterials(m, night) {
  const materials = {
    brickWall: worldMaterial(m.brick),
    stoneTrim: worldMaterial(m.stone),
    mortarBand: worldMaterial(m.mortar),
    stoneDisk: m.stone.clone(),
    roofVent: m.dark.clone(),
    towerPorch: surface(0x382d2e),
    towerRail: surface(0x907464),
    towerPanel: surface(0xd2a489),
    towerWindow: afterDark(surface(0x384052, { roughness: .31, emissive: 0xffcd75, emissiveIntensity: 1.33 }), night),
    bronzeFrame: surface(0x291f1c),
    schoolGlass: surface(0x26343b, { roughness: .26, metalness: .28 }),
    schoolRoom: afterDark(surface(0x41494d, { roughness: .32, emissive: 0xffbe73, emissiveIntensity: .57 }), night),
  }
  for (const paint of Object.values(materials)) fadeMaterial(paint)
  return materials
}
