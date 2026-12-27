import { streetGrade, deckSections } from '../river/rail-bed.js'

export function streetBridge(visit) {
  for (const u of [0, -5.344, 5.344]) {
    const line = deckSections.map((t) => ({
      x: -216 + t + 0.006 * u,
      z: -102.56 + t * 0.006 - u,
      station: t + 20,
      y: streetGrade(t) + (u ? 0.121 : 0),
    }))
    visit(u ? 5 : 0, u ? 1.021 : 4.45, line, false)
  }
}
