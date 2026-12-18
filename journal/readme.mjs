import { readFileSync, writeFileSync } from 'node:fs'

const file = new URL('./README.md', import.meta.url)
const { $defs } = JSON.parse(readFileSync(new URL('./schema.json', import.meta.url)))
const code = value => '`' + value + '`'

// The reference covers author input during begin/end. The CLI fills these fields.
const supplied = new Set(['id', 'timestamp', 'usage', 'commits', 'researchRefs'])

function rows(name, prefix = '') {
  const { properties, required } = $defs[name]
  const lines = []
  for (const [key, property] of Object.entries(properties)) {
    if (supplied.has(key)) continue
    const field = property.$ref ? $defs[property.$ref.split('/').at(-1)] : property
    const description = property.description ?? field.description
    const needed = required.includes(key)
    if (!description && !needed) continue
    if (!description) throw Error('Missing description for ' + name + '.' + key)
    const choices = field.enum ?? field.items?.enum
    const values = choices ? ' ' + choices.map(code).join(', ') : ''
    lines.push('| ' + code(prefix + key) + ' | ' + (needed ? 'Required' : 'Optional') +
      ' | ' + description.replaceAll('|', '\\|') + values + ' |')
    if (key === 'findings') lines.push(...rows('finding', 'findings[].'))
  }
  return lines
}

export function renderReadme(text) {
  for (const name of ['decision', 'study']) {
    const start = '<!-- schema:' + name + ' -->'
    const end = '<!-- /schema:' + name + ' -->'
    if (text.split(start).length !== 2 || text.split(end).length !== 2 ||
        text.indexOf(end) < text.indexOf(start)) throw Error('Check README markers for ' + name)
    const table = ['| Field | In entry | Guidance |', '| --- | --- | --- |', ...rows(name)]
    text = text.slice(0, text.indexOf(start) + start.length) + '\n\n' +
      table.join('\n') + '\n\n' + text.slice(text.indexOf(end))
  }
  return text
}

if (process.argv[2] === '--write') writeFileSync(file, renderReadme(readFileSync(file, 'utf8')))
