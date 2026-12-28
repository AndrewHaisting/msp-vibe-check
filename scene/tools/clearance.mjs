import { plymouth,graco,rice,trailPoint } from '../geography/plymouth.js'
import { bluffPoint, bluffLane, bluffWest, bluffEast, fallsGrid, roadAt, roadNorth, roadSouth, universityAt, universityStart, universityEnd } from '../geography/interstate-35w.js'
import { tenthBents, tenthPath,tenthEast,tenthWest } from '../geography/tenth.js'
import { nineEast, nineWest, nineAt } from '../geography/nine.js'
import { plazaPoint } from '../geography/museum-site.js'
import { onCampus, walk, approachLevel, transitLane, trainAt, eastEnd, westEnd, terraceGrade, crossGrade } from '../geography/campus.js'
import { atStone } from '../geography/stone-track.js'
import { streetGrade } from '../geography/rail-bed.js'
import { fieldPoint, fieldElevation } from '../geography/pitch.js'
import { geometryCatalog, tiledGeometry } from './compiled.mjs'
import { build } from 'esbuild'
import { Raycaster, Scene, Vector3 } from 'three'
import { edgeZ, eyeHeight, inlandZ, walkY, junction } from '../geography/parkway.js'
import assert from 'node:assert/strict'
const bundle = await build({
  stdin: {
    contents: `
    export { surveyDecks } from './geography/floors.js'
    export { structures } from './river/structures.js'
    export { terrain } from './river/terrain.js'
    export { crossings } from './reach.js'
    export { slope } from './bank.js'
    export { flightFloor,constrain } from './navigation.js'
  `,
    resolveDir: import.meta.dirname + '/..',
  },
  loader: { '.bin': 'binary', '.glsl': 'text', '.jpg': 'empty', '.avif': 'empty', '.webp': 'empty' },
  format: 'esm',
  bundle: true,
  target: 'node22',
  platform: 'node',
  write: false,
  minify: true,
})
const { surveyDecks, structures, terrain, crossings, flightFloor, constrain, slope } = await import(
  'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64')
)
const scene = new Scene()
const { geo: land } = terrain(scene)
structures(scene)
const catalog = await geometryCatalog()
surveyDecks(catalog.tiles)
const basic = { uuid: 'test' }
crossings(scene, { stone: basic, mortar: basic, dark: basic })
const p = new Vector3(),
  q = new Vector3()
