export function haze(height, night) {
  const y = Math.max(0, height)
  return (night ? .00119 : .00096) / (1 + (y / 62) ** 2) + .00006 / (1 + (y / 2500) ** 2)
}

export const hazeGLSL = `(
  mix(.00096,.00119,night)/(1.+pow(max(0.,cameraPosition.y)/62.,2.))+
  .00006/(1.+pow(max(0.,cameraPosition.y)/2500.,2.))
)`
