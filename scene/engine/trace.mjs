import { getCallSites } from 'node:util'
import { fileURLToPath } from 'node:url'

const root = new URL('../../', import.meta.url)
const prefix = new URL('scene/places/', root).href
const base = fileURLToPath(root)
const names = new Map()

function source(frames, builder) {
  for (const { scriptName, lineNumber } of frames) {
    if (!scriptName.startsWith(prefix)) continue
    if (!names.has(scriptName)) names.set(scriptName, fileURLToPath(scriptName).slice(base.length))
    const file = names.get(scriptName)
    const label = builder.includes(' · ') ? builder : file + ' · ' + builder
    return label + ' · ' + file + ':' + lineNumber
  }
}

export function placementSource(builder) {
  return source(getCallSites(4), builder) ?? source(getCallSites(16), builder) ?? builder
}
