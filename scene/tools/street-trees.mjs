import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { coordinates, address } from '../globe.js'
import { species } from '../library/species.js'
import { toBlock, toRiver } from '../tyler/frame.js'
import { ring } from '../tyler/ring.js'

const inventory = 'https://services.arcgis.com/8df8p0NlLFEShl0r/arcgis/rest/services/MPRB_TreeInvtry2012MAY01/FeatureServer/0/query'
const kinds = Object.entries(species).filter(([, { inventory }]) => inventory).map(([kind, { inventory }]) => [kind, inventory])
const corners = [[ring.left, ring.top], [ring.right, ring.top], [ring.right, ring.bottom], [ring.left, ring.bottom]].map(([x, z]) => {
  const [wx, wz] = toRiver(x, z)
  return coordinates({ x: wx, y: 0, z: wz })
})
const lat = corners.map(p => p.lat), lon = corners.map(p => p.lon)
const box = [Math.min(...lon), Math.min(...lat), Math.max(...lon), Math.max(...lat)].map(v => v.toFixed(5)).join()

async function page(offset) {
  const query = new URLSearchParams({ geometry: box, geometryType: 'esriGeometryEnvelope', inSR: 4326, outSR: 4326, outFields: 'SPP,DBH,COND,Inv_Date', orderByFields: 'FID', resultOffset: offset, f: 'json' })
  const { features, exceededTransferLimit, error } = await (await fetch(inventory + '?' + query)).json()
  if (error) throw Error(error.message)
  return exceededTransferLimit ? [...features, ...await page(offset + features.length)] : features
}

const living = (await page(0)).filter(({ attributes: { DBH, COND } }) => DBH > 0 && !/^Dead/.test(COND)).map(({ attributes: { SPP, DBH, Inv_Date }, geometry }) => {
  const at = address(geometry.y, geometry.x), [x, z] = toBlock(at.x, at.z)
  return { x, z, trunk: DBH, year: new Date(Inv_Date).getUTCFullYear(), kind: kinds.find(([, name]) => SPP.startsWith(name))?.[0] }
}).filter(({ x, z }) => x > ring.left && x < ring.right && z > ring.top && z < ring.bottom)
const apart = living.filter(tree => living.filter(other => Math.hypot(tree.x - other.x, tree.z - other.z) < 2).length < 3)
const kept = apart.filter(tree => tree.kind).sort((a, b) => a.kind.localeCompare(b.kind) || a.x - b.x)
const rows = kept.map(({ kind, x, z, trunk, year }) => JSON.stringify([kind, Math.round(x * 10) / 10, Math.round(z * 10) / 10, trunk, year]))
writeFileSync(fileURLToPath(new URL('../districts/tyler/street-trees.json', import.meta.url)), '[\n' + rows.join(',\n') + '\n]\n')
console.log(living.length, 'living trees,', living.length - apart.length, 'share one spot,', apart.length - kept.length, 'have no species here,', kept.length, 'kept')
