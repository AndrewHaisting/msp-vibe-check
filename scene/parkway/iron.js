import * as T from 'three'
import { batch, V, canvasMap, seedRandom, surface } from '../model.js'
import { nearDetail } from '../detail.js'
import { landY } from './profile.js'
import { paving } from './pavement.js'
import { strips } from './strips.js'

// Two original line drawings for the etched paving panels. In the early
// view a fan of timber posts supports the saddles. The later one looks
// up the roadway between the stone pylons of the second bridge.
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

function plinths(parent, m, floor) {
  const top = strips(parent, floor(paving(m.stone.map, slabs, 0xffffff, { drawing: engravings() })))
  const at = (x, z) => [x, landY(x, z) + .024, z, x - 62.02, z - 181.42]
  function pad(x1, z1, x2, z2) {
    const nx = Math.ceil(x2 - x1), nz = Math.ceil((z2 - z1) * 2)
    const row = i => Array.from({ length: nz + 1 }, (_, j) =>
      at(T.MathUtils.lerp(x1, x2, i / nx), T.MathUtils.lerp(z1, z2, j / nz)))
    const grid = Array.from({ length: nx + 1 }, (_, i) => row(i))
    top.add(grid)
    function side(edge) {
      top.add(edge.map(p => [p, [p[0], p[1] - .08, p[2], p[3], p[4] - .08]]))
    }
    side(grid[0])
    side(grid.at(-1).slice().reverse())
    side(grid.map(a => a[0]).reverse())
    side(grid.map(a => a.at(-1)))
  }
  pad(56.04, 178.38, 68.76, 181.42)
  pad(56.04, 181.42, 62.03, 183.38)
  pad(60.47, 183.38, 62.03, 184.78)
  pad(67.06, 181.42, 68.58, 182.05)
  pad(50.12, 188.19, 68.86, 190.54)
  pad(50.12, 187.34, 58.6, 188.19)
  pad(60.48, 188.12, 62.04, 188.19)
  pad(63.51, 187.28, 68.86, 188.19)
  pad(52.55, 190.54, 55.15, 193.16)
  pad(62.94, 190.54, 65.54, 193.16)
  top.finish()
  const setts = batch(parent)
  const random = seedRandom(1881)
  // Pale lines of paving stones pointing to the modern pier faces.
  for (const [cx, start, stop] of [[62.18, 175.79, 178.38], [82.86, 171.62, 181.96]]) {
    const count = Math.round((stop - start) / .255)
    const step = (stop - start) / count
    for (let i = 0; i < count; i++) {
      const z = start + (i + .5) * step
      for (let j = 0; j < 4; j++) {
        const x = cx + .362 * (j - 1.5)
        setts.box(m.stone, x, landY(x, z) - .028, z, .356, .094, step - .006,
          random() > .51 ? 0xfff2d9 : 0xefebdf)
      }
    }
  }
  setts.finish(() => false)
}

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

// Section of a rib as seen looking along the row of link bars.
// Extrude across the width. Use the same shape for the deep casting
// between the ribs, inset to leave a flange around the perimeter.
function web() {
  const shape = new T.Shape()
  shape.moveTo(.02, .04)
  shape.lineTo(.41, .02)
  shape.lineTo(.72, .33)
  shape.lineTo(.91, .55)
  shape.quadraticCurveTo(1.05, .71, .91, .84)
  shape.lineTo(.55, 1.12)
  shape.quadraticCurveTo(.27, 1.34, -.15, 1.26)
  shape.lineTo(-.29, 1.23)
  shape.lineTo(-.32, .95)
  shape.lineTo(-.25, .56)
  shape.closePath()
  for (const [y, z, rx] of [[.241, .202, .105], [.469, .137, .19],
    [.725, .03, .168], [.957, .023, .181], [.961, .433, .086]]) {
    const hole = new T.Path()
    hole.absellipse(z, y, rx, .064, 0, Math.PI * 2, true)
    shape.holes.push(hole)
  }
  return new T.ExtrudeGeometry(shape, {
    steps: 1, depth: .032, bevelSize: .005, bevelThickness: .004, bevelSegments: 1, curveSegments: 5,
  }).translate(0, 0, -.016).rotateY(-Math.PI / 2)
}

export function ironwork(parent, m, floor) {
  plinths(parent, m, floor)
  const parts = batch(parent)
  const mat = casting(m.rail.map)
  const rib = nearDetail(web(), 49)
  const hub = web()
  const stud = nearDetail(new T.CylinderGeometry(.045, .048, .056, 6).rotateZ(Math.PI / 2), 33)
  const eye = nearDetail(new T.TorusGeometry(.073, .027, 7, 19).rotateY(Math.PI / 2), 52)
  const random = seedRandom(1876)
  const tint = () => new T.Color(0xffffff).multiplyScalar(.62 + .51 * random())
  const bar = nearDetail(new T.BoxGeometry(), 94)
  const pin = new T.CylinderGeometry(.087, .087, 1, 14).rotateZ(Math.PI / 2)
  for (const [x, length] of [[53.85, 3.58], [64.24, 1.51]]) {
    const y = 2.829, z = 191.97
    const pos = (dx, h, dz) => V(x + dx, y + h, z + dz)
    parts.place(hub, mat, pos(0, .08, .034), V(29, .83, .71), undefined, 0x6e6151)
    parts.place(pin, mat, pos(0, .643, .316), V(1.88, 1, 1))
    for (const side of [-1, 1]) {
      parts.place(pin, mat, pos(.869 * side, .643, .316), V(.045, 1.29, 1.29), undefined, 0x958578)
    }
    for (let i = -10; i <= 10; i++) {
      parts.place(rib, mat, pos(.081 * i, 0, 0), V(1, 1, 1), undefined, tint())
    }
    for (let i = 0; i < 5; i++) {
      const h = .11 + .266 * i
      const span = [.5, .911, 1.29, 1.18, .83][i]
      const offset = [.21, .29, .31, .162, .038][i]
      parts.box(mat, x, y + h, z + offset, 1.814, .049, span, tint())
      if (i === 4) continue
      for (const dir of [-1, 1]) {
        parts.place(stud, mat, pos(dir * .836, h + .132, offset), V(1, 1, 1), undefined, tint())
      }
    }
    // Flat bars fan out from the pin. Only the upstream anchor
    // retains the long run to the eyes on the pavement.
    const long = length > 2
    const a = .34, dy = long ? .564 : .601
    const theta = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.atan2(dy, length))
    for (let i = -7; i <= 7; i++) {
      const dx = i * .073
      parts.place(bar, mat, pos(dx, .644 - dy / 2, a - length / 2),
        V(.031, .117, Math.hypot(length, dy)), theta, tint())
      if (long) parts.place(eye, mat, pos(dx, .081, a - length - .046), V(1, 1, 1), undefined, tint())
    }
    if (long) {
      const pitch = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), .81)
      parts.place(bar, mat, pos(0, .28, -2.11), V(1.48, .066, .833), pitch)
      for (const side of [-1, 1]) {
        parts.place(bar, mat, pos(.698 * side, .29, -2.11), V(.075, .099, .861), pitch)
      }
    }
  }
  parts.finish(() => false)
}
