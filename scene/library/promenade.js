import { afterDark } from './building.js'
import { surface } from '../model.js'
import { anchorMaterials } from './anchors.js'
import { railingMaterials } from './quay-iron.js'
import { patina, seatMap } from './bronze.js'
import { vergeMaterial } from './sward.js'
import { spillLight } from './lamp-row.js'
import { underpass } from './suspension/underpass.js'
import { DataTexture, LinearFilter, RedFormat } from 'three'
import { fadeMaterial } from '../engine/reveal.js'
import { toSun } from '../environment/sky.js'
import { wallStart, wallEnd, inlandZ } from '../geography/parkway.js'
import { paving, sidewalk, seatFinish, asphalt, stone, lawn, revetment, trail } from './pavement.js'

function seatShade(material) {
  const data = new Uint8Array(1024)
  const span = wallEnd - wallStart
  const dx = -.474 * toSun.x / toSun.y
  const dz = .474 * toSun.z / toSun.y
  for (let i = 0; i < data.length; i++) {
    const x = wallStart + span * (i + .5) / data.length
    const width = dz + inlandZ(x) - inlandZ(x - dx)
    data[i] = Math.round(width * 170)
  }
  const edge = new DataTexture(data, data.length, 1, RedFormat)
  edge.minFilter = edge.magFilter = LinearFilter
  edge.needsUpdate = true
  const compile = material.onBeforeCompile
  const key = material.customProgramCacheKey()
  material.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer)
    shader.uniforms.penumbra = { value: edge }
    shader.fragmentShader = 'uniform highp sampler2D penumbra;\n' + shader.fragmentShader
      .replace('#include <lights_fragment_end>', `
        #include <lights_fragment_end>
        float seatX=vLocal.x-${wallStart};
        if(vStreet.x>160. && seatX>-.12 && seatX<${span}+.75){
          float t=seatX/${span};
          float shadeWidth=texture2D(penumbra,vec2(t,.5)).r*1.5;
          float spread=.017+.029*vStreet.w+.72*aa.y;
          float drift=min(vStreet.w/shadeWidth,1.)*${dx};
          float side=min(seatX-drift,${span}-seatX+drift+.18);
          float shade=smoothstep(-spread,spread,min(side,shadeWidth-vStreet.w));
          reflectedLight.directDiffuse*=1.-shade;
          reflectedLight.directSpecular*=1.-shade;
        }
      `)
  }
  material.customProgramCacheKey = () => key + '|seat shade'
}

export function promenade(m, night, clock) {
  const { lit, update } = spillLight(night)
  const floor = underpass(night)
  const imprints = seatMap()
  const map = m.stone.map
  const riverWalk = lit(paving(map, sidewalk, 0xffffff, { aggregate: m.aggregate }))
  seatShade(riverWalk)
  riverWalk.lampRow = update
  const materials = {
    wallPost: surface(0x364540),
    wallLantern: afterDark(surface(0xbaad87, { emissive: 0xffdc98, emissiveIntensity: 3.6 }), night),
    seatBronze: lit(patina(m.rail.map)),
    sward: vergeMaterial(lit, clock),
    riverWalk: floor(riverWalk),
    parkLawn: floor(lit(lawn(map, m.grass, m.chips, m.gravel))),
    quayWall: paving(map, revetment),
    curbStone: floor(paving(map, stone, 0xb6ae9e)),
    parkTrail: floor(lit(paving(map, trail))),
    parkRoad: floor(paving(map, asphalt)),
    seatStone: lit(paving(map, seatFinish, 0xffffff, { aggregate: m.aggregate, impressions: imprints.map })),
  }
  for (const material of Object.values(materials)) fadeMaterial(material)
  materials.seatStone.imprints = imprints
  return { ...materials, ...anchorMaterials(m, floor), ...railingMaterials(lit, m.rail.map) }
}
