import { readFileSync, writeFileSync } from 'node:fs'

const file = new URL('./README.md', import.meta.url)
const { $defs } = JSON.parse(readFileSync(new URL('./schema.json', import.meta.url)))
const code = value => '`' + value + '`'

// Lifecycle fields are covered by the workflow and telemetry sections.
const metadata = new Set(['id', 'timestamp', 'usage', 'commits', 'startedAt', 'timeBasis', 'reconstructed'])
const resolve = field => field?.$ref ? $defs[field.$ref.split('/').at(-1)] : field

function rows(schema, prefix = '') {
  const lines = []
  for (const [key, property] of Object.entries(schema.properties)) {
    if (!prefix && metadata.has(key)) continue
    const field = resolve(property)
    const description = property.description ?? field.description
    if (!description) throw Error('Missing description for ' + prefix + key)
    let input = schema.required?.includes(key) ? 'Required' : 'Optional'
    if (schema.then?.required?.includes(key)) input = 'Conditional'
    if (['title', 'question'].includes(key)) input = 'At begin'
    // The CLI requires a conclusion for new studies. Older archives may omit it.
    if (key === 'conclusion') input = 'Required'
    if (key === 'researchRefs') input = 'Defaults to []'
    if (key === 'nestedStudyIds') input = 'Automatic'
    const item = resolve(field.items)
    const choices = field.enum ?? item?.enum
    const values = choices ? ' ' + choices.map(code).join(', ') : ''
    lines.push('| ' + code(prefix + key) + ' | ' + input +
      ' | ' + description.replaceAll('|', '\\|') + values + ' |')
    if (item?.properties && !(prefix && key === 'measurements'))
      lines.push(...rows(item, prefix + key + '[].'))
  }
  return lines
}

export function renderReadme(text) {
  for (const name of ['decision', 'study']) {
    const start = '<!-- schema:' + name + ' -->'
    const end = '<!-- /schema:' + name + ' -->'
    if (text.split(start).length !== 2 || text.split(end).length !== 2 ||
        text.indexOf(end) < text.indexOf(start)) throw Error('Check README markers for ' + name)
    const table = ['| Field | Author input | Guidance |', '| --- | --- | --- |', ...rows($defs[name])]
    text = text.slice(0, text.indexOf(start) + start.length) + '\n\n' +
      table.join('\n') + '\n\n' + text.slice(text.indexOf(end))
  }
  return text
}

if (process.argv[2] === '--write') writeFileSync(file, renderReadme(readFileSync(file, 'utf8')))
