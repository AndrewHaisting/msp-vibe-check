import { recipes } from './files.mjs'

export const places = await Promise.all(recipes.map(async path => (await import(path)).site))
