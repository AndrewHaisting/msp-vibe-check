const day = .00096, evening = .00119, upper = .00006
const lowHeight = 62, highHeight = 2500

export function haze(height, night) {
  const y = Math.max(0, height)
  return (night ? evening : day) / (1 + (y / lowHeight) ** 2) + upper / (1 + (y / highHeight) ** 2)
}

export const hazeGLSL = `(
  mix(${day},${evening},night)/(1.+pow(max(0.,cameraPosition.y)/${lowHeight}.,2.))+
  ${upper}/(1.+pow(max(0.,cameraPosition.y)/${highHeight}.,2.))
)`
