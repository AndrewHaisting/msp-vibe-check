import { readFile, writeFile } from 'node:fs/promises'
import { differences } from './difference.mjs'

export function needsReview(delta) {
  return delta.fraction > .005 || delta.mean > 1
}

export async function saveCapture(path, image, deltas) {
  if (deltas && !deltas.some(needsReview) && process.env.RIVER_KEEP_ALL !== '1') return
  await writeFile(path, Buffer.from(image.split(',')[1], 'base64'))
}

export async function compareSheet(page, folder, against, name, sheet) {
  let deltas
  if (against) {
    const old = 'data:image/png;base64,' + await readFile(against + name, 'base64')
    deltas = await page.evaluate(differences, { ...sheet, old })
  }
  await saveCapture(folder + name, sheet.image, deltas)
  return deltas ?? []
}
