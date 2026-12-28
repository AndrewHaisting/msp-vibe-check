import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(-310.2605261358, 172.550577872)
  path.lamp(-275.0188906946, 179.9136464275)
  path.lamp(-239.7745671089, 187.2510611623)
  path.lamp(-204.5302435233, 194.5884758971)
  path.lamp(-169.4231521637, 202.3793831495)
  path.lamp(-179.0604307941, 217.403914652)
  path.lamp(-214.3511147546, 210.2928229215)
  path.lamp(-249.6417987151, 203.181731191)
  path.lamp(-270.8522675402, 223.8249952426)
  path.lamp(-278.0019814895, 259.1078748082)
  path.lamp(-285.1516954387, 294.3907543739)
  path.lamp(-292.301409388, 329.6736339395)
  path.lamp(-325.4004927718, 185.0172669, true)
  path.lamp(-283.2939389694, 193.4933806994, true)
  path.lamp(-199.0766855938, 210.9133185256, true)
  path.fixture('bollard', -169.9, 218.3, 1.8399638196)
  path.wall(-175.2, 218.9, -265.9, 199.5)
  path.wall(-265.9, 199.5, -270.5, 221)
  path.wall(-158.9, 221.8, -166.5, 220.2)
  path.wall(-166.5, 220.2, -167.3, 225.1)
  path.wall(-167.3, 225.1, -254.6, 207.1)
  path.wall(-254.6, 207.1, -262.1, 205.6)
  path.wall(-262.1, 205.6, -265.6, 222.7)
  path.wall(-254.6, 207.1, -255.6, 212.9)
  path.wall(-255.6, 212.9, -256.2, 217.4)
  path.wall(-256.2, 217.4, -256.1, 225.2)
  path.wall(-256.1, 225.2, -255.9, 234.2)
  path.wall(-255.9, 234.2, -255, 240.2)
  path.wall(-255, 240.2, -252.4, 249)
  path.wall(-252.4, 249, -250.1, 256.3)
  path.wall(-250.1, 256.3, -247.1, 263.1)
  path.wall(-247.1, 263.1, -239.9, 273.5)
  path.wall(-239.9, 273.5, -232, 282)
  path.wall(-232, 282, -223.6, 289.8)
  path.wall(-223.6, 289.8, -216, 294.7)
  path.wall(-216, 294.7, -205.6, 300.3)
  path.wall(-205.6, 300.3, -199.7, 303.2)
  path.wall(-199.7, 303.2, -192.7, 306.6)
  path.wall(-192.7, 306.6, -188.5, 314.8)
  path.fence(-287.8, 330.9, -271.6, 252.4)
  path.fence(-271.6, 252.4, -270.1, 245.4)
  path.fence(-270.1, 245.4, -265.6, 222.7)
}

const id = 'railroad-overlook'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 5.822,
}, { skin: [street, alongPath] })