const grids = new Scene()
slope(grids, null)
for (const geometry of [...grids.children.map((obj) => obj.geometry), land]) {
  const index = geometry.index.array,
    points = geometry.attributes.position
  let samples = 0,
    min = Infinity
  for (let j = 0; j < index.length; j += 3) {
    p.fromBufferAttribute(points, index[j])
    for (let k = 1; k < 3; k++) p.add(q.fromBufferAttribute(points, index[j + k]))
    p.multiplyScalar(1 / 3)
    if (p.y < 0) continue
    if (geometry === land && (p.x < -180 || p.x > 210 || p.z < -264 || p.z > -44)) continue
    const h = p.y
    p.y = 0
    constrain(p, q.copy(p))
    min = Math.min(min, p.y - h)
    samples++
  }
  console.log('Near bank faces', samples, 'minimum clearance', min.toFixed(3))
  assert.ok(samples > 0 && min >= eyeHeight - 0.001)
}
assert.ok(flightFloor(-241, 21) > 9.5)
for (const [start, z, grade, slope] of [
  [-242, 22.4, 7.81, 0],
  [-242, 14.62, 7.79, -0.013],
  [-193, -221.64, 6.92, 0.1],
  [-193, -226.73, 6.91, 0.1],
  [-193, -214.55, 6.94, 0.1],
]) {
  let previous = null
  for (let i = -32; i <= 32; i++) {
    const x = start + i / 4
    const h = flightFloor(x, z + (x - start) * slope) - eyeHeight
    assert.ok(Math.abs(h - grade) < 0.19, 'Island crossing at ' + x + ', ' + z + ' height ' + h)
    assert.ok(previous === null || Math.abs(h - previous) < 0.1)
    previous = h
  }
}
for (let i = -52; i <= 52; i++) {
  for (let j = -25; j <= 25; j++) {
    const { x, z } = fieldPoint(i, j)
    const offset = flightFloor(x, z) - eyeHeight - fieldElevation(i, j)
    assert.ok(Math.abs(offset) < 0.03, 'Playing surface at ' + i + ', ' + j)
  }
}
for (const edge of [-5.32, 0, 5.32]) {
  for (let i = -188; i <= 134; ++i) {
    const t = i / 2
    const x = t - 216,
      z = -102.56 + t * 0.006 + edge
    const grade = streetGrade(t)
    p.set(x, grade + 0.52, z)
    constrain(p, q.copy(p))
    const dy = p.y - grade - eyeHeight
    assert.ok(Math.abs(dy) < 0.38, 'Nicollet street clearance at ' + x + ', ' + z + ' offset ' + dy)
  }
}
assert.ok(flightFloor(-220, -100) < 10)
p.set(-215.4, 8.12, -102)
constrain(p, q.copy(p))
assert.ok(p.y < 10)
assert.ok(flightFloor(126, edgeZ(126)) >= walkY(126) + eyeHeight)
for (const [x,z,level] of [[419.82,145.77,13.21],[438.03,143.47,13.21],[394.75,-409.58,13.97],[413.17,-420.17,13.97]]){
  p.set(x,level+.28,z)
  constrain(p,q.copy(p))
  assert.ok(Math.abs(p.y-level-eyeHeight)<.19, 'Third Avenue landing at '+x+', '+z+' height '+p.y)
}
p.set(403.54,5.34,-403.12)
constrain(p,q.copy(p))
assert.ok(p.y<6.4)
for (const offset of [-3.39,-1,1,3.4]){
  let previous=null
  for(let i=-6;i<=2566;i++){
    const s=i*.25
    const {point}=atStone(s)
    const [x,y,z]=point(offset)
    p.set(x,y+.27,z)
    constrain(p,q.copy(p))
    assert.ok(Math.abs(p.y-y-eyeHeight)<.122,'Stone Arch surface at '+s+' offset '+offset+' height '+p.y)
    if(previous!==null)assert.ok(Math.abs(p.y-previous)<.084,'Stone Arch step at '+s+' offset '+offset)
    previous=p.y
  }
}
for (const s of [213,244,311,464,536]) {
  p.fromArray(atStone(s).point(0,-5))
  constrain(p,q.copy(p))
  assert.ok(p.y<1,'Stone Arch underpass at '+s)
}
function heightAtCampus(u,t,expected) {
  p.fromArray(onCampus(u,t,expected+.26))
  constrain(p,q.copy(p))
  const delta=Math.abs(p.y-eyeHeight-expected)
  assert.ok(delta<.137,'Washington Avenue at '+u+', '+t+' error '+delta+' above '+expected)
}
for(let i=0;i<=840;i++){
  const t=eastEnd+i*(westEnd-eastEnd)/840
  for(const u of [-10,-7,-2.32,2.34,6.68,10.38])heightAtCampus(u,t,walk(t))
  for(const u of [-8.63,-2.54,6.14])heightAtCampus(u,t,approachLevel(t))
}
function approach(points,grade) {
  for(let i=1;i<points.length;i++){
    const [u,t]=points[i-1],[x,z]=points[i]
    const n=Math.ceil(Math.hypot(u-x,t-z)*2)
    for(let j=0;j<=n;j++){
       const a=u+(x-u)*j/n,b=t+(z-t)*j/n
       heightAtCampus(a,b,grade(a,b))
    }
  }
}
approach([[8.75,eastEnd],[10,-159],[19.34,-159.68],plazaPoint(-8,-12.1),plazaPoint(-1.879,-12.9)],terraceGrade)
approach([[-9.26,eastEnd],[-12.2,-159],[-16,-171],[-14.34,-210],[-16,-213],[-34.72,-217.52]],terraceGrade)
approach([[-13,-159],[-21,-161],[-28.9,-165.55]],terraceGrade)
for (const end of [[-26.46,271.38],[20.24,281.13]])
 approach([[-9.26,westEnd],[-9.43,263],[-7.9,273],end],crossGrade)
