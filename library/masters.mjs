import { readFile } from 'node:fs/promises'

const manifest = await readFile(new URL('SHA256SUMS', import.meta.url), 'utf8')
export const masters = new Map(manifest.trim().split('\n').map(line => {
  const [hash, path] = line.split(/\s+/)
  const [place, tool] = path.split('/')
  const alias = place === 'us-bank-stadium' ? 'stadium' : place
  return [alias + '-' + tool, { hash, path }]
}))
