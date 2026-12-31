import * as T from 'three'
import stations from './lamp-points.json' with {type:'json'}

export const scale = 90
export const tilt = Math.atan2(2.085,18.49)
export const pivot = [.02,1.62,0]
export const plane = new T.Matrix4().makeRotationZ(tilt).setPosition(...pivot)
export const frameSize = [19.2024,15.8496]
export const frameWidth = .31
export const bendRadius = 2.55
export const width = 1800
export const height = 1440
export const xSeam = n => 901 + n * 268
export const ySeam = n => 360.5 + n * 105.0
export const closestX = x => xSeam(Math.round((x-xSeam(0))/268))
export const closestY = y => ySeam(Math.round((y-ySeam(0))/105))
export const sheetDepth = .00215
export const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z)
export const P = (x,y,z=0) => V((x-900)/scale,(540-y)/scale,z).applyMatrix4(plane)
export const inverse = plane.clone().invert()
export const design = point => {
  const p = point.clone().applyMatrix4(inverse)
  return [900+p.x*scale,540-p.y*scale,p.z]
}
export const clamp = (value,min=0,max=1) => Math.min(max,Math.max(min,value))
export const mix = (a,b,t) => a+(b-a)*t
export const TAU = 2*Math.PI
export function stream(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5)|0
    let n = Math.imul(seed ^ seed >>> 15, 1 | seed)
    n = n + Math.imul(n ^ n >>> 7, 61 | n) ^ n
    return ((n ^ n >>> 14) >>> 0)/4294967296
  }
}
function keepClear(v,s,g) {
  return Math.abs(v-s)<g ? s + (v<s?-g:g) : v
}
export const bulbs = Object.entries(stations).flatMap(([glyph,rows])=>rows.map(([sx,sy])=>{
  const x = keepClear(sx,closestX(sx),2.9)
  const y = keepClear(sy,closestY(sy),2.9)
  return {x,y,glyph}
}))
export function samplePath(path,detail=4) {
  const commands=path.match(/[MLCQZ]|-?\d+(?:\.\d*)?/g)
  const p = new T.Path()
  let mode
  let first
  let i=0
  const out=[]
  const next=()=>+commands[i++]
  while(i<commands.length) {
    if(/[MLCQZ]/.test(commands[i])) mode=commands[i++]
    if(mode==='Z') break
    const x=next(),y=next()
    if(mode==='M') {
      first=[x,y]
      p.moveTo(x,y)
      mode='L'
      out.push(first)
    } else if(mode==='L') {
      p.lineTo(x,y)
      out.push([x,y])
    } else {
      if(mode==='Q') p.quadraticCurveTo(x,y,next(),next())
      else if(mode==='C') p.bezierCurveTo(x,y,next(),next(),next(),next())
      else throw Error('Invalid pen command '+mode)
      const c=p.curves.at(-1)
      const steps=Math.max(6,Math.ceil(c.getLength()/detail))
      for(let j=1;j<=steps;j++) out.push(c.getPoint(j/steps).toArray())
    }
  }
  return out
}
export const reflect = (points,x=900)=>points.map(([u,v])=>[2*x-u,v])
export const mirrorPath = path => path.replace(/(-?\d+(?:\.\d*)?)\s+(-?\d+(?:\.\d*)?)/g,(_,x,y)=>(1800-Number(x))+' '+y)
export const circle = (x,y,r,n=96)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(TAU*i/n),y+r*Math.sin(TAU*i/n)])
export const diamond = [[62,540],[900,93.6],[1738,540],[900,986.4]]
export const letters = [
  ['G','M227 387 L255 359 325 359 353 387 353 415 308 434 308 402 272 402 272 518 307 518 307 487 284 487 302 445 366 445 352 464 352 534 324 562 253 562 226 534Z'],
  ['R','M383 359 L501 359 527 387 527 466 503 490 529 542 549 562 468 562 479 546 455 494 445 494 445 544 462 562 382 562 400 543 400 378Z M445 403 L445 449 481 449 481 403Z'],
  ['A','M535 562 L554 543 598 378 582 359 665 359 651 378 696 543 716 562 636 562 647 546 641 525 603 525 597 546 612 562Z M615 481 L630 481 622.5 452Z'],
  ['I','M708 359 L788 359 771 378 771 543 788 562 708 562 725 543 725 378Z'],
  ['N','M801 359 L859 359 896 433 896 378 880 359 959 359 942 378 942 543 960 562 901 562 863 483 863 543 880 562 801 562 818 543 818 378Z'],
  ['B','M1045 359 L1161 359 1188 386 1188 451 1180 460 1188 469 1188 535 1161 562 1045 562 1062 543 1062 378Z M1109 403 L1109 437 1146 437 1146 403Z M1109 480 L1109 518 1146 518 1146 480Z'],
  ['E','M1216 359 L1345 359 1345 422 1325 404 1279 404 1279 436 1315 436 1334 419 1334 498 1315 481 1279 481 1279 518 1325 518 1345 500 1345 562 1216 562 1233 543 1233 378Z'],
  ['L','M1369 359 L1448 359 1431 378 1431 518 1476 518 1497 500 1497 562 1369 562 1386 543 1386 378Z'],
  ['T','M1486 359 L1612 359 1612 423 1594 404 1572 404 1572 543 1590 562 1508 562 1526 543 1526 404 1504 404 1486 423Z'],
  ['b','M613 635 L710 635 732 658 732 699 725 707 732 715 732 761 710 783 613 783 628 768 628 650Z M667 672 L667 690 695 690 695 672Z M667 726 L667 746 695 746 695 726Z'],
  ['e1','M767 635 L883 635 883 685 867 672 822 672 822 690 855 690 871 677 871 735 855 724 822 724 822 746 867 746 883 733 883 783 767 783 783 768 783 650Z'],
  ['e2','M912 635 L1028 635 1028 685 1012 672 967 672 967 690 1000 690 1016 677 1016 735 1000 724 967 724 967 746 1012 746 1028 733 1028 783 912 783 928 768 928 650Z'],
  ['r','M1053 635 L1151 635 1172 657 1172 700 1155 720 1176 766 1196 783 1139 783 1114 726 1109 726 1109 768 1124 783 1053 783 1068 768 1068 650Z M1109 672 L1109 691 1136 691 1136 672Z']
]
export const rimLeft = 'M279 359 C403 180 650 36 900 36'
export const rimRight = 'M900 36 C1150 36 1397 180 1521 359'
export const rimInner = 'M325 409 C419 188 666 57 900 57 C1134 57 1381 188 1475 409'
export const skirtEdge = 'M220 615 C219 649 193 674 188 706 C183 738 210 722 226 751 C245 783 208 810 205 844 C199 875 241 871 254 908 C273 947 246 974 249 1006 C253 1050 302 1031 342 1059 C382 1088 366 1114 371 1142 C379 1182 403 1186 450 1183 C487 1180 520 1208 533 1245 C550 1296 597 1267 649 1275 Q697 1281 726 1317 C749 1345 787 1342 815 1325 C838 1311 869 1302 900 1302'
export const top = [...samplePath(rimLeft),...samplePath(rimRight).slice(1)]
const left=samplePath(skirtEdge,2.5)
export const bottom=[...left,...reflect(left).reverse().slice(1)]
export const silhouette=[...top,...bottom.toReversed()]
export const rimBand = [...top,...samplePath(rimInner).reverse()]
export const rollOutside = 'M307 670 C411 880 657 1029 900 1029 C1143 1029 1389 880 1493 670'
export const rollInside = 'M398 719 C504 882 719 996 900 996 C1081 996 1296 882 1402 719'
export const logoM = 'M847 281 L870 171 881 171 901 225 921 171 932 171 955 281 932 281 920 229 901 281 880 229 870 281Z'
export const wingT = [[1486,359],[1612,359],[1612,423],[1594,404],[1572,404],[1572,488],[1486,442]]
