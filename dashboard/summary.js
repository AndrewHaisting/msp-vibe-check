export function citedSources(catalog, entries) {
  const cited = new Set()
  JSON.stringify(entries, (key, value) => {
    if (key === 'cite') cited.add(String(value).split('#')[0])
    if (key === 'sourcesConsulted') value.forEach(id => cited.add(id))
    return value
  })
  return Object.fromEntries(catalog.filter(s => cited.has(s.id)).map(s => [s.id, s]))
}

export const inputs = ['prompt.md', 'project.md', 'agent-instructions.md', 'journal-instructions.md', 'schema.json']
export const imageFile = /\.(png|jpe?g|webp)$/i

export const tokenBudget = (info, followUps) =>
  followUps.findLast(f => f.tokenBudget)?.tokenBudget ?? info?.tokenBudget ?? null

export const tokenTotals = counts => counts && {
  spent: counts.inputTokens - counts.cachedInputTokens + counts.outputTokens,
  fresh: counts.inputTokens - counts.cachedInputTokens,
  cached: counts.cachedInputTokens,
  output: counts.outputTokens,
}
