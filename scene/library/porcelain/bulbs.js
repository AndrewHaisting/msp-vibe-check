import * as T from 'three'
import { seedRandom } from '../random.js'

export const globeHeight = .0185 - Math.cos(Math.PI - Math.asin(.013 / .0226)) * .0226

export function lightColors() {
  const random = seedRandom(9722), colorSample = seedRandom(17250)
  return () => {
    const gain = (1 - .21 * random()) * (random() < .022 ? .033 : 1)
    const tone = 1 - .225 * random()
    const tint = new T.Color(1, tone, tone * tone)
    const hue = colorSample()
    if (hue < .011) tint.lerp(new T.Color(.022, .87, .43), .86)
    else if (hue < .018) tint.lerp(new T.Color(.97, .01, .26), .86)
    return tint.multiplyScalar(gain)
  }
}