for (const t of [-222,-195,-169,266,277,291,305]){
  for(const u of [-9.2,-3.1,1,8.7])heightAtCampus(transitLane(u,t),t,approachLevel(t))
}
for(let i=0;i<=522;i++){
 const t=-175-i*.5
 for (const u of [-8.17,-2.55,6.88])heightAtCampus(transitLane(u,t),t,approachLevel(t))
 const a=trainAt(t),b=trainAt(t-1)
 assert.ok(Math.abs(Math.hypot(transitLane(0,a)-transitLane(0,b),a-b)-1)<.002)
}
for(let j=0;j<=900;j++){
  const t=nineEast+j*(nineWest-nineEast)/900
  for (const u of [-3.42,-1.06,1.07,3.42]){
    p.fromArray(nineAt(t).world(u,.217))
    constrain(p,q.copy(p))
    assert.ok(Math.abs(p.y-3.747-eyeHeight)<.102,'Number 9 at '+t+' offset '+u+' height '+p.y)
  }
}
for (const t of [90,97,104,112,-97,-86,5]){
 p.fromArray(nineAt(t).world(0,-16.6))
 constrain(p,q.copy(p))
 assert.ok(p.y< -9,'Number 9 lower path at '+t+' got '+p.y)
}
for(const [end,dir] of [[nineWest,1],[nineEast,-1]]){
 const {world}=nineAt(end)
 for(let j=0;j<=112;j++){
   for(const x of [-1.51,0,1.51]){
     const [a,h,b]=world(x,0,dir*j/8)
     const floor=flightFloor(a,b)-eyeHeight
     assert.ok(Math.abs(h-floor)<.107,'Number 9 landing at '+end+' and '+j+' offset '+x+' step '+(h-floor))
   }
 }
}
for(let j=0;j<=1432;j++){
  const t=tenthEast+(tenthWest-tenthEast)*j/1432
  const {world,y}=tenthPath.at(t)
  for(const [u,step] of [[-8.62,.157],[-3.05,0],[2.276,.154],[3.41,0],[5.653,0],[8.333,.157]]){
    p.fromArray(world(u,.241))
    constrain(p,q.copy(p))
    assert.ok(Math.abs(p.y-y-step-eyeHeight)<.079,'Tenth at '+t+' offset '+u+' got '+p.y+' wanted '+(y+step+eyeHeight))
  }
}
for(const [t,s,h] of [[tenthEast,-1,3.177],[tenthWest,1,6.546]]){
 const {world,y}=tenthPath.at(t)
 for(const u of [-8.38,-2.651,3.49,5.639,8.311]){
   let previous=y+(Math.abs(u)>7?.157:0)
   for(let j=1;j<=108;j++){
     const [x,,z]=world(u,0,j*.126*s)
     const surface=flightFloor(x,z)-eyeHeight
     assert.ok(Math.abs(surface-previous)<.16,'Tenth step at '+t+' offset '+u+' row '+j+' step '+(surface-previous))
     previous=surface
   }
 }
 for(let j=-12;j<=12;j++){
   p.fromArray(world(j,0,-23.8*s))
   p.y=h+.144
   constrain(p,q.copy(p))
   assert.ok(Math.abs(p.y-h-eyeHeight)<.315,'Tenth lower street at '+t+' got '+p.y)
 }
}
scene.updateMatrixWorld(true)
const bridges = await tiledGeometry(page => ['section', 'riveted', 'profile', 'wearing', 'lining'].includes(page.surface), catalog)
const plymouthWorks = bridges.children.filter(mesh => mesh.userData.owners.includes('plymouth-avenue-bridge'))
assert.ok(plymouthWorks.length>=2)
for(let j=0;j<=725;j++){
 const t=graco+j*(rice-graco)/725
 const {y,world}=plymouth.at(t)
 for(const u of [-9.74,-6.84,-4.71,-1.17,2.667,5.735,8.031,10.315]){
   p.fromArray(world(u,.241))
   constrain(p,q.copy(p))
   assert.ok(Math.abs(p.y-y-eyeHeight)<.069,'Plymouth at '+t+' offset '+u+' got '+p.y+' expected '+(y+eyeHeight))
 }
}
for(const d of [-3.518,-2.643,-1.204,0,1.261,2.191])for(const y of [.32,1.578,2.649]){
 p.fromArray(trailPoint(-16,d,y))
 q.fromArray(trailPoint(16,d,y)).sub(p)
 const distance=q.length()
 const hit=new Raycaster(p,q.normalize(),0,distance).intersectObjects(plymouthWorks,false)[0]
 assert.ok(!hit,'Graco path at '+d+', '+y+' obstructed by '+hit?.object.name+' at '+hit?.distance)
}
for(let j=-30;j<=30;j++){
 p.fromArray(trailPoint(j*.52,0,.13))
 constrain(p,q.copy(p))
 assert.ok(Math.abs(p.y-eyeHeight-2.311)<.134,'Graco grade at '+j+' got '+p.y)
}
for(const d of [-1.22,0,1.22])for(const y of [.52,1.63,2.5]){
 const lower=u=>plymouth.at(117.68-.0537*u+d).world(u,3.588-.008*u+y-plymouth.at(117.68-.0537*u+d).y)
 p.fromArray(lower(-15))
 q.fromArray(lower(15)).sub(p)
 const distance=q.length()
 const hit=new Raycaster(p,q.normalize(),0,distance).intersectObjects(plymouthWorks,false)[0]
 assert.ok(!hit,'Rice trail at '+d+', '+y+' obstructed by '+hit?.object.name+' at '+hit?.distance)
}
const bluffWorks = bridges.children.filter(mesh => mesh.userData.owners.some(id =>
  ['st-anthony-falls-bridge', 'bluff-street-tunnel', 'university-avenue-overpass'].includes(id)))
