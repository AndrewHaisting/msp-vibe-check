import { MathUtils } from 'three'
// Freeze the d215a50 eyes independently of the surveyed grade and rail line.
export const original = [
  { pos: [39.2 + 2.83, 12.4 + 1.62, 45.6], bearing: -1.004, pitch: 0.026, fov: 33 },
  { pos: [4, 2.8, 139], bearing: 0.157, pitch: 0.057, fov: 24 },
  { pos: [51.2, 1.32, 128], bearing: -0.023, pitch: 0.006, fov: 35 },
]
export const evening = [
  { pos: [42.23, 14.4, 46.3], bearing: -0.98, pitch: 0.09, fov: 36.5 },
  { pos: [13.2, 1.85, 141], bearing: 0.094, pitch: 0.052, fov: 29.2 },
  { pos: [46.9, 1.55, 131], bearing: 0.009, pitch: 0.016, fov: 34 },
]
// Preserve d215a50's layout at every aspect. For the new views, track
// the sign toward the center until both it and the adjacent landmark fit.
// A fixed horizontal field of view then keeps that margin on taller screens.
export function framing(presets, index, aspect) {
  const { fov, bearing, pitch } = presets[index]
  if (presets === original) {
    const portrait = Math.max(0, 1 - aspect / 1.6)
    return {
      fov: fov * (1 + portrait * [1.25, 3.45, 1.86][index]),
      bearing: bearing + portrait * [0.36, 0.046, -0.33][index],
      pitch,
    }
  }
  const narrow = [0.69, 1.08, 1.04][index]
  const pan = MathUtils.clamp((1.68 - aspect) / (1.68 - narrow), 0, 1)
  const slope = Math.tan(MathUtils.degToRad(fov * 0.5)) * Math.max(1, narrow / aspect)
  const tall = MathUtils.clamp((0.79 - aspect) / 0.27, 0, 1)
  return {
    fov: MathUtils.radToDeg(2 * Math.atan(slope)),
    bearing: bearing + pan * [0.223, -0.036, -0.185][index],
    pitch: pitch - (index === 2 ? 0 : 0.028 * tall),
  }
}
