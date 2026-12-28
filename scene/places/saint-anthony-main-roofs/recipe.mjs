import { definePlace } from '../define.mjs'
import { surveyBlocks } from '../../library/high-rise.mjs'
import { neighborhoods, roofPlans } from '../../geography/roof-survey.mjs'

const district = 'saint-anthony-main'
const plans = roofPlans.get(district)

function rooftops(context) {
  const block = surveyBlocks(context)
  for (const plan of plans) block(...plan)
}

export const site = definePlace({
  id: 'saint-anthony-main-roofs', origin: neighborhoods[district], floor: Math.min(...plans.map(([, base]) => base)),
}, { skin: rooftops })
