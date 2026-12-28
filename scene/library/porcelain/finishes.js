import * as T from 'three'
import { fadeMaterial } from '../../engine/reveal.js'
import { surface } from '../../model.js'
import { maskShadows, shadeGlass } from './contacts.js'
import { finishSheet } from './sheets.js'
import { applyShadow } from './shade.js'
import { pleatPaint } from './paint.js'

function covered(shader) {
  for (const stage of ['vertex', 'fragment']) {
    const key = stage + 'Shader'
    for (const term of ['normal', 'color']) {
      const chunk = term + '_pars_' + stage
      shader[key] = shader[key].replace(
        '#include <' + chunk + '>',
        T.ShaderChunk[chunk].replaceAll('varying vec', 'centroid varying vec'),
      )
    }
  }
}

export function signMaterials(m, night) {
  const spill = new T.Texture(), sheet = new T.Texture()
  spill.channel = 1
  sheet.channel = 2
  function enamel(color, options, tint, gain = 1) {
    const mat = surface(color, options)
    mat.userData.enamel = true
    mat.onBeforeCompile = covered
    if (tint) {
      mat.emissive.set(tint).multiplyScalar(gain)
      mat.onBeforeRender = function () { this.emissiveIntensity = night.value }
    }
    return mat
  }
  function panel(color, options, tint, gain, porcelain = false) {
    const mat = enamel(color, options, tint, gain)
    mat.emissiveMap = spill
    if (porcelain) {
      mat.normalMap = sheet
      finishSheet(mat)
    }
    return mat
  }
  const plate = { metalness: .017, roughness: .44 }
  const pierMortar = m.mortar.clone()
  pierMortar.onBeforeCompile = m.mortar.onBeforeCompile
  pierMortar.customProgramCacheKey = m.mortar.customProgramCacheKey
  const paint = {
    columnIron: surface(0x403735, { roughness: .72, metalness: .38 }),
    angleIron: surface(0x665144, { roughness: .75, metalness: .48 }),
    relayBox: surface(0x8a8d83),
    pierMortar, oxide: m.dark.clone(),
    frameGreen: panel(0x248451, { roughness: .52, metalness: .19, side: T.DoubleSide }, 0x83ffb2, 1.51),
    frameClip: enamel(0x3c4941, { metalness: .54, roughness: .7 }),
    mintNeon: enamel(0xc8ead4, {}, 0x1affca, 3.9),
    ivoryNeon: enamel(0xeee5c2, {}, 0xfff68e, 4.9),
    redNeon: enamel(0x94372e, {}, 0xff1407, 4.7),
    capInk: enamel(0x342c21),
    flutedSilver: panel(0xffffff, {
      map: pleatPaint(), vertexColors: true, roughness: .67, metalness: .09, side: T.DoubleSide,
    }, 0xffd885, .64, true),
    capBack: enamel(0x2f2923, plate),
    capBevel: panel(0xc5c5bc, plate, 0xffdf99, .73, true),
    capBlack: panel(0x121824, plate, 0x9e9587, .083, true),
    backingPlate: enamel(0x39271d, plate),
    goldLeaf: panel(0xd69d31, plate, 0xff8947, .18, true),
    scarlet: panel(0xa30d22, plate, 0xde271b, .18, true),
    medallion: panel(0xf4efe1, { metalness: .1, roughness: .42 }, 0xffffff, .85),
    medallionInk: panel(0x17181a, { roughness: .52 }, 0xadd2da, .13),
    letterReturn: panel(0x301e16, { metalness: .22, roughness: .6 }, 0xb76f3c, .31),
    letterIvory: panel(0xfff3d7, { roughness: .44, metalness: .08, map: new T.Texture() }, 0xffdc7a, 2.58),
    brassSocket: enamel(0xffffff, { roughness: .49, metalness: .26, vertexColors: true }),
    frostedGlass: enamel(0xf4f4f2, { roughness: .36 }, 0xffce80, 6.4),
  }
  maskShadows(paint.letterIvory)
  shadeGlass(paint.frostedGlass)
  paint.frostedGlass.userData.keepLights = true
  for (const mat of Object.values(paint)) {
    if (mat.userData.enamel) applyShadow(mat)
    fadeMaterial(mat)
  }
  return paint
}