assert.ok(bluffWorks.length>=4)
for(const d of [-2.43,-1.28,0,1.295,2.467])for(const y of [.38,1.66,2.671,3.016]){
 p.fromArray(bluffPoint(bluffWest,d,y))
 q.fromArray(bluffPoint(bluffEast,d,y)).sub(p)
 const distance=q.length()
 const hit=new Raycaster(p,q.normalize(),0,distance).intersectObjects(bluffWorks,false)[0]
 assert.ok(!hit,'Bluff Street at '+d+', '+y+' obstructed by '+hit?.object.name+' at '+hit?.distance)
}
for(let u=-95;u<=88;u+=.25){
 const bore=u>=bluffWest&&u<=bluffEast
 for(const d of [-2.59,-1.16,0,1.21,2.59]){
   p.fromArray(bluffPoint(u,d,.127))
   const floor=p.y-.127
   constrain(p,q.copy(p))
   assert.ok(Math.abs(p.y-eyeHeight-floor)<(bore?.08:.178),'Bluff Street at '+u+' offset '+d+' got '+p.y+' expected '+(floor+eyeHeight))
 }
}
for(const t of tenthBents)for(const d of [-7.01,-2.34,2.34,7.01]){
 const [x,,z]=tenthPath.at(t).world(d)
 const [u,v]=fallsGrid.inverse(x,z)
 assert.ok(u<43||u>96||Math.abs(v-bluffLane(u))>4.16,'Tenth support over Bluff at '+t)
}
for(let t=roadNorth+.5;t<roadSouth-.388;t+=.5){
 const row=roadAt(t)
 for(const s of [-1,1])for(const d of [-12.81,-5.22,0,8.44,12.81]){
  p.fromArray(row.top(s,d,.121))
  const y=p.y-.121
  constrain(p,q.copy(p))
  assert.ok(Math.abs(p.y-eyeHeight-y)<.079,'I-35W at '+t+' side '+s+' offset '+d+' error '+(p.y-eyeHeight-y))
 }
}
for(let u=universityStart+.25;u<universityEnd;u+=.25){
 const {world}=universityAt(u)
 for(const d of [-9.128,-5.1,0,4.44,9.121]){
   p.fromArray(world(d,.238))
   const y=p.y-.238+(Math.abs(d)>7.678?.146:0)
   constrain(p,q.copy(p))
   assert.ok(Math.abs(p.y-eyeHeight-y)<.104,'University Avenue at '+u+' offset '+d+' error '+(p.y-eyeHeight-y))
 }
}
for(const u of [universityStart,universityEnd])for(const d of [-8.81,-3.5,1,3.5,8.81]){
 const [x,y,z]=universityAt(u+Math.sign(u)*.18).world(d)
 assert.ok(Math.abs(flightFloor(x,z)-eyeHeight-y)<.13,'University landing at '+u+' offset '+d)
}
const promenadeStart = 61
for (let i = 0; i <= Math.ceil(4 * (junction - promenadeStart)); ++i) {
  const x = Math.min(junction, promenadeStart + i / 4)
  const middle = (edgeZ(x) + inlandZ(x)) / 2
  assert.equal(flightFloor(x, middle), walkY(x) + eyeHeight, 'pavement at X ' + x)
}
