import {border} from './border.mjs'
import {sheets} from './sheets.mjs'
import {marqueeWiring} from './loom.mjs'
import {lamps} from './lamps.mjs'
import {tubeSystem} from './brackets.mjs'

export function sign(shop,m){
  sheets(shop,m)
  lamps(shop,m)
  marqueeWiring(shop,m)
  border(shop,m)
  tubeSystem(shop,m)
}
