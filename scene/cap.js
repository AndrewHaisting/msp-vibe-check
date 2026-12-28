import * as T from 'three'
import { mesh } from './model.js'
import { signFinish, weather } from './enamel.js'

const tau = 2 * Math.PI
export const centerY = 1.66
export const tilt = 0.111
const c = Math.cos(tilt),
  s = Math.sin(tilt)
function plate(x, y) {
  return [x * c - y * s, centerY + y * c + x * s]
}
function cap(angle, band = 1) {
  const x = Math.sin(angle),
    y = Math.cos(angle)
  const up = T.MathUtils.smoothstep(y, -0.25, 0.25)
  const lerp = T.MathUtils.lerp
  const a = lerp(6.18 + 0.75 * band, 6.67 + 0.77 * band, up)
  const b = lerp(5.06 + 0.35 * band, 5.39 + 0.23 * band, up)
  const curve = lerp(0.102 + 0.045 * band, 0.092 + 0.019 * band, up)
  return [a * x, b * y * (1 - curve * x * x)]
}
export function rim(band = 1) {
  return Array.from({ length: 161 }, (_, i) => plate(...cap((i * tau) / 160, band)))
}

const folds = 11
function flutedEdge(a, band) {
  const t = 2 * a - 1
  const angle = t * (1.66 - 0.177 * t * t)
  const [x, y] = cap(Math.PI - angle, 0.72)
  const roll = Math.cos(a * folds * tau)
  const lip = (0.5 - 0.5 * roll) ** 0.84
  const flare = t * (1.77 - 0.406 * t * t)
  const endX = (7.96 - 0.235 * lip) * Math.sin(flare)
  const endY = -(8.94 - 0.517 * lip) * Math.cos(t * (1.53 - 0.16 * t * t))
  const z =
    -0.097 + band * (-0.054 + 0.045 * roll + 0.009 * Math.cos(2 * a * folds * tau)) - 0.055 * band ** 12
  return [...plate(T.MathUtils.lerp(x, endX, band), T.MathUtils.lerp(y, endY, band)), z]
}

const pleatGLSL = `
float within(float d){ float w=max(.004,fwidth(d)); return smoothstep(-w,w,d); }
vec3 pleat(float across, float y){
  float x=.5-.5*across, up=1.-y;
  vec3 dark=vec3(.029,.030,.034), gray=vec3(.099,.099,.117), silver=vec3(.287,.309,.323), pearl=vec3(.509,.527,.515), white=vec3(.783,.791,.708);
  vec3 c=mix(dark,silver,within(mix(.116,.34,up*up)-x));
  c=mix(c,pearl,within(mix(.074,.17,up)+.05*sin(3.14*min(1.,up*1.2))-x));
  c=mix(c,white,within(.02-abs(x-mix(.10,.02,smoothstep(.3,.93,y))))*within(y-.19)*within(.93-y));
  float strip=mix(.19,.33,smoothstep(.9,.2,y));
  c=mix(c,gray,within(mix(.05,.035,up)-abs(x-strip))*within(y-.166)*within(.98-y));
  c=mix(c,white,within(mix(.034,.016,up)-abs(x-strip-.005))*within(y-.225)*within(.94-y));
  vec2 oval=vec2((x-.5)/.234,(y-.36)/.24);
  c=mix(c,silver,within(1.-length(oval)));
  c=mix(c,pearl,within(1.-length(oval/vec2(.79,.86))));
  float arch=.64+.36*pow(min(1.,abs(x-.5)/.274),2.6);
  c=mix(c,gray,within(y-arch)); c=mix(c,silver,within(y-arch-.062)); c=mix(c,pearl,within(y-arch-.156));
  return mix(c,dark,max(within(.128-y),within(y-.974)));
}`

function contourTubes(light, ink) {
  const hem = Array.from({ length: folds * 32 + 1 }, (_, i) => i / (folds * 32))
  light.path(
    hem.map((a) => flutedEdge(a, 1)),
    ink,
    0.04,
  )
  function forward(a, v, depth = 0.093) {
    const [x, y, z] = flutedEdge(a, v)
    return [x, y, z + depth]
  }
  light.path(
    hem.map((a) => forward(a, 0.898)),
    light.cream,
    0.025,
  )
  const leg = new T.Path()
  leg.moveTo(0.154, 0.895)
  leg.bezierCurveTo(0.162, 0.62, 0.201, 0.336, 0.295, 0.214)
  leg.quadraticCurveTo(0.317, 0.18, 0.309, 0.245)
  leg.quadraticCurveTo(0.275, 0.475, 0.391, 0.554)
  const arc = new T.Path()
  arc.moveTo(0.154, 0.891)
  arc.quadraticCurveTo(0.206, 0.699, 0.391, 0.554)
  arc.quadraticCurveTo(0.5, 0.544, 0.609, 0.554)
  arc.quadraticCurveTo(0.794, 0.699, 0.846, 0.891)
  const prong = leg.getPoints(8)
  const bar = arc.getPoints(9)
  for (let i = 0; i < folds; i++) {
    const home = (u, v) => forward((i + u) / folds, v)
    for (const right of [false, true])
      light.path(
        prong.map(({ x, y }) => home(right ? 1 - x : x, y)),
        light.cream,
        0.023,
      )
    light.path(
      bar.map(({ x, y }) => home(x, y)),
      light.cream,
      0.023,
    )
  }
}

export function skirt(parent, light, ink, stock) {
  const positions = [],
    uvs = [],
    colors = [],
    indices = []
  const cols = folds * 32,
    rows = 14
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const a = i / cols,
        band = j / rows
      positions.push(...flutedEdge(a, band))
      uvs.push(a * folds, 1 - band)
      const shade = (0.46 + 0.54 * Math.abs(2 * a - 1) ** 1.55) * (0.77 + 0.23 * band)
      colors.push(shade, shade, shade)
      if (i && j) {
        const b = j * (cols + 1) + i
        indices.push(b - cols - 2, b - 1, b - cols - 1, b - 1, b, b - cols - 1)
      }
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const skirt = signFinish(0xffffff, {
    vertexColors: true,
    roughness: 0.67,
    metalness: 0.09,
    side: T.DoubleSide,
  })
  weather(skirt, { helpers: pleatGLSL, folds: true, coat: 'diffuseColor.rgb*=pleat(along.x/255.,along.y/255.);\n' })
  stock(skirt)
  mesh(parent, geo, skirt)
  contourTubes(light, ink)
  light.coat(skirt, 0xffd885, 0.64)
}

export function panel(parent, points, z, depth, color, stock) {
  const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
  const geo = new T.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: 0.012,
    bevelThickness: 0.012,
  })
  const finish = signFinish(color, { metalness: 0.017, roughness: 0.44 })
  if (stock) stock(finish)
  mesh(parent, geo, finish, 0, 0, z - depth)
  return finish
}
