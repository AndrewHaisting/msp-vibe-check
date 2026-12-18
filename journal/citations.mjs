import { exclusiveUsage } from './usage.mjs'

// Suggest a single insertion, deletion, substitution or adjacent swap.
function closeId(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  if (a.length !== b.length) return a.length > b.length
    ? a.slice(i + 1) === b.slice(i) : b.slice(i + 1) === a.slice(i)
  return a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
}

export function unknownId(kind, id, catalog) {
  const label = kind === 'sources' ? 'Unknown source ' : 'unknown component '
  const match = [...catalog.keys()].find(key => closeId(id, key))
  return Error(label + id + (match ? '. Did you mean ' + match + '?' : '. See journal ' + kind))
}

// Shared by the checker and future viewer. Keep the output as data, never HTML.
export function resolveCitation(sources, cite) {
  const [id, key] = cite.split('#')
  const source = sources.get(id)
  if (!source) throw unknownId('sources', id, sources)
  const locator = key && Object.hasOwn(source.locators ?? {}, key) && source.locators[key]
  if (key && !locator) throw Error('Unknown locator ' + cite)
  return { source, href: locator?.url ?? source.url, locator: locator?.label }
}

export function decisionView(decision, sources, studies) {
  const cited = new Map()
  function link(cite) {
    const { source, href, locator } = resolveCitation(sources, cite)
    cited.set(source.id, source)
    return { sourceId: source.id, href, locator }
  }
  const answers = {}
  for (const field of ['opportunity', 'evidence', 'approach', 'result']) {
    const value = decision[field]
    const parts = Array.isArray(value) ? value : [value]
    answers[field] = parts.map(part => typeof part === 'string'
      ? { text: part }
      : { text: part.text, ...link(part.cite) })
  }
  for (const ref of decision.researchRefs) {
    const study = studies.get(ref)
    if (!study) throw Error('Unknown research ' + ref)
    for (const finding of study.findings) {
      for (const citation of finding.citations ?? []) link(citation.cite)
    }
  }
  return { answers, sources: [...cited.values()], exclusiveUsage: exclusiveUsage(decision, studies) }
}
