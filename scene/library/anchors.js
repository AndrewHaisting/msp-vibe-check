import { surface, canvasMap } from '../model.js'
import { fadeMaterial } from '../engine/reveal.js'
import { seedRandom } from './random.js'
import { paving } from './pavement.js'

const blocks = `
  vec2 scale=vec2(.69,.245);
  vec2 q=p/scale+.024*(grit-.23);
  q.x+=.47*floor(q.y);
  float stone=rand2(floor(q));
  float gap=max(groove(seam(q.x)*scale.x,.009,aa.x),groove(seam(q.y)*scale.y,.008,aa.y));
  float grain=texture2D(gravelMap,p*.51).g;
  vec3 rock=mix(vec3(.206,.135,.084),vec3(.461,.314,.191),stone);
  float wet=smoothstep(.01,.48,p.y+.28*grain);
  diffuseColor.rgb*=rock*relief*clamp(.63+5.7*grain,.57,1.46)*(1.-.7*gap)*(.34+.66*wet);
`

const fill = `
  float grain=texture2D(gravelMap,p*.48).g;
  vec3 rock=vec3(.273,.211,.173)*(.33+grain*8.41);
  diffuseColor.rgb*=rock*relief*(1.-.87*exp(-max(0.,edge)*2.65));
`

function engravings() {
  return canvasMap(768, 1024, ctx => {
    const random = seedRandom(1876)
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, 768, 1024)
    function line(color, width, ...points) {
      ctx.strokeStyle = color
      ctx.lineWidth = width
      ctx.beginPath()
      for (let j = 0; j < points.length; j += 2) ctx.lineTo(points[j], points[j + 1])
      ctx.stroke()
    }
    for (const masonry of [true, false]) {
      ctx.save()
      ctx.beginPath()
      ctx.rect(14, 10, 740, 439)
      ctx.clip()
      const ink = '#424242', paper = '#eee'
      for (let i = 0; i < 1450; i++) {
        const x = 762 * random(), y = 198 + 12 * Math.sin(.05 * x) + random() * 168
        line('#aaa', 1 + random() * 5, x, y, x + 34 * random(), y)
      }
      line(ink, 55, 0, 349, 768, 293)
      for (let i = 0; i <= 32; i++) {
        const t = i / 32
        const x = 386 + (t - .5) * 385
        line('#737373', 4, x, 278, 386 + (t - .5) * 1290, 465)
      }
      for (const side of [-1, 1]) {
        ctx.save()
        if (side < 0) {
          ctx.translate(768, 0)
          ctx.scale(-1, 1)
        }
        function legs(x, base, size) {
          ctx.save()
          ctx.translate(x, base)
          ctx.scale(size, size)
          for (let j = -2; j <= 2; j++) {
            line(ink, masonry ? 26 : 14, j * 28, 0, j * 14, -257)
            if (masonry) line('#555', 4, j * 27, 0, j * 13, -257)
          }
          if (masonry) {
            for (let j = 0; j < 14; j++) {
              const w = 64 - 2.21 * j
              line('#a7a7a7', 1.5, -w, -j * 18, w, -j * 18)
            }
            line(ink, 32, -34, -261, 34, -261)
            line(ink, 6, -28, -279, 0, -303, 28, -279)
            line(ink, 6, -51, -197, 51, -197)
            line(ink, 6, -57, -124, 57, -124)
          } else {
            line(ink, 15, -67, -21, 67, -21)
            line(ink, 10, -50, -136, 50, -136)
          }
          line(ink, 9, -47, -272, 47, -272)
          line(ink, 12, -78, -3, 79, -3)
          line(ink, 16, -86, 11, 86, 11)
          ctx.restore()
        }
        legs(430, 271, .32)
        legs(592, 349, 1)
        line(ink, 3, 592, 78, 796, 240)
        line(ink, 4, 430, 184, 477, 184, 532, 146, 592, 78)
        for (let j = 1; j < 13; j++) {
          const x = 430 + j * 13.5
          line(ink, 1.7, x, 188 - j * j * .74, x, 271 + 5.7 * j)
        }
        for (let h = 0; h < 4; h++) line(ink, 5, 430, 246 + h * 8, 781, 297 + h * 38)
        for (let i = 0; i < 18; i++) {
          const t = (i / 18) ** 2
          line(ink, 3 + t * 4, 430 + 351 * t, 246 + 51 * t, 430 + 351 * t, 271 + 147 * t)
        }
        ctx.restore()
      }
      if (masonry) line(ink, 11, 174, 89, 598, 89)
      line(ink, 70, 0, 415, 768, 415)
      ctx.fillStyle = paper
      ctx.textAlign = 'center'
      ctx.font = '52px sans-serif'
      ctx.fillText(masonry ? '1876 – 1891' : '1855', 384, 434)
      ctx.restore()
      ctx.font = '26px sans-serif'
      ctx.fillStyle = '#666'
      ctx.textAlign = 'center'
      ctx.fillText(masonry ? 'SECOND SUSPENSION BRIDGE' : 'FIRST SPAN ACROSS THE MISSISSIPPI RIVER', 384, 485, 730)
      line('#666', 2, 13, 500, 755, 500)
      ctx.translate(0, 512)
    }
  })
}

