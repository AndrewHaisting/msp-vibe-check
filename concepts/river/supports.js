import * as T from 'three'
import { batch, V, surface } from './model.js'
import { start, end, directions, grade, cast, outer } from './alignment.js'
import { finishMaterial } from './finishes.js'
import { scrollwork } from './ironwork.js'

// Both arches spring from the same three battered piers. This profile
// is reused for the shallower arch of the high tower strut.
export function arch(span, spring, rise, top, depth, recesses = []) {
  const shape = new T.Shape()
  shape.moveTo(-span * 0.5, spring)
  shape.quadraticCurveTo(0, spring + rise * 2, span * 0.5, spring)
  shape.lineTo(span * 0.5, top)
  shape.lineTo(-span * 0.5, top)
  shape.closePath()
  shape.holes = recesses
  return new T.ExtrudeGeometry(shape, {
    depth,
    curveSegments: 24,
    bevelSize: 0.034,
    bevelThickness: 0.035,
    bevelSegments: 1,
  }).translate(0, 0, -depth * 0.5)
}

function limestone(m, night, time) {
  return finishMaterial(m.stone, 0xffeac2, {
    scale: 3.4,
    strength: 0.78,
    roughness: 0.84,
    uniforms: { isDark: night, seconds: time },
    coating: `
   vec3 base=texture2D(map,vMapUv).rgb;
   vec3 aggregate=texture2D(map,vMapUv.yx*3.17).rgb;
   vec3 wash=texture2D(map,vMapUv*vec2(7.,1.05)).rgb;
   float y=stationP.y;
   float x=stationP.x;
   float z=stationP.z;

   // Offset each bed joint and change the bond length from course to
   // course. Fade the mortar towards an average below two pixels per row.
   float course=(y+(wash.r-.25)*.095)*4.52;
   float row=floor(course);
   float offset=fract(row*row*.29681);
   float unit=(x+z+aggregate.r*.043)*(1.16+offset*.63)+offset;
   float joint=abs(fract(unit+.5)-.5);
   float grout=abs(fract(course+.5)-.5);
   float footprint=fwidth(course);
   float width=clamp(footprint,.03,.2);
   float gap=smoothstep(.0,width*.41+.026,min(grout,.8*joint));
   float variation=fract(.51814*floor(unit)+.2146*row+.117*row*row);
   float bricks=(1.-smoothstep(4.,6.,abs(z+21.)))*(1.-smoothstep(7.,7.68,y));
   float mason=mix(.54+.32*gap+.21*variation,.956,smoothstep(.31,1.03,footprint));
   vec3 block=mix(vec3(1.),vec3(1.21,1.08,.88)*mason,bricks);
   float tide=y+.6*(aggregate.r-.24)+.24*(base.r-.21);
   float wet=.32+.68*smoothstep(.14,.82,tide);
   float moss=smoothstep(.18,.39,wash.g+base.g*.33)*(1.-smoothstep(.28,1.19,tide));
   float shadow=.46+.54*smoothstep(.0,.56,abs(y-2.31));
   block*=mix(vec3(1.),vec3(.18,.30,.14),moss);
   diffuseColor.rgb*=block*mix(base,vec3(base.r),.47)*(.17+2.63*aggregate.r+1.02*wash.g)*wet*shadow;
  `,
    shading: `
   vec3 n=inverseTransformDirection(normal,viewMatrix);
   float side=abs(x);
   float under=1.-smoothstep(18.,31.,side);
   float air=max(smoothstep(-26.,-1.,z),smoothstep(17.,31.,side));
   float back=1.-smoothstep(-40.,-17.,z);
   float archShade=smoothstep(4.3,8.45,y);
   float contact=mix(1.,.152,under*back);
   float shaft=min(side,abs(side-21.73));
   vec2 corner=max(vec2(shaft,abs(z+21.))-vec2(2.6,2.65),0.);
   contact*=mix(.29,1.,smoothstep(0.,1.34,length(corner)+max(0.,y-2.29)));
   contact*=1.-.65*archShade*under;
   contact*=mix(1.-under*.634,1.,isDark);
   float movement=texture2D(map,stationP.xy*.22+vec2(-.048*seconds,.024*seconds)).r;
   vec3 bounce=vec3(.104,.074,.041)*(.46+movement*1.86)*(.2+air)*max(.12,n.z);
   outgoingLight=reflectedLight.directDiffuse+reflectedLight.directSpecular+
    (reflectedLight.indirectDiffuse+reflectedLight.indirectSpecular)*contact;
   outgoingLight+=diffuseColor.rgb*bounce*(1.-isDark);
   // Soft spill from path lights at either stair and two recessed fittings
   // above the road. Keep the upper recesses of the pier caps dark.
   float stair=length(vec3(side-25.2,(y-5.8)*1.48,z+37.9));
   float road=length(vec3(side-12.5,(y-3.4)*1.74,z+31.));
   float edgeLight=length(vec3(x-22.,y-4.4,(z+18.)*.62));
   float strip=exp(-.42*abs(x+1.5)-.1*abs(z+15.));
   vec3 amber=vec3(1.45,.60,.214)*(2.3*exp(-.346*stair)+.51*exp(-.228*road));
   amber+=vec3(1.14,.67,.303)*(.7*exp(-.31*edgeLight)+.48*strip);
   float median=exp(-.063*side-.28*abs(z+19.)-.132*abs(y-8.));
   amber+=vec3(.43,.235,.085)*median+vec3(.43,.22,.085)*exp(-.53*length(vec2(side-21.57,z+19.)));
   outgoingLight+=isDark*amber*diffuseColor.rgb*(.76+.24*n.z)*(1.-.47*archShade);
  `,
  })
}

