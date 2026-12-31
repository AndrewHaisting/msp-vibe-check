import {samplePath,skirtEdge,reflect,circle,P,TAU,frameSize,frameWidth,bendRadius,V} from './layout.mjs'

const traces=[]
const emit=(key,name,points,closed=false,z=.068)=>traces.push({key,name,points,closed,z})
const pair=(name,path)=>{
  const p=samplePath(path,1.8)
  emit('Cap',name+' · west',p)
  emit('Cap',name+' · east',reflect(p))
}
emit('Diamond','Diamond · outside',samplePath('M76 535 L890 100 Q900 94 910 100 L1725 536 Q1733 540 1725 544 L909 981 Q901 986 892 981 L76 545 Q68 540 76 535',.35),true,.103)
emit('Diamond','Diamond · inside',samplePath('M104 537 L891 113 Q900 108 909 113 L1695 537 Q1701 540 1695 543 L909 967 Q900 972 891 967 L104 543 Q97 540 104 537',.35),true,.103)
emit('Emblem','Brewer · roundel',circle(901,230,71.8,180),true)
emit('Emblem','Brewer · M',samplePath('M855 270 L873 177 Q877 165 881 178 L897 224 Q901 232 905 223 L921 178 Q925 166 929 177 L946 270',1.4))
emit('Cap','Crown · outer arc',samplePath('M301 355 C407 181 655 38.5 900 38.5 C1145 38.5 1393 181 1499 355',3))
emit('Cap','Crown · inner arc',samplePath('M342 376 C442 185 680 57 900 57 C1120 57 1358 185 1458 376',3))
emit('Cap','Lip · upper line',samplePath('M396 714 C511 890 728 999 900 999 C1072 999 1289 890 1404 714',3))
emit('Cap','Lip · lower line',samplePath('M308 670 C413 883 654 1030 900 1030 C1146 1030 1387 883 1492 670',3))
const fringe=samplePath(skirtEdge,1.8).map(([x,y])=>[x+Math.max(0,1-x/900)*3.5,y-2.2])
emit('Cap','Skirt · scalloped edge',[...fringe,...reflect(fringe).reverse().slice(1)])
pair('Crimp 1','M246 646 Q235 659 212 711 Q208 723 215 721 C222 705 231 701 235 702 Q238 701 239 686 Q244 676 246 686 Q249 700 235 754')
pair('Crimp 2','M281 733 Q254 780 231 856 Q230 870 237 866 C253 831 284 858 274 791 Q271 771 279 774 C293 776 272 887 265 921')
pair('Crimp 3','M380 902 Q404 961 382 1006 Q378 1016 386 1035 C402 1073 381 1134 379 1159')
pair('Crimp 3 shoulder','M377 1013 C355 997 342 1003 332 1009 Q327 1013 315 1032 Q301 1045 302 1027 Q308 941 337 879 Q344 867 345 879 C328 927 338 987 367 1002')
pair('Crimp 4','M534 1005 C558 1081 548 1095 539 1107 Q527 1125 541 1146 Q557 1168 539 1243')
pair('Crimp 4 shoulder','M536 1126 C521 1114 502 1131 491 1109 Q475 1072 491 985 Q501 966 489 975 C456 1009 430 1139 434 1168 Q438 1188 450 1175 C482 1123 501 1138 516 1130')
pair('Crimp 5','M728 1113 C737 1195 696 1180 702 1206 Q739 1237 718 1308')
pair('Crimp 5 shoulder','M705 1199 C681 1214 659 1178 631 1219 Q618 1234 611 1257 Q600 1271 601 1256 C600 1202 616 1109 640 1087 Q648 1082 641 1103 C631 1148 645 1162 653 1186')
emit('Cap','Crimp 6',samplePath('M821 1293 C828 1238 869 1214 908 1211 C958 1207 964 1263 980 1314 Q991 1329 991 1311 C993 1244 984 1160 968 1131 Q960 1118 960 1137 C965 1201 936 1210 909 1210 C844 1211 840 1205 843 1130 Q839 1116 834 1132 Q804 1214 810 1292 Q813 1307 821 1293',1.8))
export const contours=traces
export function roundedRectangle(inset,steps=68) {
  const w=frameSize[0]/2-frameWidth/2
  const h=frameSize[1]/2-frameWidth/2
  const centers=[[w-bendRadius,h-bendRadius],[-w+bendRadius,h-bendRadius],[-w+bendRadius,-h+bendRadius],[w-bendRadius,-h+bendRadius]]
  return centers.flatMap(([x,y],corner)=>Array.from({length:steps+1},(_,i)=>{
    const a=(corner+i/steps)*TAU/4
    return V(x+(bendRadius+inset)*Math.cos(a),y+(bendRadius+inset)*Math.sin(a),0)
  }))
}
export const lightPath=trace=>trace.points.map(([x,y])=>P(x,y,trace.z))
