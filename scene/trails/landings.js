import { web, sections } from '../river/profiles.js'

const iron = 0x545751, sand = 0xbba991, pale = 0xe9e2ce

function light({ box, beam, lamp }, x, y, t, side) {
  box(iron, x, y + 3.9, t, .151, 7.8, .151)
  box(iron, x, y + .58, t, .34, 1.16, .34)
  beam(iron, [x,y+7.3,t], [x-side*.92,y+8.14,t], .13)
  box(iron, x-side*1.4, y+8.15, t, 1.17, .16, .39)
  lamp(x-side*1.6, y+8.015, t, 0xffda98, .45)
}

// At the feet of the blue arch the mapped sidewalks bow out on both
// sides. Carry the railing around the outside of each of those pockets.
export function lowryWalk(site, a, b, side, y, width, walk) {
  const { box, beam, loft } = site
  function edge(t) {
    const off = (Math.abs(t) - 67.4) / 16.8
    return width * .5 + 7.76 * Math.max(0, 1 - off * off) ** 2
  }
  const inside = width * .5 - walk
  const count = Math.ceil((b-a)/1.78)
  const course = make => sections(a,b,count,make)
  loft(sand, course(t => web(t, side*(inside+edge(t))*.5, y-.44,y+.16,edge(t)-inside)))
  loft(0x96a4ae, course(t => web(t, side*(edge(t)-.28), y-.68,y-.41,.56)), .8)
  loft(0xb5a287, course(t => web(t, side*(edge(t)-.21), y+.16,y+.53,.41)))
  for (const h of [.72,1.15])
    loft(iron, course(t => web(t,side*(edge(t)-.21),y+h-.05,y+h+.05,.102)))
  for (let i = 0; i <= count; i++) {
    const t = a+(b-a)*i/count
    box(iron, side*(edge(t)-.21),y+.83,t,.098,.68,.095)
    if (Math.abs(Math.abs(t)-67.4) < 15 && i%2 === 0)
      beam(0x8395a2, [side*14,y-2,t], [side*(edge(t)-.62),y-.54,t], .43, .52)
  }
  box(pale,side*(inside-.42),y+.015,(a+b)/2,.105,.021,b-a)
  for (let t = a+15; t < b; t += 30) light(site,side*(edge(t)-.64),y,t,side)
}

// Westward station and lateral displacement in local bridge coordinates.
// The Camden curve follows the inland end of way 194159477. The two
// Lowry paths meet further west at North 2nd. Y is the model datum.
export function landing(site, camden, y, width, walk) {
  const { loft, box, beam } = site
  const a = camden ? 227 : 168
  const b = camden ? 398 : 346
  const drop = camden ? 7.45 : 8.04
  const count = Math.ceil((b-a)/3.8)
  const half = width*.5
  const center = t => {
    const k = (t-a)/(b-a)
    return camden ? -39*k*(.146+.854*k) : -6*k
  }
  const h = t => y - (t-a)/(b-a)*drop
  function ribbon(color, x, w, up, depth, shade) {
    loft(color, sections(a,b,count,t =>
      web(t,center(t)+x,h(t)+up-depth,h(t)+up,w)),shade)
  }
  ribbon(0x605e59,0,width,0,.56,.74)
  for (const s of [-1,1]) {
    const rim = s*(half-.21)
    ribbon(sand,s*(half-walk/2),walk,.16,.19)
    ribbon(0xc6b89f,rim,.44,.56,.99)
    ribbon(iron,rim,.11,1.16,.109)
    ribbon(0xb4a38a,rim,.57,-.35,1.35,.82)
    ribbon(pale,s*(half-walk-.42),.118,.022,.018)
    ribbon(0xf1d291,.119*s,.112,.022,.018)
    for (let t=a; t<b; t+=1.94) {
      box(iron,center(t)+rim,h(t)+.83,t,.085,.63,.085)
      if (t+3 < b) {
        const u = s*(half-walk-.56)*.5
        if (Math.round((t-a)/1.94)%5 === 0)
          beam(pale,[center(t)+u,h(t)+.016,t],[center(t+3)+u,h(t+3)+.016,t+3],.115,.021)
      }
    }
    for (let t=a+16; t<b-4; t+=32)
      light(site,center(t)+s*(half-.52),h(t),t,s)
  }
  const bays = camden ? 6 : 7
  for (let j=-2; j<=2; j++) ribbon(0x7d8d95,j*width*.21,.4,-.54,1.13,.66)
  for (let j=0; j<=bays; j++) {
    const t = a+j*(b-a)/bays
    const top = h(t)-1.64, span = top-site.water+2
    for (const s of [-1,1])
      box(0xa79b88,center(t)+s*width*.292,top-span*.5,t,1.9,span,2.18)
    box(0xbeb19e,center(t),top-.46,t,width-.8,.974,2.56)
  }
}
