import { createHash } from 'node:crypto'
import { places, publish } from './world.mjs'

const packets = {}
const programs = new Set()
const sites = publish((name, data) => {
  const key = createHash('sha256').update(data).digest('hex').slice(0, 16) + '-' + name
  packets[key] = data.toString('base64')
  return './' + key
}, places, programs)
process.stdout.write(JSON.stringify({ sites, packets, programs: [...programs] }))