const slabs = `
  vec2 f=vec2(1.52);
  vec2 g=abs(fract(p/f+.5)-.5)*f;
  float cut=max(groove(g.x,.006,aa.x),groove(g.y,.006,aa.y));
  float edgeTool=max(groove(g.x,.041,aa.x),groove(g.y,.041,aa.y));
  vec3 tint=vec3(.42,.393,.354);
  vec2 q=vec2((vLocal.x-64.82)/2.72,(vLocal.z-179.74)/1.78)+.5;
  if(vLocal.z>185.)q=vec2((vLocal.x-65.17)/2.71,(vLocal.z-189.15)/1.71)+.5;
  vec2 inset=abs(q-.5);
  float border=max(inset.x,inset.y);
  float engraving=1.-smoothstep(.486,.499,border);
  if(border<.5){
    q.y=.5*(.992-.984*q.y+step(185.,vLocal.z));
    float etched=texture2D(drawing,q).r;
    tint*=mix(1.,.27+.73*etched,engraving*(1.-.65*smoothstep(.19,.33,grit)));
    cut=0.;
    edgeTool=0.;
  }
  vec2 d=abs(vLocal.xz-vec2(vLocal.x>59.?64.24:53.85,192.27));
  float rust=length(max(d-vec2(.76,.43),vec2(0.)));
  tint*=mix(vec3(.23,.124,.05),vec3(1.),smoothstep(.01,.29+.55*tone,rust));
  vec2 s=vLocal.xz-vec2(vLocal.x>59.?64.24:53.85,192.33);
  float run=vLocal.x>59.?1.54:3.71;
  float along=clamp((s.y+run)/run,0.,1.);
  vec2 span=vec2(abs(s.x)-.51,abs(s.y+run*.5)-run*.5);
  float dark=length(max(span,vec2(0.)));
  float penumbra=.062+.34*along;
  float occlusion=(1.-smoothstep(0.,penumbra,dark))*(.79-.47*along);
  if(vLocal.x<59.)occlusion=max(occlusion,
    .66*exp(-11.*length(max(vec2(abs(s.x)-.73,abs(s.y+2.16)-.07),vec2(0.)))));
  tint*=1.-occlusion;
  diffuseColor.rgb*=tint*(1.-.63*cut+.14*edgeTool)*relief;
`

function casting(map) {
  const mat = surface(0xffffff, { roughness: .66, metalness: .39 })
  mat.onBeforeCompile = shader => {
    shader.uniforms.pitting = { value: map }
    shader.fragmentShader = 'uniform sampler2D pitting;\n' + shader.fragmentShader
      .replace('#include <color_fragment>', `
        #include <color_fragment>
        vec3 p=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
        vec3 ox=texture2D(pitting,p.xy*1.24+vec2(.37,.62)*p.z).rgb;
        float spot=texture2D(pitting,p.yz*2.58+p.x*.73).r;
        float wear=smoothstep(.12,.44,ox.r+spot*.347);
        vec3 iron=mix(vec3(.048,.027,.022),vec3(.245,.063,.022),wear);
        vec3 coating=mix(iron,vec3(.42,.356,.253),smoothstep(.423,.742,ox.g+.131*spot));
        vec3 face=(vec4(vNormal,0.)*viewMatrix).xyz;
        float light=.5+.63*max(0.,face.y)+.19*abs(face.x);
        diffuseColor.rgb*=coating*light*mix(.39,1.,smoothstep(2.82,3.15,p.y))*(.53+2.34*ox.g);
      `)
  }
  return mat
}

export function anchorMaterials(m, floor) {
  const stone = m.stone.clone()
  const key = m.stone.customProgramCacheKey(), compile = m.stone.onBeforeCompile
  stone.customProgramCacheKey = () => key + '|world'
  stone.onBeforeCompile = shader => {
    compile.call(stone, shader)
    shader.vertexShader = shader.vertexShader.replace('instanceMatrix[3].xy', '(modelMatrix*instanceMatrix[3]).xy')
  }
  const prepare = paint => floor(paving(m.stone.map, paint, 0xffffff, { gravelMap: m.gravel }))
  const materials = {
    anchorStone: stone,
    anchorIron: casting(m.rail.map),
    pitBlock: prepare(blocks),
    pitFill: prepare(fill),
    pitSteel: surface(0x182d38, { roughness: .46, metalness: .41 }),
    pitTrim: surface(0x8d9296),
    pitRock: surface(0xffffff),
    etchedSlabs: floor(paving(m.stone.map, slabs, 0xffffff, { drawing: engravings() })),
  }
  for (const material of Object.values(materials)) fadeMaterial(material)
  return materials
}
