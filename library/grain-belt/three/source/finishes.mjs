import {agedPlate} from './steel-finish.mjs'
import {clamp,stream,mix,TAU} from './layout.mjs'
import {physicalImage,tileNoise,heightNormal} from './patina.mjs'

const recipes={
  rubber:{name:'Weather seal · carbon EPDM',base:[44,40,37],size:512,frequency:42,rough:.78,metal:0,grit:.028,age:.34,oxide:0},
  resin:{name:'Socket · moulded phenolic',base:[57,51,44],size:512,frequency:44,rough:.46,metal:.018,grit:.014,age:.3,oxide:0},
  zinc:{name:'Hardware · hot zinc',base:[155,148,132],size:512,frequency:61,rough:.42,metal:.76,grit:.035,age:.79,oxide:.37},
  bronze:{name:'Hardware · aged brass',base:[151,103,57],size:512,frequency:76,rough:.42,metal:.82,grit:.026,age:.83,oxide:.55},
  steel:{name:'Spring clips · stainless',base:[167,161,151],size:512,frequency:86,rough:.39,metal:.87,grit:.017,age:.46,oxide:.09},
  iron:{name:'Structure · bituminous paint',base:[64,69,76],size:1024,frequency:1.4,rough:.6,metal:.33,grit:.04,age:.82,oxide:.88},
  edge:{name:'Rolled sheet · aged edge',base:[60,59,60],size:768,frequency:2.3,rough:.55,metal:.46,grit:.037,age:.87,oxide:.74},
  back:{name:'Reverse · grey counter-enamel',base:[91,101,109],size:1024,frequency:.72,rough:.65,metal:.28,grit:.027,age:.61,oxide:.39},
  rust:{name:'Old seats · iron oxide',base:[75,51,35],size:384,frequency:63,rough:.77,metal:.29,grit:.083,age:.94,oxide:1.2},
  ceramic:{name:'Porcelain · aged ivory',base:[181,169,145],size:512,frequency:76,rough:.4,metal:.015,grit:.019,age:.4,oxide:.095},
  cement:{name:'Piers · old concrete',base:[130,126,111],size:768,frequency:.83,rough:.95,metal:0,grit:.14,age:1.2,oxide:0}
}
function fleck(u,v,q) {
  const i=Math.floor(u),j=Math.floor(v)
  let distance=10,value=0
  for(let r=j-1;r<=j+1;r++) for(let c=i-1;c<=i+1;c++){
    const cx=c+.5+q(c/64,r/64,64)*.49
    const cy=r+.5+q((c+9)/64,r/64,64)*.47
    const d=(u-cx)**2+(v-cy)**2
    if(d<distance){
      value=q(c/64,(r+7)/64,64)
      distance=d
    }
  }
  return value
}
async function texture(name,spec,seed) {
  const {base,size:n,rough,metal,grit,age,oxide}=spec
  const q=tileNoise(seed),r=tileNoise(seed+33),rng=stream(seed+8532)
  const color=Buffer.alloc(n*n*3),physical=Buffer.alloc(n*n*3)
  const heights=new Float32Array(n*n)
  let k=0
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=i/n,v=j/n
    const grain=rng()-.5
    const large=q(u,v,4)*.67+q(u,v,8)*.34
    const mid=q(u,v,32)*.65+r(u,v,64)*.35
    const fine=q(u,v,128)*.77+r(u,v,256)*.3
    const streak=r(u,v,64,4)*.77+r(u,v,256,8)*.22
    const leach=age*(mid*.55+large*.41+streak*.31)
    const wear=r(u,v,8)*.43+r(u,v,16)*.34+q(u,v,64)*.19+.18*fine+.119*grain
    const rust=clamp((wear-(.945-.45*oxide))*16)*Math.min(1,oxide*1.5)
    const orange=clamp(.6*wear+fine*.25+mid*.48+grain*.55)
    const lip=clamp(1-Math.abs((wear-(.945-.45*oxide))*23))*oxide
    const frost=name==='zinc'?fleck(u*64,v*64,q):0
    const groove=name==='steel'||name==='bronze'?r(0,v,1,512)*.7:0
    const porous=name==='cement'||name==='rubber'
    const pit=porous?clamp((.46-grain)**18+Math.max(0,fine-.72)*2):0
    const scale=1+leach*.21+grain*.16+frost*.17+groove*.12+fine*.082-pit*.24
    const chalk=Math.max(0,(mid+.67*large+.55*grain)-.38)*age*28
    const rustTint=52+orange*103
    color[k]=clamp(Math.round(mix(base[0]*scale+chalk,rustTint,rust)+lip*8),0,255)
    color[k+1]=clamp(Math.round(mix(base[1]*scale+chalk*.85,rustTint*.53,rust)),0,255)
    color[k+2]=clamp(Math.round(mix(base[2]*scale+chalk*.67,rustTint*.32,rust)),0,255)
    physical[k++]=255
    physical[k++]=Math.round(255*clamp(rough+leach*.135+grain*.11+groove*.12+fine*.05+rust*.23+frost*.066))
    physical[k++]=Math.round(255*clamp(metal*(1-rust*.84)+lip*.24))
    heights[j*n+i]=grit*(grain*.73+fine*1.42+mid*2.72+large*3.5+lip*1.8-pit*1.98+groove*.35+frost*.55-rust*2.43)
  }
  const [albedo,gloss,normal]=await Promise.all([
    physicalImage(spec.name,color,n,n,93),
    physicalImage(spec.name+' · roughness and metal',physical,n,n,93),
    heightNormal(spec.name+' · relief',n,n,heights)
  ])
  return {color:albedo,physical:gloss,normal,scale:spec.frequency}
}
export async function finishes(shop,materials){
  let seed=707
  for(const [key,spec] of Object.entries(recipes)){
    const maps=await texture(key,spec,++seed)
    materials[key]=shop.material(spec.name,0xffffff,1,1,maps)
  }
  materials.gusset=shop.material('Gusset · rubbed black oxide',0xffffff,1,1,await agedPlate())
  materials.black=shop.material('Undercuts · vulcanized seal',0x15161a,.86,.02)
  materials.lead=shop.material('Insulation · braided black',0x242326,.71,.045)
  materials.collar=shop.material('Neck crimp · nickel',0xb0a081,.38,.77)
  materials.safety=shop.material('Safety oxide · burnt orange',0x9d4726,.69,.12)
}