function lookout(parts, stone, side, z, y, trim, ornament) {
  const { place, box, beam } = parts
  const x = side * 23.76
  // The outside walk swings around the tower on an octagonal cantilever.
  place(
    cast([
      [-4.55, 4.65, 5.44, 0.48, -side * 1.9],
      [-4.39, 4.75, 5.55, 0.52, -side * 1.9],
      [-2.97, 6.58, 7.58, 1.48, -side * 1.02],
      [-2.87, 6.89, 7.79, 1.51, -side * 0.97],
      [-1.39, 9.71, 11.85, 2.91],
      [-1.24, 9.81, 11.96, 2.98],
      [-1.13, 10.03, 12.13, 3.13],
      [-0.95, 10.13, 12.19, 3.18],
      [0, 9.72, 11.92, 3.03],
    ]),
    stone,
    V(x, y, z),
    V(1, 1, 1),
  )
  const outline = [
    [20.21, -5.92],
    [25.52, -5.92],
    [28.46, -2.94],
    [28.46, 2.94],
    [25.52, 5.92],
    [20.21, 5.92],
  ]
  for (let j = 1; j < outline.length; j++) {
    const [a, b] = outline[j - 1],
      [u, v] = outline[j]
    const x0 = side * a,
      x1 = side * u,
      z0 = z + b,
      z1 = z + v
    const len = Math.hypot(x1 - x0, z1 - z0)
    const theta = Math.atan2(x1 - x0, z1 - z0)
    const q = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), theta)
    box(stone, (x0 + x1) * 0.5, y + 0.328, (z0 + z1) * 0.5, 0.297, 0.681, len + 0.112, 0xd8d1c3, theta)
    beam(trim, [x0, y + 1.427, z0], [x1, y + 1.427, z1], 0.104, true)
    beam(trim, [x0, y + 0.728, z0], [x1, y + 0.728, z1], 0.058)
    const count = Math.round(len / 0.55)
    for (let n = 0; n < count; n++) {
      const f = (n + 0.5) / count
      place(
        ornament,
        trim,
        V(x0 + (x1 - x0) * f, y + 0.754, z0 + (z1 - z0) * f),
        V(1, 0.636, len / count),
        q,
      )
      if (n % 4 === 0)
        box(
          trim,
          x0 + ((x1 - x0) * n) / count,
          y + 1.02,
          z0 + ((z1 - z0) * n) / count,
          0.092,
          0.78,
          0.12,
          0xe2ecec,
          theta,
        )
    }
  }
}

export function supports(parent, m, night, time) {
  const stone = limestone(m, night, time)
  const parts = batch(parent)
  const { place, box, finish } = parts
  const archway = arch(21.7, 5.82, 1.69, 8.72, 3.58)
  const column = cast([
    [1.62, 5.42, 5.52, 0.57],
    [2.516, 5.33, 5.41, 0.52],
    [2.61, 5.16, 5.25, 0.49],
    [7.11, 4.61, 4.66, 0.38],
    [7.34, 4.93, 4.88, 0.45],
    [8.95, 5.02, 4.96, 0.42],
  ])
  const trim = surface(0x3c7c86, { roughness: 0.43, metalness: 0.26 })
  const ornament = scrollwork(2)
  const unit = V(1, 1, 1)
  for (const z of [start, end]) {
    const h = grade(z)
    place(column, stone, V(0, 0, z), unit)
    for (const side of directions) {
      place(column, stone, V(side * (outer + 0.42), 0, z), unit)
      place(archway, stone, V(side * 10.84, 0, z), unit)
      lookout(parts, stone, side, z, h, trim, ornament)
      box(stone, side * 10.77, 8.769, z, 21.63, 0.173, 3.84, 0x98856c)
      for (let n = 0; n < 7; n++) {
        const x = side * (1.1 + n * 3.36)
        box(m.dark, x, 8.917, z, 0.74, 0.188, 1.26)
        box(m.girder, x, 9.02, z, 0.86, 0.048, 1.43)
      }
    }
  }
  finish()
  return stone
}
