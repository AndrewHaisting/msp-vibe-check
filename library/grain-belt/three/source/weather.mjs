import {Path2D} from '@napi-rs/canvas'
import {width,height,stream,bulbs,tilt,clamp,xSeam,ySeam,closestX,closestY} from './layout.mjs'
import {anchors,connections} from './stations.mjs'
import {scars} from './marks.mjs'
import {contours} from './traces.mjs'
import {physicalImage,field,haze,stain,spot,line,scab} from './patina.mjs'

function inscription(ctx,random){
  ctx.save()
  ctx.translate(1168.2,66.8)
  ctx.scale(.269,.263)
  const marks=[
    'M132 230 L156 162 Q189 172 178 184 Q171 195 151 184 Q165 199 162 232',
    'M192 179 L217 192 M205 186 L187 239 M172 231 L205 246',
    'M215 261 L239 195 Q270 210 256 228 Q250 243 229 230',
    'M254 289 Q277 253 289 222',
    'M276 294 L302 242 299 281 324 255 310 309',
    'M332 323 L355 278 Q393 298 370 309 Q365 315 345 304 Q389 330 323 344 L310 340 332 319',
    'M412 315 L390 304 351 374 378 380 M374 337 L393 345',
    'M384 389 Q413 359 429 315 L416 403 M405 355 L422 363',
    'M416 410 L448 339 Q482 351 469 370 Q458 386 432 371 Q459 392 458 443 M418 409 L446 397',
    'M510 361 L485 411 M532 374 L507 426'
  ]
  ctx.lineJoin='round'
  ctx.lineCap='round'
  for(const s of marks){
    ctx.strokeStyle='rgba(230,188,222,'+(.5+random()*.25)+')'
    ctx.lineWidth=3.4+random()*2.6
    ctx.stroke(new Path2D(s))
  }
  for(const [x,y] of [[169,229],[210,246],[479,434],[500,445]])spot(ctx,x,y,5,'rgba(224,201,218,.62)')
  ctx.restore()
}
function scarsAndRuns(ctx,rng) {
  const slope=Math.tan(tilt)
  for(const {x,y,r,drop,cap} of scars) {
    const extent=(22+62*rng())*drop
    const dx=-extent*(slope+rng()*.052-.026)
    const at=cap?.21:.29
    haze(ctx,x,y,r*3.2,'57,26,10',at)
    for(let j=0;j<3;j++){
      const w=r*(j?1.6:.36)
      const k=.51+.52*rng()
      stain(ctx,x+(rng()-.5)*r*1.8,y,dx*k,extent*k,w,'rgba(76,29,5,'+(j?.114:.23)+')',rng)
    }
    if(drop>1)haze(ctx,x+dx*.25,y+extent*.25,r*6,'93,36,12',.12)
    scab(ctx,x,y,r*1.41,rng,'rgba(83,38,16,.59)')
    scab(ctx,x-.21,y-.25,r*1.09,rng,'rgba(198,130,83,.58)')
    spot(ctx,x,y,r*.93,cap?'#aaaba4':'#281719')
    if(!cap)spot(ctx,x,y,r*.8,'rgba(17,14,13,.79)')
    if(rng()<.42){
      for(let n=0;n<4;n++){
        const ox=(rng()-.5)*4.2*r,oy=(rng()-.5)*5*r
        spot(ctx,x+ox,y+oy,rng()*.55,'rgba(55,17,9,.57)')
      }
    }
  }
}
function seams(ctx,rng) {
  for(let i=-3;i<4;i++){
    const x=xSeam(i)
    for(const [w,a] of [[15,.034],[7,.063],[3,.14],[1.6,.24],[.82,.6]]) line(ctx,x,0,x,height,w,'rgba(24,15,9,'+a+')')
    for(let j=0;j<50;j++){
      const y=rng()*height
      const l=9+150*rng()
      const q=5*rng()-2.5
      stain(ctx,x+q,y,.92*rng(),l,.5+rng()*3,'rgba(55,22,12,'+(.057+rng()*.18)+')',rng)
    }
  }
  for(let i=-3;i<10;i++){
    const y=ySeam(i)
    const g=ctx.createLinearGradient(0,y-13,0,y+20)
    for(const [k,a] of [[0,0],[.29,.11],[.39,.42],[.45,.22],[.56,.12],[.78,.05],[1,0]])g.addColorStop(k,'rgba(40,20,10,'+a+')')
    ctx.fillStyle=g
    ctx.fillRect(0,y-13,width,33)
    line(ctx,0,y,width,y,.94,'rgba(17,4,4,.54)')
    line(ctx,0,y-.73,width,y-.73,.29,'rgba(221,177,134,.27)')
    for(let j=0;j<72;j++){
      const x=rng()*width,l=rng()*41
      const r=1.1+rng()**2*8
      stain(ctx,x,y,-l*.112,l,r,'rgba(58,24,7,'+(.08+rng()*.17)+')',rng)
      if(j%4===0)line(ctx,x-r*3,y+.9,x+r,y+.9,.48+rng()*.93,'rgba(95,41,18,.35)')
    }
  }
}
function overpaint(ctx,rng) {
  for(let i=0;i<60;i++){
    const x=1378+(rng()-.5)*20,y=887+2*rng()
    const dy=rng()*120
    stain(ctx,x,y,-.23*dy,dy,1.3+rng()*2.7,'rgba(197,203,201,'+(.1+rng()*.46)+')',rng)
    if(i<23) scab(ctx,x,y+rng()*7,1+rng()*2.6,rng,'rgba(119,53,34,.76)')
  }
  for(let i=0;i<175;i++){
    const y=890+rng()*80
    const x=1379-(y-890)*.215+rng()*15-7
    scab(ctx,x,y,.1+rng()*1.5,rng,'rgba(174,176,174,'+(.13+rng()*.51)+')')
  }
  for(const [x,y,r] of [[982,85,2.2],[985,84,1.5],[989,77,1.1],[984,89,.7],[574,1015,4.3],[588,1013,2.3],[1036,1208,3.4],[769,1207,3.1],[1042,1061,2.5]]){
    scab(ctx,x,y,r,rng,'rgba(194,187,185,.79)')
    for(let i=0;i<22;i++) spot(ctx,x+r*(rng()-.5)*3,y+r*(rng()-.5)*3,r*.22*rng(),'rgba(210,209,197,.41)')
  }
  line(ctx,981,87,993,63,.9,'rgba(191,184,184,.47)')
  line(ctx,982,89,1004,94,.63,'rgba(196,187,182,.51)')
  inscription(ctx,rng)
}
function rubs(ctx,rng) {
  for(const t of contours){
    const p=new Path2D()
    p.moveTo(...t.points[0])
    for(const [x,y] of t.points.slice(1)) p.lineTo(x,y)
    if(t.closed) p.closePath()
    for(const [s,a] of [[10,.065],[5.1,.117],[2.9,.14]]) {
      ctx.strokeStyle='rgba(48,30,19,'+a+')'
      ctx.lineWidth=s
      ctx.stroke(p)
    }
  }
  for(const a of anchors){
    if(a.key==='Frame') continue
    haze(ctx,a.x,a.y,4.8,'55,22,6',.61)
    const dy=5+rng()*25
    if(rng()<.64)stain(ctx,a.x,a.y,-dy*.114,dy,.34+rng()*.92,'rgba(86,47,22,.27)',rng)
  }
  for(const {x,y} of bulbs) {
    const r=3.2+rng()*.69
    if(rng()<.22){
      const h=6+rng()*22
      stain(ctx,x,y,-.113*h,h,.35+rng()*.81,'rgba(92,44,12,'+(.12+rng()*.21)+')',rng)
    }
    haze(ctx,x,y,r*1.72,'51,32,18',.65)
    haze(ctx,x,y,3.35,'55,37,25',.75)
    spot(ctx,x,y,r*.62,'rgba(38,20,9,.56)')
    for(let i=0;i<6;i++) {
      const a=rng()*Math.PI*2,d=1.27+rng()*1.74
      spot(ctx,x+d*Math.cos(a),y+d*Math.sin(a),rng()*.34,'rgba(85,51,19,.43)')
    }
  }
  for(let i=0;i<6400;i++) {
    const x=rng()*width,y=rng()*height
    const dx=x-closestX(x),dy=y-closestY(y)
    const atSeam=Math.min(Math.abs(dx),Math.abs(dy))<7
    const r=.07+rng()**4*(atSeam?1.03:.36)
    if(r>.45)scab(ctx,x,y,r,rng,'rgba(69,24,12,.58)')
    else spot(ctx,x,y,r,rng()<.6?'rgba(46,25,13,.62)':'rgba(213,192,159,.62)')
    if(i%41===0){
      const len=1+rng()*12
      const a=rng()*Math.PI*2
      line(ctx,x,y,x+len*Math.cos(a),y+len*Math.sin(a),.13+rng()*.1,'rgba(203,179,134,.35)')
    }
  }
}
export function deposits(ctx){
  const rng=stream(289358)
  rubs(ctx,rng)
  scarsAndRuns(ctx,rng)
  overpaint(ctx,rng)
  seams(ctx,rng)
}
export async function mineralFinish(canvas){
  const w=canvas.width,h=canvas.height
  const data=canvas.data()
  const halfW=w/2,halfH=h/2
  const pbr=Buffer.alloc(halfW*halfH*3)
  const out=Buffer.alloc(w*h*3)
  const rng=stream(63743)
  const q=field(5120)
  let pos=0,k=0,s=0
  for(let j=0;j<h;j++){
    const y=j*height/h
    for(let i=0;i<w;i++){
      const x=i*width/w
      let red=data[k],green=data[k+1],blue=data[k+2]
      k+=4
      const u=x+.113*y
      const grain=rng()-.5
      const cloud=q(x*.014,y*.011)+.6*q(u*.029,y*.034)+.31*q(x*.116,y*.127)
      const line=q(u*.13,y*.023)+.39*q(u*.49,y*.059)
      const plate=q(Math.floor((x-901)/268)+4,Math.floor((y-360.5)/105)+7)
      const wash=q(x/114,y/75)
      const pepper=q(x*1.22,y*1.36)
      let discolor=.938+cloud*.058+line*.027+grain*.096+wash*.041+plate*.052+pepper*.035
      let rough=.647+grain*.034+.057*line+.036*cloud
      const chalk=clamp((cloud*.49+q(x*.38,y*.32)*.35+wash*.13)-.18)*19
      const dust=2.8*cloud+1.7*line+3*grain
      if(y<115&&x<220) {
        discolor=1+grain*.016
        rough=x<120?.37:.32
      }
      if(red>green*2.45){
        green*=1+.1*cloud
        blue*=1+.08*cloud
        red*=.949
      }
      out[pos++]=clamp(Math.round(red*discolor+chalk+dust),0,255)
      out[pos++]=clamp(Math.round(green*discolor+chalk*.81+dust*.8),0,255)
      out[pos++]=clamp(Math.round(blue*discolor+chalk*.7+dust*.66),0,255)
      if((j&1)===0&&(i&1)===0) {
        pbr[s++]=255
        pbr[s++]=Math.round(255*clamp(rough))
        pbr[s++]=8
      }
    }
  }
  const [color,physical]=await Promise.all([
    physicalImage('Fired enamel · wash, salts and rain',out,w,h,94),
    physicalImage('Glaze · scattered reflection',pbr,halfW,halfH,91)
  ])
  return {color,physical}
}
