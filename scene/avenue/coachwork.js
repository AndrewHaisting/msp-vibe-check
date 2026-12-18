import * as T from 'three'
import { fleet } from './flow.js'

// One draw per body style. The fourth channel selects the finish in
// headlights.glsl. Negative space below the arches is real geometry.
const paint = [0xffffff, 1]
const glass = [0x182026, 2]
const metal = [0xb9c2c8, 3]
const head = [0xe7edf2, 4]
const tail = [0xbb1412, 5]
const amber = [0xe58723, 6]
const cabin = [0x373531, 7]
const busGlass = [0x16242c, 8]
const tire = 0x1a191a, vinyl = 0x12161a, black = 0x07090a
const sides = [-1, 1]
const { cos, sin, PI, abs, max, min } = Math

function bodywork() {
  const p = [], coating = [], axle = [], index = []
  const color = new T.Color()
  let center = 0, radius = 0
  function vertex(point, material) {
    const mode = material[1] || 0
    color.set(mode ? material[0] : material)
    p.push(...point)
    coating.push(color.r, color.g, color.b, mode)
    axle.push(radius, center)
  }
  function panel(mat, a, b, c, d) {
    const j = p.length / 3
    vertex(a, mat)
    vertex(b, mat)
    vertex(c, mat)
    index.push(j, j + 1, j + 2)
    if (d) {
      vertex(d, mat)
      index.push(j, j + 2, j + 3)
    }
  }
  // Each ribbon has its own normals at the two long edges, but shared
  // normals across the short seams. This gives the hood a rolling glint.
  function sweep(rows, materials) {
    for (let col = 0; col < materials.length; col++) {
      let j = p.length / 3
      for (const row of rows) {
        vertex(row[col], materials[col])
        vertex(row[col + 1], materials[col])
        if (j < p.length / 3 - 2) {
          const k = p.length / 3
          index.push(k - 4, k - 3, k - 1, k - 4, k - 1, k - 2)
        }
      }
    }
  }
  function box(mat, x, y, z, w, h, d) {
    const face = z => [[x-w/2,y-h/2,z], [x+w/2,y-h/2,z], [x+w/2,y+h/2,z], [x-w/2,y+h/2,z]]
    const a = face(z - d / 2), b = face(z + d / 2)
    panel(mat, ...a)
    panel(mat, ...b)
    for (let i = 0; i < 4; i++) panel(mat, a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i])
  }
  function hub(r = 0, z = 0) {
    radius = r
    center = z
  }
  function finish() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setAttribute('finish', new T.Float32BufferAttribute(coating, 4))
    g.setAttribute('axle', new T.Float32BufferAttribute(axle, 2))
    g.setIndex(index)
    g.computeVertexNormals()
    return g
  }
  return { panel, sweep, box, hub, finish }
}

function wheels(build, size, details, distant) {
  const { sweep, panel, hub } = build
  const { radius: r, width, front, back } = size
  const x = width / 2 - .046
  const segments = distant ? 8 : 24
  for (const z of [front, back]) for (const s of sides) {
    // The tire is rotationally symmetric. Rotate just the spokes.
    const point = (a, t, dx) => [s * (x + dx), r * (1 + cos(a) * t), z + r * t * sin(a)]
    if (!details) {
      const ring = []
      for (let i = 0; i <= segments; i++) {
        const a = i * PI * 2 / segments
        if (distant) ring.push([point(a,1,-.20),point(a,1,0),point(a,.616,0),point(a,0,0)])
        else ring.push([
          point(a, 0, -.21), point(a, .94, -.21), point(a, 1, -.184),
          point(a, 1, -.026), point(a, .907, 0), point(a, .688, .004),
          point(a, .639, -.002), point(a, 0, -.005),
        ])
      }
      sweep(ring, distant ? [tire,tire,0x8a8987] : [black, vinyl, tire, 0x2e2d2b, tire, metal, 0x48484a])
    } else {
      hub(r, z)
      const n = r > .36 ? 6 : 5
      for (let i = 0; i < n; i++) {
        const a = i * 2 * PI / n
        panel(metal, point(a-.37,.21,.008), point(a-.12,.672,.005), point(a+.11,.672,.005), point(a+.37,.21,.008))
        panel(0x949ba1, point(a-.03,.21,.009), point(a+.147,.656,.007), point(a+.22,.651,.008), point(a+.47,.21,.009))
        panel(metal, point(a, 0, .009), point(a, .25, .014), point(a+2*PI/n, .25, .014))
      }
      hub()
    }
  }
}

