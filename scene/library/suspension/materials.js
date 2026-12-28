import { fadeMaterial } from '../../engine/reveal.js'
import { surface } from '../../model.js'
import { roadPaint, concrete, railPaint } from './finishes.js'
import { towerFinish } from './tower-light.js'
import { jacket, galvanised, banding } from './cable-light.js'
import { steelFinish } from './steel-light.js'
import { limestone } from './limestone.js'

function louver(night) {
  const shield = surface(0x574844, { metalness: 0.57, roughness: 0.38 })
  shield.onBeforeCompile = (s) => {
    s.uniforms.isDark = night
    s.fragmentShader =
      'uniform float isDark;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
       vec3 n=inverseTransformDirection(normal,viewMatrix);
       outgoingLight+=vec3(.73,.55,.371)*isDark*(.012+.29*max(0.,-n.y)+.087*max(.0,n.y));
       #include <opaque_fragment>
    `,
      )
  }
  return shield
}

function localMaterial(source) {
  const material = source.clone()
  material.onBeforeCompile = source.onBeforeCompile
  material.customProgramCacheKey = source.customProgramCacheKey
  return material
}

export function suspensionMaterials(m, night, time) {
  const glass = surface(0x83eee1, { roughness: 0.16, metalness: 0.18, emissive: 0x10ffde })
  glass.onBeforeRender = () => { glass.emissiveIntensity = night.value ? 5.85 : 0.069 }
  const materials = {
    deckConcrete: concrete(m, night),
    laneStripe: roadPaint(m, night),
    deckEnamel: railPaint(m, night),
    handrailZinc: surface(0x8f8979, { metalness: 0.78, roughness: 0.44 }),
    girderPaint: steelFinish(m, night, time),
    pierStone: limestone(m, night, time),
    stairTrim: surface(0x3c7c86, { roughness: 0.43, metalness: 0.26 }),
    islandRail: surface(0x9da6a9, { metalness: 0.57, roughness: 0.35 }),
    towerStone: towerFinish(m, night),
    plaqueBronze: surface(0x5a4130, { metalness: 0.57, roughness: 0.47 }),
    plaqueBrass: surface(0xb49264, { metalness: 0.69, roughness: 0.39 }),
    crownGlass: glass,
    towerZinc: surface(0x666c6a, { metalness: 0.72, roughness: 0.41 }),
    cableJacket: jacket(m, night),
    cableBand: banding(m, night),
    cableOxide: surface(0x6d5338, { metalness: 0.58, roughness: 0.628 }),
    cableSwivel: surface(0x958d81, { metalness: 0.73, roughness: 0.427 }),
    cableZinc: galvanised(m, night),
    poleBronze: surface(0x463f38, { roughness: 0.49, metalness: 0.46 }),
    floodZinc: surface(0xa6a9a8, { roughness: 0.286, metalness: 0.64 }),
    lampShield: louver(night),
    bearingSteel: localMaterial(m.girder),
    saddleRail: localMaterial(m.rail),
    railRust: m.rust.clone(),
  }
  for (const material of Object.values(materials)) {
    if (material !== glass) material.steady = localMaterial(material)
    fadeMaterial(material)
  }
  return materials
}
