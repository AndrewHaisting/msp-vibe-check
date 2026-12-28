import { cachedCity } from './cache.mjs'

const catalog = await cachedCity((key, body) => process.send({ key, body }))
process.send(catalog)
