import {electrics} from './electrics.mjs'
import {plaque} from './plaque.mjs'
import {Steelwork} from './steel.mjs'
import {towers} from './tower.mjs'
import {carrier} from './carrier.mjs'
import {access} from './access.mjs'

export async function structure(shop,m) {
  const steel=new Steelwork(shop,m)
  towers(steel)
  carrier(steel)
  access(steel)
  electrics(steel)
  await plaque(steel)
}
