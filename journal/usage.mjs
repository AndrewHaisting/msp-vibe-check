// Input includes cache hits and output includes reasoning.
export function validCounts(counts) {
  if (!counts) return false
  const { inputTokens, cachedInputTokens, outputTokens, reasoningTokens } = counts
  const values = [inputTokens, cachedInputTokens, outputTokens]
  if (reasoningTokens != null) values.push(reasoningTokens)
  return values.every(n => Number.isSafeInteger(n) && n >= 0) &&
    cachedInputTokens <= inputTokens && (reasoningTokens == null || reasoningTokens <= outputTokens)
}

// Old journals have no record of which studies shared the decision's interval.
// A citation alone says nothing about when the work happened.
export function exclusiveUsage({ usage, nestedStudyIds }, studies) {
  if (!nestedStudyIds || !validCounts(usage)) return null
  const remaining = { ...usage }
  for (const id of nestedStudyIds) {
    const part = studies.get(id)?.usage
    if (!validCounts(part)) return null
    if (part.basis === 'estimated') remaining.basis = 'estimated'
    remaining.inputTokens -= part.inputTokens
    remaining.cachedInputTokens -= part.cachedInputTokens
    remaining.outputTokens -= part.outputTokens
    if (part.reasoningTokens == null) delete remaining.reasoningTokens
    else if (remaining.reasoningTokens != null) remaining.reasoningTokens -= part.reasoningTokens
    if (!validCounts(remaining)) return null
  }
  return remaining
}
