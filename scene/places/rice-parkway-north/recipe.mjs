import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(-978.1661029844, 375.4457559687)
  path.lamp(-945.5688579787, 385.3763740605)
  path.lamp(-932.3495411302, 413.075686673)
  path.lamp(-913.5122230943, 464.9248650838)
  path.lamp(-881.5674750689, 483.0622493783)
  path.lamp(-845.1793766811, 487.3628422709)
  path.lamp(-810.566608825, 474.9500864367)
  path.lamp(-782.5366997721, 451.402074404)
  path.lamp(-769.025339782, 417.3081063471)
  path.lamp(-770.3077432301, 345.8158528661)
  path.lamp(-946.6683178288, 453.5473894701, true)
  path.lamp(-911.8658590922, 477.7403275286, true)
  path.lamp(-871.3152790454, 496.6173988661, true)
  path.lamp(-827.0435612922, 494.718805614, true)
  path.lamp(-787.6646004585, 472.5159836361, true)
  path.lamp(-762.362943841, 435.9427883765, true)
  path.lamp(-756.2700692229, 391.8389820943, true)
  path.lamp(-958.7625630582, 432.2234168612)
  path.lamp(-930.6498839253, 480.9456868921)
  path.lamp(-800.1520696883, 492.1996173261)
  path.fixture('picnic_table', -946.4, 374.7, 0.4950382606)
  path.fixture('picnic_table', -898.7, 378.5, 3.1169063115)
  path.fixture('picnic_table', -888.1, 372.2, -2.5133047555)
  path.fixture('bench', -812, 314.7, -1.0319768252)
}

const id = 'rice-parkway-north'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 8.459,
}, { skin: [street, alongPath] })
