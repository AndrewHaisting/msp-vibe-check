import {createCanvas,Path2D} from '@napi-rs/canvas'
import * as T from 'three'
import {V,TAU,stream} from './layout.mjs'
import {X,Y,Z,meshGeometry,solidBox,rotation} from './shop.mjs'
import {extrusion,projectUV} from './fabrication.mjs'
import {encode} from './paint.mjs'
import {line,spot,haze} from './patina.mjs'
import {add,move,reverse} from './steel.mjs'

const legend=[
  'M147 120 Q147 112 141 113 C135 114 139 123 145 130 C152 137 148 156 137 154 C126 152 130 134 137 138 Q140 139 137 143 M145 103 L145 116',
  'M155 129 L155 153 M153 116 L154 119 M151 154 L159 154',
  'M176 130 C162 122 158 147 168 147 C179 147 178 126 169 128 M177 129 Q181 121 182 128 M167 147 Q161 150 174 151 Q194 150 185 166 C182 172 164 173 165 161 Q165 155 172 153',
  'M187 128 L187 151 M187 133 Q200 118 200 137 L200 151 M184 152 L190 152 M197 152 L203 152',
  'M217 133 C217 123 205 124 205 138 Q205 154 216 151 L218 148',
  'M223 127 L223 150 M220 151 L227 151 M223 131 Q232 122 233 130',
  'M238 130 Q238 125 244 126 Q249 126 248 135 L248 150 L251 150 M247 135 C228 132 233 158 248 147',
  'M257 151 L257 120 Q257 111 263 115 L263 120 M254 126 L268 126 M254 151 L261 151',
  'M269 111 L269 142 Q269 153 277 148 M264 126 L276 126',
  'M281 136 L293 136 Q293 124 287 125 Q280 125 280 137 C280 153 290 153 294 146',
  'M300 125 L300 150 M296 151 L304 151 M300 131 Q310 117 312 131',
  'M325 129 Q323 122 318 126 C312 131 326 140 326 145 Q326 152 319 149 Q314 147 315 142'
]
async function label(){
  const c=createCanvas(1536,384),ctx=c.getContext('2d')
  const rng=stream(891)
  ctx.scale(1536/291,384/74)
  ctx.translate(-93,-102)
  const g=ctx.createLinearGradient(0,102,0,176)
  g.addColorStop(0,'#741424')
  g.addColorStop(.3,'#9b1c32')
  g.addColorStop(.8,'#8a1228')
  g.addColorStop(1,'#481721')
  ctx.fillStyle=g
  ctx.fillRect(93,102,291,74)
  ctx.strokeStyle='#eee1c8'
  ctx.lineWidth=2.84
  ctx.lineJoin='round'
  ctx.lineCap='round'
  ctx.save()
  ctx.translate(-17.5,.25)
  ctx.scale(1.122,1)
  for(const d of legend)ctx.stroke(new Path2D(d))
  ctx.restore()
  ctx.lineWidth=2.39
  for(const [j,letter] of Array.from('OUTDOOR').entries()){
    ctx.save()
    ctx.translate(199+j*13.02,157)
    if(letter==='O'){
      ctx.beginPath()
      ctx.ellipse(3,5.1,3.55,4.41,0,0,TAU)
      ctx.stroke()
    }
    if(letter==='U')ctx.stroke(new Path2D('M0 1 L0 6 Q0 12 6 8 L6 1'))
    if(letter==='T')ctx.stroke(new Path2D('M0 1 L7 1 M3.5 1 L3.5 10'))
    if(letter==='D')ctx.stroke(new Path2D('M0 1 L0 10 Q8 10 7 5 Q7 1 0 1'))
    if(letter==='R')ctx.stroke(new Path2D('M0 10 L0 1 Q8 -1 6 5 L1 5 M3 5 L7 10'))
    ctx.restore()
  }
  line(ctx,135,164,165,164,1.55,'#e7d6bf')
  line(ctx,295,162,350,162,1.55,'#e7d6bf')
  for(let i=0;i<3400;i++)spot(ctx,93+rng()*291,102+rng()*74,rng()**3*.47,rng()<.5?'rgba(45,17,8,.38)':'rgba(236,204,164,.35)')
  for(let j=0;j<68;j++)haze(ctx,93+rng()*291,102+rng()*74,1+rng()*12,'49,20,21',rng()*.17)
  return encode(c,'Signcrafters Outdoor · drawn script')
}
export async function plaque(s){
  const panel=s.shop.material('Maker · crimson enamel',0xffffff,.56,.02,{color:await label()})
  const location=V(.346,-8.538,-.124)
  const w=2.311,h=.539,r=h/2
  const shape=[]
  for(const side of [1,-1])for(let j=0;j<=60;j++){
    const t=(j/60-.5)*Math.PI
    shape.push([side*(w/2-r+Math.cos(t)*r),side*Math.sin(t)*r])
  }
  const positions=[],indices=[],uv=[],normals=[]
  for(const [i,[x,y]] of shape.entries()){
    positions.push(x+location.x,y+location.y,location.z)
    uv.push(.5+x/w,.5-y/h)
    normals.push(0,0,1)
    if(i>1)indices.push(0,i-1,i)
  }
  const group='Nameplate · Signcrafters'
  s.shop.add(group,panel,meshGeometry(positions,indices,uv,normals))
  s.shop.add(group,s.m.edge,projectUV(extrusion(shape,.115,.0031).translate(location.x,location.y,location.z-.0582),1.3))
  for(const x of [-.847,.847]){
    s.pad(group,'Backing clips',move(location,x,0,-.147),undefined,.082,.582,.061,s.m.iron)
    for(const y of [-.234,.234])s.fasten(move(location,x,y,-.179),reverse(Z),.066,.0095,'through')
  }
  for(const y of [-.246,.246]){
    const v=location.y+y
    s.angle(group,V(-2.688,v,-.312),V(3.408,v,-.312),Z,.044,.042,.004)
    for(const x of [-2.688,3.408])s.fasten(V(x,v,-.32),reverse(Z),.068,.011,'through')
  }
  for(const sign of [-1,1])s.fasten(move(location,sign*1.09),Z,.025,.007,'blind')
}
