import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(439.5, -365.5)
  path.lamp(427.9, -386.5)
  path.lamp(444.9511027143, -554.8705394024, true)
  path.lamp(407.4632052078, -533.8073596675, true)
  path.lamp(370.0596935783, -512.6768593079, true)
  path.lamp(447.1961778711, -587.5941681149, true)
  path.lamp(418.3175805981, -398.8284047441)
  path.lamp(449.8387472047, -416.1829418749)
  path.lamp(480.9070511953, -433.9957065265)
  path.lamp(534.8911967261, -605.7284756969, true)
  path.lamp(497.5008554192, -584.4863889038, true)
  path.fixture('stop', 464.3544519433, -558.9694017059, 2.7580651376)
  path.fixture('information', 533, -459.2, -0.3906070437)
  path.fixture('information', 577.4, -484.4, 2.6446240487)
  path.fixture('bicycle_parking', 430.8, -399.4, 2.6344941492)
  path.fixture('waste_basket', 364.3638197506, -506.3910861527, -0.5171245537)
  path.wall(488.9, -501.7, 490.3, -501.6)
  path.wall(490.3, -501.6, 491.6, -501.7)
  path.wall(491.6, -501.7, 492.8, -502.2)
  path.wall(492.8, -502.2, 493.8, -502.8)
  path.wall(493.8, -502.8, 494.8, -503.8)
  path.wall(494.8, -503.8, 495.5, -504.7)
  path.wall(495.5, -504.7, 495.9, -505.7)
  path.wall(495.9, -505.7, 499.9, -507.8)
  path.wall(556.4, -458, 606.4, -372.1)
  path.wall(534.6, -442.1, 536.6, -445.6)
  path.wall(536.6, -445.6, 535.3, -447.6)
  path.wall(535.3, -447.6, 537.2, -448.8)
  path.wall(537.2, -448.8, 539.3, -450.3)
  path.wall(539.3, -450.3, 540.6, -448.5)
  path.wall(540.6, -448.5, 545.3, -447.4)
  path.fence(530.6, -452.1, 537.8, -456)
  path.fence(537.8, -456, 538.4, -463.4)
  path.fence(538.4, -463.4, 540.6, -464.9)
  path.fence(540.6, -464.9, 543.8, -459)
  path.fence(543.8, -459, 553.6, -464.8)
  path.fence(553.6, -464.8, 555.1, -460.7)
  path.fence(555.1, -460.7, 556.4, -458)
  path.fence(540.6, -464.9, 550.5, -470.5)
  path.fence(550.5, -470.5, 549.8, -471.7)
  path.fence(549.8, -471.7, 551.2, -472.5)
  path.fence(544.6, -463.1, 554.9, -469)
  path.fence(554.9, -469, 557.8, -463.8)
}

const id = 'main-street-walk'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 3.178,
}, { skin: [street, alongPath] })