function automobile(build, style, size, distant) {
  const { panel, sweep, box } = build
  const { radius: r, front, back } = size
  const utility = style === 'utility', van = style === 'van', truck = style === 'pickup'
  const l = size.length / 2, w = size.width / 2, h = size.height
  const tall = truck || van
  const belt = truck ? 1.241 : van ? 1.091 : utility ? .995 : .897
  const sill = tall ? .274 : utility ? .201 : .142
  const arch = r + (tall ? .083 : .049)
  const hinge = van ? l - .87 : truck ? l - 1.56 : 1.053
  const rear = van ? -l + .07 : truck ? -.96 : utility ? -l + .174 : -l + .52
  const roofEnd = van ? rear + .02 : truck ? rear + .112 : utility ? rear + .232 : rear + .956
  const roofStart = hinge - (van ? .58 : truck ? .457 : .73)
  const shoulder = .931 * w
  const frame = van ? .907 * w : tall ? .875 * w : .78 * w
  // Roll in at both bumpers. Fit the fender opening to a pair of
  // half-circles with a short straight down to the rocker.
  const stations = [[-l, sill+.079]]
  if (!distant) stations.push([-l+.048, sill+.052], [-l+.124, sill+.023])
  stations.push([-l+.23,sill])
  for (const z of [back, front]) {
    stations.push([z - arch - .07, sill], [z - arch, sill])
    const sections = distant ? 4 : 10
    for (let j = 0; j <= sections; j++) {
      const a = j * PI / sections
      stations.push([z - arch * cos(a), r + arch * sin(a)])
    }
    stations.push([z + arch, sill], [z + arch + .07, sill])
  }
  stations.push([l-.23,sill])
  if (!distant) stations.push([l-.124,sill+.023], [l-.048,sill+.052])
  stations.push([l,sill+.079])
  const archPaint = utility || truck ? vinyl : paint
  const trunk = truck ? rear : max(-l + .11, rear)
  const width = z => w - .183 * max(0, 1 - (l - abs(z)) / .23) ** 2.5
  const y = z => belt - (z > hinge ? (tall ? .062 : .141) * ((z - hinge) / (l - hinge)) ** 2 :
    z < trunk ? .062 * ((trunk - z) / (trunk + l)) ** 2 : 0)
  const shell = (s, [z, base]) => {
    const edge = width(z), lip = base > sill + .03 && abs(z) < l - .26 ? .032 : 0
    const top = y(z), lo = base+.061
    const bevel = min(.15,(top-lo)*.57)
    return [[s * (edge - .16),base,z], [s * (edge - .054 + lip),base,z],
      [s * (edge -.026 + lip),base+.039,z], [s*(edge-.028+lip),lo,z],
      [s * (edge-.008 + lip*.21),(lo+top-bevel)*.5,z], [s*edge,top-bevel,z],
      [s * edge, top-.51*bevel,z], [s * (edge-.018),top-.011,z], [s*(edge-.063),top+.026,z]]
  }
  for (const s of sides) {
    if (distant) {
      sweep(stations.map(row => {
        const profile = shell(s, row)
        return [profile[2],profile[6],profile[8]]
      }), [paint,paint])
    } else sweep(stations.map(row => shell(s, row)), [black, archPaint, archPaint, paint, paint, paint, paint, paint])
    for (const z of [back,front]) {
      const x = s*(w-.29)
      // Recess the dark liner behind the tire. Otherwise you can see
      // across the inside of the car from the opposite pavement.
      box(vinyl,x,(r+arch+sill)/2,z,.024,r+arch-sill+.045,2*arch+.046)
    }
    // The door glass sits inboard of the bright trim. Small differences
    // in roof rake and pillar positions distinguish each body style.
    const body = (base, top) => [
      [s * shoulder, belt+.012, base], [s * shoulder,belt+.043,base],
      [s * (shoulder-.012),belt+.058,base],
      [s * (frame+.022),h-.095,top], [s * frame,h-.05,top], [s * (frame-.048),h-.012,top],
    ]
    const sideGlass = (a, b, mat) => sweep([a, b], [metal, vinyl, mat, mat===glass?vinyl:paint, paint])
    const bPost = van ? .27 : truck ? .1 : -.20
    const bTop = bPost - .091
    sideGlass(body(hinge,roofStart), body(hinge-.094,roofStart-.056), paint)
    sideGlass(body(hinge-.094,roofStart-.056), body(bPost+.047,bTop+.047), glass)
    sideGlass(body(bPost+.047,bTop+.047), body(bPost-.065,bTop-.065), vinyl)
    sideGlass(body(bPost-.065,bTop-.065), body(rear+.246,roofEnd+.158), van ? paint : glass)
    sideGlass(body(rear+.246,roofEnd+.158), body(rear,roofEnd), paint)
    if (van) {
      // The rear cargo doors leave a gap in the rounded corners at the sill.
      panel(paint,[s*shoulder,belt+.012,rear],[s*shoulder,belt+.016,rear+.2],
        [s*(w-.058),belt-.095,rear+.2],[s*(width(rear)-.05),belt-.095,rear])
    }
    for (const [base,top] of [[hinge,roofStart],[rear,roofEnd]]) {
      const [a,b,c,d,e,f] = body(base,top)
      panel(paint,b,c,d)
      panel(paint,b,d,e,a)
      panel(paint,a,e,f)
    }
  }
  const top = (z, y, width, bow = 0) => [[-width,y,z],[-width*.76,y+.018,z+.69*bow],
    [0,y+.039,z+bow], [width*.76,y+.018,z+.69*bow],[width,y,z]]
  // Windshield and roof. The lower rim sits above the base of each
  // fender, with a thin black rubber seal across the glass.
  const roof = (z, y = h-.012) => top(z, y, frame-.048)
  const sheet = (rows, mat) => sweep(rows, [mat,mat,mat,mat])
  sheet([roof(roofEnd),roof(roofEnd+.13,h+.013),roof((roofEnd+roofStart)/2,h+.026),
    roof(roofStart-.13,h+.013),roof(roofStart)],paint)
  for (const [z,upper,side] of [[hinge,roofStart,1],[rear,roofEnd,-1]]) {
    const layers = [0,.078,.47,.91,1]
    const rows = layers.map(t => top(z+(upper-z)*t,belt+.012+t*(h-.012-belt-.012),
      shoulder+(frame-.048-shoulder)*t,side*.079*4*t*(1-t)))
    if (side<0 && van) sheet(rows,paint)
    else {
      sheet(rows.slice(0,2),vinyl)
      sheet(rows.slice(1,4),glass)
      sheet(rows.slice(3),vinyl)
    }
  }
  function cover(a, b, mat) {
    const ends = [a, ...stations.map(row=>row[0]).filter((z,i,t)=>z>a && z<b && (!i||z>t[i-1])), b]
    sheet(ends.map(z => top(z, y(z)+.024, width(z)-.061)),mat)
  }
  cover(hinge, l, paint)
  cover(-l, rear, truck ? 0x222324 : paint)
  box(black, 0, sill+.094, 0, 2*w-.284,.161,2*l-.19)
  for (const side of sides) {
    const edge = side * l, topY = y(edge) + .025
    const z = edge + side*.007
    const isFront = side > 0
    const band = topY - (tall ? .194 : .119)
    if (distant) {
      const amt = width(edge)
      const lower = (x,y) => [x,y,edge]
      panel(paint,lower(-amt,sill+.057),lower(amt,sill+.057),
        lower(amt,topY+.024),lower(-amt,topY+.024))
      const stripe = (mat,a,b,y,k) => panel(mat,[a,y-k,z],[b,y-k,z],[b,y+k,z],[a,y+k,z])
      if (isFront) stripe(vinyl,-.49,.49,band-.052,tall?.18:.115)
      else stripe(0xbfbfba,-.161,.161,band-.17,.082)
      for (const s of sides) {
        stripe(isFront ? head : tail,s*(w-.427),s*(w-.081),band,tall?.094:.054)
        panel(isFront ? amber : tail,[s*(w-.081),band-.072,z],[s*(w+.013),band,l*side-side*.26],
          [s*(w+.013),band+.115,l*side-side*.26],[s*(w-.081),band+.086,z])
      }
      continue
    }
    const nose = shell(1,[edge,sill+.079])
    const other = shell(-1,[edge,sill+.079])
    for (let i=1;i<7;i++) panel(paint,nose[i],other[i],other[i+1],nose[i+1])
    const rim = top(edge,topY-.001,width(edge)-.061)
    const neck = width(edge)-.018
    sheet([rim,[-neck,-neck*.76,0,neck*.76,neck].map(x=>[x,y(edge)-.011,edge])],paint)
    const bumper = top(edge+side*.043,sill+.139,width(edge)-.047)
    sheet([bumper,top(edge-side*.047,sill+.044,width(edge)-.073)],vinyl)
    sheet([bumper,top(edge-side*.03,sill+.21,width(edge)-.057)],paint)
    if (isFront) {
      const grille = truck ? .424 : van ? .34 : utility ? .259 : .15
      const mouth = (y,r) => [[-w*r,y,l+.02], [w*r,y,l+.02]]
      const hi = band+.076, lo = hi-grille
      sweep([mouth(hi,.52),mouth(lo,.431)],[black])
      sweep([mouth(hi+.021,.54),mouth(hi,.52)],[metal])
      sweep([mouth(lo,.431),mouth(lo-.017,.416)],[metal])
      for (const s of sides)
        panel(metal,...[mouth(lo-.017,.416),mouth(lo,.431),mouth(hi,.52),mouth(hi+.021,.54)]
          .map((row,i)=>{const [x,y,z]=row[+(s>0)];return [x+(i===0||i===3?s*.024:0),y,z]}))
      box(vinyl,0,sill+.22,z,1.195*w,.139,.035)
    } else {
      box(vinyl,0,band-.141,z,w*.569,.23,.038)
      box(metal,0,band-.005,z,w*.677,.023,.048)
      box(metal,0,band+.048,z,.094,.023,.021)
    }
    for (const s of sides) {
      const dx = s * (w-.338)
      const lamp = isFront ? head : tail
      const height = truck ? .176 : van ? .14 : .096
      const a = (x, y, t) => [s*x, band+y*height, side*(l+t)]
      const at = (x,t,k,depth) => [a(x,k-.55*depth,t),a(x,k-.15*depth,t),
        a(x,k+.41*depth,t),a(x,k+.5*depth,t),a(x,k+.596*depth,t)]
      const edge = w - .133
      const glass = [at(w-.405,.029,-.08,.83),at(edge,.026,.025,1.15),
        at(w-.038,-.073,.219,1.43),at(w+.014,-.161,.337,1.26),at(w+.012,-.291,.512,.48)]
      const reflector = isFront ? 0x6c7374 : 0x641015
      sweep(glass.slice(0,3),[reflector,lamp,lamp,vinyl])
      sweep(glass.slice(2),[reflector,isFront?amber:tail,lamp,vinyl])
      box(vinyl,dx,sill+.176,z+side*.014,.199,.097,.038)
      box(isFront?0x9aa6a9:0x791413,dx,sill+.183,z+side*.04,.146,.044,.013)
    }
    const tag = side>0 ? sill+.22 : band-.146
    box(0x161818,0,tag,z+side*.028,.35,.183,.028)
    box(0xc5d8e1,0,tag,z+side*.047,.305,.152,.012)
  }
  if (truck) {
    box(0x191d21,0,belt+.026,-1.9,1.822,.04,1.72)
    for (const s of sides) box(paint,s*.923,belt+.033,-1.862,.131,.099,1.77)
  }
  return () => {
    // Door fittings and grille bars are only on the close model.
    for (const s of sides) {
      const x = s*(w+.004)
      const bPost = van ? .27 : truck ? .1 : -.20
      for (const z of [hinge-.14,bPost,rear+.194]) {
        const overlap = Math.min(abs(z-back),abs(z-front))
        const bottom = overlap < arch ? r + arch : sill+.075
        if (bottom < belt-.024) box(0x202428,s*(width(z)-.011),(bottom+belt-.024)/2,z,.035,belt-.024-bottom,.008)
      }
      for (const z of [bPost+.177,van?bPost-.18:rear+.336]) {
        box(vinyl,x,belt-.117,z,.014,.031,.152)
        box(metal,x,belt-.093,z,.031,.037,.178)
      }
      box(vinyl,s*(w+.043),belt+.09,hinge-.264,.223,.06,.08)
      box(vinyl,s*(w+.126),belt+.155,hinge-.222,.225,.12,.117)
      box(paint,s*(w+.126),belt+.184,hinge-.196,.22,.078,.093)
      box(glass,s*(w+.128),belt+.159,hinge-.288,.203,.092,.022)
      box(vinyl,s*(w-.123),sill+.03,-.064,.188,.118,front-back-arch*2)
      if (utility || van) box(0x393b3b,s*(frame-.105),h+.041,(roofEnd+roofStart)/2,.062,.075,roofStart-roofEnd)
      if (truck) box(metal,s*(w+.052),.23,.462,.14,.084,2.21)
    }
    for (const sign of sides) {
      const tag = sign>0 ? sill+.22 : y(-l)+.025-(tall?.194:.119)-.146
      for (let i = -2; i < 3; i++) box(0x303844,i*.047,tag,sign*(l+.061),.024,.071,.006)
      box(0x385b83,0,tag+.054,sign*(l+.061),.278,.018,.006)
    }
    const g = y(l)+.025-(tall ? .194 : .119)
    for (let i = 0; i < (truck?7:van?6:utility?5:3); i++)
      box(0x4c5256,0,g+.045-i*.045,l+.028,w*(.98-.023*i),.014,.015)
    box(metal,0,g-.005,l+.046,.119,.061,.02)
    box(tail,0,van?h-.057:belt+.053,rear-.006,.31,.029,.021)
    if (van) {
      box(0x403d3c,0,(h+belt)/2,-l-.022,.014,h-belt-.054,.024)
      box(vinyl,-.14,belt+.36,-l-.048,.181,.052,.031)
      for (const s of sides) for (const y of [belt+.19,h-.29])
        box(metal,s*.828,y,-l+.054,.075,.14,.049)
    }
  }
}

