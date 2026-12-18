// Shared by the checker and future viewer. Keep the output as data, never HTML.
export function resolveCitation(sources, cite) {
  const [id, key] = cite.split('#')
  const source = sources.get(id)
  if (!source) throw Error('Unknown source ' + id)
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
      for (const citation of finding.citations) link(citation.cite)
    }
  }
  return { answers, sources: [...cited.values()] }
}
