import { getCallSites } from 'node:util'
import { fileURLToPath } from 'node:url'

const root = new URL('../../', import.meta.url).href

export function placementSource(builder) {
  for (const frame of getCallSites(10)) {
    if (!frame.scriptName.startsWith(root + 'scene/places/')) continue
    const file = fileURLToPath(frame.scriptName).slice(fileURLToPath(root).length)
    return builder + ' · ' + file + ':' + frame.lineNumber
  }
  return builder
}