function coach(build, size) {
  const { panel, sweep, box } = build
  const { front, back, radius: r } = size
  const l = size.length / 2, w = size.width / 2, h = size.height - .24
  const blue = 0x155196, white = 0xf1efdf, yellow = 0xf4ad28
  box(vinyl,0,1.522,0,2*w-.529,2.62,2*l-.22)
  box(white,0,h-.127,0,2*w-.029,.261,2*l-.131)
  box(0xcaccce,0,h+.115,-1.03,1.78,.23,6.97)
  box(white,0,h+.078,3.07,1.41,.156,1.94)
  const arch = r+.084
  for (const s of sides) {
    const x = s*w
    const sections = [[-l+.043,.24]]
    for (const z of [back, front]) {
      sections.push([z-arch,.24])
      for (let i = 0; i <= 12; i++)
        sections.push([z-arch*cos(i*PI/12), r+arch*sin(i*PI/12)])
      sections.push([z+arch,.24])
    }
    sections.push([l-.043,.24])
    sweep(sections.map(([z,y]) => [
      [x,y,z], [x,y+.092,z], [x,1.173,z], [x,1.216,z], [x,1.27,z],
      [x,2.664,z], [x,2.785,z], [x,3.013,z], [x*.949,h,z],
    ]), [vinyl, blue, yellow, white, busGlass, vinyl, white, white])
    for (let i = 0; i <= 10; i++) {
      const z = -l+.11 + i*1.191
      box(vinyl,x,1.974,z,.029,1.42,.071)
    }
    box(vinyl,x,2.4,0,.026,.051,11.941)
    box(white,x,1.977,-5.574,.034,1.43,.99)
    // Vent and livery kick up behind the rear axle.
    for (let j = 0; j < 9; j++) box(0x313439,x*1.019,1.407+j*.125,-5.568,.027,.053,.738)
    const band = (color, y, end, width) => panel(color,
      [x*1.006,y,-5.9],[x*1.006,y+width,-5.9],[x*1.006,.377+width,end],[x*1.006,.377,end])
    band(white,1.209,-3.46,.138)
    band(yellow,.992,-3.57,.056)
    for (const z of [-5.8,-3.48,-.2,3.67,5.79])
      box(amber,x,2.93,z,.042,.083,.098)
  }
  for (const z of [.47,4.954]) {
    box(vinyl,-w,.24+1.19,z,.063,2.553,1.319)
    for (const side of sides) {
      box(busGlass,-w-.038,1.44,z+side*.298,.024,2.17,.501)
      box(0x5d6561,-w-.054,1.203,z+side*.298,.008,.049,.504)
      box(yellow,-w-.039,.266,z+side*.298,.034,.061,.518)
    }
  }
  for (const d of sides) {
    const z = d*l
    box(vinyl,0,.43,z,2.49,.296,.164)
    box(blue,0,.852,z,2.5,.593,.037)
    box(white,0,1.20,z,2.51,.12,.041)
    box(yellow,0,1.13,z,2.5,.067,.042)
    box(d>0 ? busGlass : white,0,1.914,z,2.48,1.306,.043)
    box(black,0,2.795,z,2.46,.482,.061)
    for (const s of sides) {
      box(vinyl,s*(w-.092),1.608,z-d*.084,.183,2.761,.186)
      box(vinyl,s*1.225,1.907,z+d*.021,.071,1.343,.036)
      box(vinyl,s*.975,.856,z+d*.018,.454,.207,.047)
      box(d > 0 ? head : tail,s*.975,.856,z+d*.031,.392,.145,.041)
      box(amber,s*1.133,1.013,z+d*.038,.124,.075,.044)
      box(amber,s*.996,3.007,z+d*.044,.138,.067,.052)
      if (d < 0) box(tail,s*1.124,2.093,z-.037,.099,.792,.05)
    }
    box(0xd7d6c8,0,.473,z+d*.091,.32,.149,.04)
  }
  box(vinyl,0,1.919,l+.031,.055,1.302,.022)
  for (const s of sides) {
    box(vinyl,s*1.321,2.536,l+.034,.46,.079,.091)
    box(vinyl,s*1.491,2.286,l+.038,.127,.473,.143)
  }
  for (let i=0; i<7; i++) box(vinyl,0,1.374+i*.143,-l-.057,1.833,.069,.054)
  // Dot-matrix destination board, legible only close to the bus.
  const font = { D:[127,65,65,34,28], O:[62,65,65,65,62], W:[63,64,56,64,63],
    N:[127,6,8,48,127], T:[1,1,127,1,1] }
  const text = 'DOWNTOWN'
  for (let j=0; j<text.length; j++) {
    const letter = font[text[j]]
    for (let u=0; u<5; u++) for (let v=0; v<7; v++) {
      if (!(letter[u] & (1<<v))) continue
      const x = (6*j+u-23)*.039, y = 2.917-v*.041
      panel(amber, [x-.016,y-.016,l+.044],[x+.016,y-.016,l+.044],
        [x+.016,y+.016,l+.044],[x-.016,y+.016,l+.044])
    }
  }
  return () => {
    // Wipers, folding rack and vertical reflectors.
    for (const s of sides) {
      const x=s*.595
      panel(vinyl,[x-.431,1.344,l+.037],[x+.404,1.436,l+.037],
        [x+.405,1.463,l+.037],[x-.431,1.372,l+.037])
      box(0x666567,s*.372,.859,l+.142,.031,.679,.035)
      box(metal,s*.634,.811,l+.23,.024,.593,.028)
      for (const dx of [-.09,.09]) box(0x575859,x+dx,1.879,l+.026,.023,1.174,.014)
      box(metal,s*1.492,2.275,l-.039,.106,.433,.014)
    }
    for (const y of [.59,.791,1.121]) box(0x353737,0,y,l+.217,1.406,.032,.042)
    box(yellow,0,1.128,l+.242,.279,.038,.026)
    for (let i = 0; i < 12; i++) box(0x545b5f,0,h+.234,-4.16+i*.23,1.33,.018,.104)
    for (const s of sides)
      for (let i = 0; i < 6; i++)
        box(cabin,s*w,2.546,-3.99+i*1.191,.031,.107,.867)
  }
}

export function vehicleGeometry(style, distant = false) {
  const size = fleet[style]
  const build = bodywork()
  const detail = style === 'bus' ? coach(build, size) : automobile(build, style, size, distant)
  wheels(build, size, false, distant)
  if (!distant) {
    detail()
    wheels(build, size, true, false)
  }
  const geometry = build.finish()
  // The opaque glass carries the seated eye, belt and front row for
  // the parallax behind it. Store these in place of the paint colour.
  const coat = geometry.attributes.finish
  const eye = size.height - (style === 'bus' ? 1.067 : style === 'van' ? .606 : .247)
  const row = style === 'bus' ? 4.97 : style === 'van' ? .968 : style === 'pickup' ? .567 : .173
  const belt = style === 'bus' ? 1.274 : style === 'van' ? 1.091 : style === 'pickup' ? 1.241 :
    style === 'utility' ? .995 : .897
  for (let i = 0; i < coat.count; i++) {
    const mode = coat.getW(i)
    if (mode === 2 || mode === 8) coat.setXYZ(i,eye,belt,row)
  }
  return geometry
}
