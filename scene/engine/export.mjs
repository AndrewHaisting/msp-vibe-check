import { publish } from './world.mjs'

const catalog = publish((key, body) => process.send({ key, body }))
process.send(catalog)
