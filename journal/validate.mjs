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

function validateFile(name, value) {
  const validate = ajv.getSchema('journal#/properties/' + name)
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
  let previous = start
  for (const timestamp of run.compactions ?? []) {
    const time = Date.parse(timestamp)
    if (!Number.isFinite(time) || time < previous || time > end)
      throw Error('Compaction is out of order or outside the run')
    previous = time
  }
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
  const copy = { study, prompts }
  if (refs.includes('launch')) copy.launch = entry.launch
  return copy
}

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
    for (const id of item.components) include('components', id, library)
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
    if (run.schemaVersion >= 3 && study.conclusion === undefined) throw Error('Missing conclusion for ' + study.id)
    promptLinks(study, messages, true)
    findings(study, local)
  }
  if (run.endedAt) validateFile('imports', entry.imports)
  const nested = new Set()
  for (const decision of decisions) {
    if (['kept', 'partially_kept'].includes(decision.outcome) && !decision.commits.length)
      throw Error(decision.id + ' needs a commit for a retained change. Without an edit, use unchanged, rejected or inconclusive.')
    if (run.schemaVersion < 3 && decision.frames?.some(frame => frame.pair))
      throw Error('Frame pairs require journal v3 or later')
    if (run.schemaVersion >= 3) {
      const files = new Set()
      for (const { file } of decision.frames ?? []) {
        if (files.has(file)) throw Error('Duplicate frame ' + file)
        files.add(file)
      }
    }
    promptLinks(decision, messages, true)
    subjects(decision, local)
    let previous = Date.parse(decision.startedAt)
    for (const id of decision.nestedStudyIds ?? []) {
      const study = studies.get(id)
      if (!study) throw Error(decision.id + ' references unknown nested study ' + id)
      if (nested.has(id)) throw Error(id + ' is nested in multiple decisions')
      const start = Date.parse(study.startedAt ?? study.timestamp)
      const end = Date.parse(study.timestamp)
      if (!(start >= previous && end <= Date.parse(decision.timestamp)))
        throw Error(id + ' overlaps another study or falls outside ' + decision.id)
      nested.add(id)
      previous = end
    }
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
        validateFile(name, entry[name])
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
