import { fileURLToPath } from 'node:url'
import { globSync } from 'node:fs'

const folder = new URL('./', import.meta.url)
export const recipes = globSync('*/recipe.mjs', { cwd: fileURLToPath(folder) })
  .sort().reverse().map(path => new URL(path, folder))
