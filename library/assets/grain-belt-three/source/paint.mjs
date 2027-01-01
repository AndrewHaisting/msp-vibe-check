import {deposits,mineralFinish} from './weather.mjs'
import {finishes} from './finishes.mjs'
import {enamelGrain} from './patina.mjs'
import {frameMaps} from './border.mjs'
import {createCanvas,Path2D} from '@napi-rs/canvas'
import sharp from 'sharp'
import {bulbs,diamond,letters,rimBand,logoM,width,height,rollOutside,rollInside,samplePath,mirrorPath} from './layout.mjs'
import {glyphs,offset} from './polygons.mjs'
import {contours} from './traces.mjs'

export const palette={
  ink:'#191f2c',
  red:'#8a1020',
  gold:'#d99114',
  white:'#cdbb9e',
  midnight:'#092433',
  steel:'#797e89',
  silver:'#a6a5a1',
  lead:'#424957',
  pewter:'#595e69'
}
export const circuit={
  Frame:[[.009,1,.092],1.61],
  Diamond:[[1,.008,.002],3.2],
  Letters:[[1,.46,.095],2.35],
  Cap:[[1,.76,.3],1.52],
  Emblem:[[.056,1,.22],1.69]
}
export function path(points,closed=true){
  const p=new Path2D()
  p.moveTo(...points[0])
  for(let i=1;i<points.length;i++) p.lineTo(...points[i])
  if(closed) p.closePath()
  return p
}
export function disc(ctx,x,y,r,color){
  ctx.fillStyle=color
  ctx.beginPath()
  ctx.arc(x,y,r,0,Math.PI*2)
  ctx.fill()
}
export function fill(ctx,p,color){
  ctx.fillStyle=color
  ctx.fill(typeof p==='string'?new Path2D(p):p,'evenodd')
}
export function stroke(ctx,p,color,lineWidth){
  ctx.strokeStyle=color
  ctx.lineWidth=lineWidth
  ctx.stroke(typeof p==='string'?new Path2D(p):p)
}
export function panelCanvas(res=2){
  const canvas=createCanvas(width*res,height*res)
  const ctx=canvas.getContext('2d')
  ctx.scale(res,res)
  ctx.lineJoin='round'
  ctx.lineCap='round'
  return {canvas,ctx}
}
const double=(ctx,p,c)=>{
  fill(ctx,p,c)
  fill(ctx,mirrorPath(p),c)
}
function relief(ctx) {
  const {ink,white,steel,silver,lead,pewter}=palette
  ctx.fillStyle=steel
  ctx.fillRect(0,0,width,height)
  const rim='M190 636 Q366 899 478 895 Q540 1000 900 1044 Q1260 1000 1322 895 Q1434 899 1610 636 L1680 1500 L85 1500Z'
  fill(ctx,rim,lead)
  double(ctx,'M194 603 L348 670 C426 791 515 937 678 993 Q760 1039 900 1047 L900 1061 Q627 1052 545 995 C432 966 387 852 323 816 Q386 974 350 992 Q340 1027 307 1023 L268 1010 L222 914 L155 873Z',steel)
  double(ctx,'M300 715 Q384 855 546 942 Q472 873 421 785Z',white)
  double(ctx,'M190 590 L288 662 Q269 703 252 714 Q231 729 221 808 L168 722Z',silver)
  double(ctx,'M244 644 C210 673 200 699 200 729 L214 731 Q233 711 229 689Z',lead)
  double(ctx,'M241 647 Q219 708 242 702 Q252 678 241 647Z',ink)
  double(ctx,'M275 734 Q219 815 224 896 Q255 883 262 848 Q303 883 331 849 L304 725 Q389 855 428 927 Q480 981 469 990 Q393 1015 412 1169 L366 1206 L364 986 Q316 865 296 786Z',silver)
  double(ctx,'M280 735 Q213 834 223 875 Q260 853 267 849 L287 916 Q299 798 280 735Z',pewter)
  double(ctx,'M278 770 Q240 837 247 854 Q267 831 277 843 Q292 815 278 770Z',ink)
  double(ctx,'M268 780 Q264 826 280 839 Q286 800 268 780Z',silver)
  double(ctx,'M359 827 C288 875 279 1003 289 1038 Q320 1031 341 1065 Q339 1001 387 1062 C429 1004 370 956 359 827Z',pewter)
  double(ctx,'M345 866 C301 934 309 981 298 1027 C343 978 351 1014 386 1015 C395 957 355 949 345 866Z',lead)
  double(ctx,'M356 865 Q318 975 363 994 Q396 984 356 865Z',steel)
  double(ctx,'M357 870 Q342 973 368 991 Q400 991 357 870Z',white)
  double(ctx,'M309 1030 Q334 1008 366 1030 Q388 1050 383 1125 L335 1064Z',steel)
  double(ctx,'M329 1035 Q350 1018 370 1057 L368 1086Z',white)
  double(ctx,'M287 770 Q262 910 265 1003 L293 1015 Q291 932 290 901Z',white)
  double(ctx,'M368 1086 Q386 962 384 895 Q430 938 412 1032 Q397 1160 407 1186 L366 1194Z',silver)
  double(ctx,'M383 903 C388 981 382 1120 377 1163 L396 1175 Q414 958 383 903Z',white)
  double(ctx,'M487 948 Q433 993 407 1185 L439 1194 Q485 1138 542 1238 Q559 1021 487 948Z',pewter)
  double(ctx,'M493 969 C437 990 439 1104 427 1182 Q484 1055 538 1165 C539 1109 527 1037 493 969Z',lead)
  double(ctx,'M493 968 C455 1025 470 1134 516 1108 Q542 1071 493 968Z',steel)
  double(ctx,'M490 976 C476 1002 491 1115 518 1083 Q546 1045 490 976Z',white)
  double(ctx,'M448 1185 Q459 1127 505 1131 C540 1136 540 1205 535 1236Z',steel)
  double(ctx,'M458 1185 C479 1106 533 1154 520 1212Z',white)
  double(ctx,'M531 995 C568 1027 590 1097 557 1245 L524 1249 C558 1115 553 1096 531 995Z',silver)
  double(ctx,'M536 997 Q573 1105 544 1246 L531 1234 Q561 1122 536 997Z',white)
  double(ctx,'M651 1065 C592 1094 586 1195 582 1306 L608 1311 Q610 1217 651 1209 L705 1207 Q737 1245 701 1316 L750 1336 C787 1128 697 1061 651 1065Z',pewter)
  double(ctx,'M649 1062 C626 1100 620 1177 607 1262 Q647 1152 722 1239 L738 1172 Q713 1048 649 1062Z',ink)
  double(ctx,'M676 1046 Q633 1056 637 1134 C643 1197 711 1197 723 1154 Q730 1051 676 1046Z',pewter)
  double(ctx,'M677 1044 C635 1048 633 1164 680 1164 C724 1164 726 1045 677 1044Z',steel)
  double(ctx,'M617 1288 Q630 1179 689 1211 Q733 1224 715 1319Z',steel)
  double(ctx,'M721 1073 Q789 1140 750 1338 L711 1331 Q751 1190 721 1073Z',silver)
  double(ctx,'M728 1095 Q768 1188 736 1325 L722 1316 Q747 1185 728 1095Z',white)
  double(ctx,'M639 1073 Q588 1104 580 1290 L605 1290 Q609 1130 639 1073Z',steel)
  double(ctx,'M628 1102 Q588 1169 596 1270 L605 1271 Q604 1176 628 1102Z',silver)
  fill(ctx,'M790 1351 C778 1151 829 1070 901 1070 C976 1070 1022 1151 1010 1351Z',pewter)
  fill(ctx,'M807 1335 Q805 1080 901 1080 Q997 1080 993 1335 Q900 1250 807 1335Z',ink)
  fill(ctx,'M842 1122 Q860 1051 924 1075 Q984 1092 951 1176 Q940 1212 873 1198 Q836 1193 842 1122Z',pewter)
  fill(ctx,'M850 1122 C853 1051 948 1051 952 1128 Q955 1191 900 1193 Q846 1191 850 1122Z',steel)
  fill(ctx,'M807 1336 Q820 1215 898 1211 Q974 1202 983 1336Z',pewter)
  fill(ctx,'M812 1336 Q831 1232 900 1233 Q967 1227 979 1336Z',steel)
  double(ctx,'M800 1323 Q805 1169 847 1094 Q823 1194 820 1315Z',steel)
}
function artwork(ctx) {
  const {ink,red,gold,white,midnight,silver}=palette
  relief(ctx)
  stroke(ctx,rollOutside,ink,31)
  const band=[...samplePath(rollOutside),...samplePath(rollInside).reverse()]
  fill(ctx,path(band),white)
  const crown=[[-100,-100],[1900,-100],...samplePath(rollInside).reverse()]
  fill(ctx,path(crown),midnight)
  fill(ctx,path(rimBand),silver)
  fill(ctx,path(diamond),gold)
  stroke(ctx,path(diamond),ink,3.6)
  fill(ctx,path(offset([[diamond]],-14,false)[0][0]),red)
  for(const [key,glyph] of glyphs) {
    const p=letters.find(([g])=>key===g)[1]
    fill(ctx,p,ink)
    const inset=offset([glyph],key.length===1&&key.toUpperCase()===key?-4.65:-4.35,false)
    for(const polygon of inset) {
      const shape=new Path2D(polygon.map(ring=>'M'+ring.map(p=>p.join(' ')).join(' L')+'Z').join(' '))
      fill(ctx,shape,white)
    }
  }
  disc(ctx,901,230,72,white)
  disc(ctx,901,230,52.3,midnight)
  fill(ctx,logoM,white)
}
function equipment(ctx,emission){
  ctx.fillStyle=emission?'#ffffff':'#ddd8c8'
  ctx.fillRect(8,8,112,104)
  const shade=ctx.createLinearGradient(0,17,0,99)
  const colors=emission?['#ffffff','#fff9ef','#fffbec','#f5d89e','#ab6837']:['#ebe9de','#ece8dc','#e5dfce','#d1c7ae','#83745f']
  ;[0,.3,.67,.91,1].forEach((s,i)=>shade.addColorStop(s,colors[i]))
  ctx.fillStyle=shade
  ctx.fillRect(126,8,84,104)
}
function luminous(ctx){
  ctx.fillStyle='black'
  ctx.fillRect(0,0,width,height)
  for(const trace of contours) {
    const p=path(trace.points,trace.closed)
    for(const [w,c] of [[22,18],[13,30],[8,50],[5,77],[3.6,108],[2.35,138],[1.6,161]]) {
      const k=trace.key==='Diamond'?.95:.94
      stroke(ctx,p,'rgb('+[1,1,1].map(()=>Math.round(c*k)).join(',')+')',w)
    }
  }
  for(const [key,d] of letters) {
    fill(ctx,d,'#67491e')
    stroke(ctx,d,'#050505',6.3)
  }
  for(const {x,y} of bulbs){
    const g=ctx.createRadialGradient(x,y,0,x,y,9)
    g.addColorStop(0,'#cbbb91')
    g.addColorStop(.6,'#927837')
    g.addColorStop(1,'#6d542000')
    disc(ctx,x,y,9,g)
  }
  equipment(ctx,true)
}
export const encode=async (canvas,name,kind='jpeg',quality=94)=>{
  const s=sharp(canvas.data(),{raw:{width:canvas.width,height:canvas.height,channels:4}}).removeAlpha()
  const bytes=kind==='jpeg'?await s.jpeg({quality,chromaSubsampling:'4:4:4'}).toBuffer():await s.png().toBuffer()
  return {name,bytes,mimeType:'image/'+kind}
}
export async function makeMaterials(shop){
  const {canvas,ctx}=panelCanvas(4)
  artwork(ctx)
  deposits(ctx)
  equipment(ctx,false)
  const finish=await mineralFinish(canvas)
  const glow=panelCanvas(2)
  luminous(glow.ctx)
  const emission=await encode(glow.canvas,'Night · local falloff', 'jpeg',97)
  const normal=await enamelGrain()
  const mats={}
  for(const [key,c] of Object.entries(circuit)){
    const maps=key==='Frame'?await frameMaps():{...finish,emission,normal,normalChannel:1,strength:.78}
    mats[key]=shop.material('Light · '+key,0xffffff,key==='Frame'?.62:1,key==='Frame'?.018:1,maps,c)
  }
  await finishes(shop,mats)
  return mats
}
