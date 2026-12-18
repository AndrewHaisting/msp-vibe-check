import { readFileSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'
import Ajv from 'ajv/dist/2020.js'
import addFormats from 'ajv-formats'
import { decisionView, resolveCitation, unknownId } from './citations.mjs'

const schema = JSON.parse(readFileSync(new URL('./schema.json', import.meta.url)))
const ajv = addFormats(new Ajv({ allErrors: true }))
ajv.addSchema(schema, 'journal')

function describeErrors(errors) {
  const messages = new Set()
  for (const { instancePath, keyword, message, params } of errors) {
    const prose = instancePath.match(/^(\/\d+\/(?:opportunity|evidence|approach|result))(?:\/\d+)?$/)
    if (prose && ['oneOf', 'type', 'contains', 'minItems'].includes(keyword)) {
      messages.add(prose[1] + ' must be nonblank text or an array of strings and at least one {text, cite} link')
      continue
    }
    const detail = keyword === 'enum' ? 'expected one of ' + params.allowedValues.join(', ')
      : keyword === 'additionalProperties' ? 'unexpected property ' + params.additionalProperty : message
    messages.add(instancePath + ' ' + detail)
  }
  return [...messages].join('\n')
}

// Validate v1 records in place, retaining their original classifications.
const legacy = structuredClone(schema)
legacy.$defs.run.properties.schemaVersion.const = 1
legacy.$defs.study.required.push('directions')
legacy.$defs.study.properties.findings.minItems = 1
legacy.$defs.finding.required.push('citations')
legacy.$defs.finding.properties.citations.minItems = 1
legacy.$defs.finding.properties.citations.items.required.push('via')
legacy.$defs.decision.required.push('type')
legacy.$defs.decision.properties.type = {
  enum: ['addition', 'refinement', 'fix', 'optimization', 'investigation', 'verification'],
}
for (const kind of ['decision', 'study'])
  legacy.$defs[kind].properties.scope = { $ref: '#/$defs/components' }
ajv.addSchema(legacy, 'legacy')

function validateFile(name, value, version = 2) {
  const validate = ajv.getSchema((version === 1 ? 'legacy' : 'journal') + '#/properties/' + name)
  if (!validate(value)) throw Error((name === 'prompts' ? 'inputs/follow-ups' : name) + '.json ' + describeErrors(validate.errors))
}

function index(items, name) {
  const map = new Map()
  for (const item of items) {
    if (map.has(item.id)) throw Error('Duplicate ' + name + ' ID ' + item.id)
    map.set(item.id, item)
  }
  return map
}

function checkUsage({ id, usage }) {
  if (!usage) return
  if (usage.cachedInputTokens > usage.inputTokens || usage.reasoningTokens > usage.outputTokens)
    throw Error(id + ' has inconsistent token counts')
}

function catalog(components, sources) {
  validateFile('components', components)
  validateFile('sources', sources)
  return { components: index(components, 'component'), sources: index(sources, 'source') }
}

function timeline({ run, decisions, research, prompts }) {
  const start = Date.parse(run.startedAt)
  const end = run.endedAt ? Date.parse(run.endedAt) : Infinity
  if (run.endedAt && !decisions.length) throw Error('Finished runs require at least one decision')
  for (const group of [decisions, research, prompts]) {
    let last = start
    for (const item of group) {
      if (!item.timestamp && !item.startedAt) continue
      const time = Date.parse(item.timestamp)
      const from = Date.parse(item.startedAt ?? item.timestamp)
      if (!Number.isFinite(time) || from < start || from > time || time < last || time > end)
        throw Error(item.id + ' is out of order or outside the run')
      last = time
    }
  }
}

function promptLinks(item, prompts, launch) {
  for (const ref of item.promptRefs ?? []) {
    const prompt = prompts.get(ref)
    if (ref === 'launch' && launch) continue
    if (!prompt || Date.parse(prompt.timestamp) > Date.parse(item.timestamp))
      throw Error(item.id + ' references an unknown or later prompt ' + ref)
  }
}

function imported(ref, runs) {
  const [id, key] = ref.split('/')
  const entry = runs.get(id)
  const study = entry?.research.find(s => s.id === key)
  if (!study || !entry.run.endedAt) throw Error('Unknown research ' + ref)
  const refs = study.promptRefs ?? []
  const prompts = entry.prompts.filter(p => refs.includes(p.id))
  // Imported v1 studies must fit the destination's single component list.
  const { scope, ...current } = study
  if (scope) current.components = [...new Set([...study.components, ...scope])]
  const copy = { study: current, prompts }
  if (refs.includes('launch')) copy.launch = entry.launch
  return copy
}

// A catalog can gain locators without invalidating earlier snapshots.
function mergeSource(a, b) {
  const { locators: old = {}, ...left } = a
  const { locators: added = {}, ...right } = b
  if (!isDeepStrictEqual(left, right)) throw Error('Conflicting definitions for ' + a.id)
  for (const [key, value] of Object.entries(added)) {
    if (Object.hasOwn(old, key) && !isDeepStrictEqual(old[key], value))
      throw Error('Conflicting locator ' + a.id + '#' + key)
  }
  return { ...left, locators: { ...old, ...added } }
}

// Resolve every dependency while the originating libraries are still available.
// The same traversal checks a finished archive using only its own files.
function snapshot(entry, runs, shared) {
  const { run, decisions, research, prompts } = entry
  const local = run.endedAt ? catalog(entry.components, entry.sources) : shared
  const used = { components: new Map(), sources: new Map() }
  const studies = index(research, 'research')
  const messages = index(prompts, 'prompt')
  const imports = {}
  function include(kind, id, library) {
    const value = library[kind].get(id)
    if (!value) throw unknownId(kind, id, library[kind])
    const prior = used[kind].get(id)
    if (!prior) used[kind].set(id, value)
    else if (!isDeepStrictEqual(prior, value)) {
      if (kind !== 'sources') throw Error('Conflicting definitions for ' + id)
      used.sources.set(id, mergeSource(prior, value))
    }
  }
  function subjects(item, library) {
    checkUsage(item)
    for (const id of [...item.components, ...(item.scope ?? [])]) include('components', id, library)
  }
  function findings(study, library) {
    subjects(study, library)
    for (const id of study.sourcesConsulted ?? []) include('sources', id, library)
    for (const finding of study.findings) {
      for (const { cite } of finding.citations ?? []) {
        const { source } = resolveCitation(library.sources, cite)
        include('sources', source.id, library)
      }
    }
  }
  for (const study of research) {
    promptLinks(study, messages, true)
    findings(study, local)
  }
  if (run.endedAt) validateFile('imports', entry.imports, run.schemaVersion)
  for (const decision of decisions) {
    const legacyCheck = run.schemaVersion === 1 && ['verification', 'investigation'].includes(decision.type)
    if (!legacyCheck && ['kept', 'partially_kept'].includes(decision.outcome) && !decision.commits.length)
      throw Error(decision.id + ' needs a commit for a retained change. Without an edit, use unchanged, rejected or inconclusive.')
    promptLinks(decision, messages, true)
    subjects(decision, local)
    for (const ref of decision.researchRefs) {
      if (!ref.includes('/') || studies.has(ref)) continue
      const [id, key] = ref.split('/')
      const copy = run.endedAt ? entry.imports[ref] : imported(ref, runs)
      if (!copy || id === run.id || copy.study.id !== key) throw Error('Unknown research ' + ref)
      promptLinks(copy.study, index(copy.prompts, 'prompt'), copy.launch)
      const origin = runs.get(id)
      const library = !run.endedAt && origin?.run.endedAt ? catalog(origin.components, origin.sources) : local
      findings(copy.study, library)
      studies.set(ref, copy.study)
      imports[ref] = copy
    }
    const library = new Map(local.sources)
    for (const [id, source] of used.sources) {
      const current = local.sources.get(id)
      library.set(id, current && current !== source ? mergeSource(source, current) : source)
    }
    const view = decisionView(decision, library, studies)
    for (const source of view.sources) {
      if (local.sources.has(source.id)) include('sources', source.id, local)
    }
  }
  if (run.endedAt && Object.keys(entry.imports).length !== Object.keys(imports).length)
    throw Error('Unused research imports')
  return { components: [...used.components.values()], sources: [...used.sources.values()], imports }
}

export function validateJournal(components, sources, runs) {
  const shared = catalog(components, sources)
  const archives = new Map()
  for (const [id, entry] of runs) {
    for (const name of ['run', 'decisions', 'research', 'prompts']) {
      try {
        validateFile(name, entry[name], entry.run.schemaVersion)
      } catch (error) {
        throw Error(id + ' — ' + error.message)
      }
    }
    if (entry.run.id !== id) throw Error('Run ID must match folder ' + id)
    checkUsage(entry.run)
    index(entry.decisions, 'decision')
    timeline(entry)
  }
  for (const [id, entry] of runs) {
    try {
      archives.set(id, snapshot(entry, runs, shared))
    } catch (error) {
      throw Error(id + ' — ' + error.message)
    }
  }
  return archives
}
