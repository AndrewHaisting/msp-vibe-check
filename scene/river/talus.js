import { onStrip } from '../trails/lines.js'
import { hazeGLSL } from '../haze.js'
import { inPark } from '../parkway/grade.js'
import { rockGLSL } from './strata.js'
// Two near-field batches. Large fractured beds are also visible in the
// mirror. The smallest gravel dissolves into the shared ground texture.
import * as T from 'three'
import { seedRandom } from '../model.js'
import { FloatRows } from '../records.js'
import { compact } from '../quality.js'
import { toSun } from '../sky.js'
import { shadeGLSL } from './shade.js'
import { level } from './course.js'
import { cell } from './ground.js'

const { sqrt, floor, min, max, sin, cos } = Math
const vertexShader = `
  attribute vec4 center, extent, bearing;
  uniform float focus;
  varying vec3 p, pigment;
  varying float wet, occlusion, shelf;
  void main(){
    float distance=length(cameraPosition-center.xyz)/focus;
    float amount=1.-smoothstep(.63,1.,distance/extent.w);
    vec3 q=position;
    float seed=bearing.z;
    q.x+=q.y*(seed-.5)*.32+q.z*(fract(seed*37.2)-.5)*.48;
    q.y+=q.z*(fract(seed*8.)-.5)*.68+q.x*(fract(seed*3.4)-.5)*.42;
    q.z+=q.y*(fract(seed*21.)-.5)*.39;
    float jitter=fract(dot(position,vec3(8.51,19.71,14.51))+.53+seed*42.83)-.5;
    q.xz*=1.+.57*jitter;
    q.y+=jitter*.62;
    shelf=bearing.w;
    q*=extent.xyz*amount;
    q.xz=mat2(bearing.x,bearing.y,-bearing.y,bearing.x)*q.xz;
    p=q+center.xyz;
    wet=p.y-center.w;
    float lift=position.y*.5+.5;
    pigment=mix(vec3(.059,.054,.05),vec3(.254,.201,.139),seed);
    pigment=mix(pigment,mix(vec3(.137,.114,.091),vec3(.397,.321,.239),seed),bearing.w);
    pigment+=vec3(.036,.04,.047)*(fract(seed*14.94)-.26);
    occlusion=.19+.81*smoothstep(-.17,1.,lift);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`

const fragmentShader =
  shadeGLSL +
  rockGLSL +
  `
  varying vec3 p,pigment;
  varying float wet,occlusion,shelf;
  uniform vec3 sun;
  uniform float night;
  uniform sampler2D scree;
  void main(){
    vec3 face=normalize(cross(dFdx(p),dFdy(p)));
    vec2 stone=vec2(p.x+.38*p.z,p.z+p.y*.73);
    float dust=texture2D(scree,stone*.16).r;
    vec2 d=visibility(p.xz+face.xz*.62);
    float dry=smoothstep(.05,.63,wet+.114*dust);
    vec3 rock=strataAt(p);
    face=battered(face,rock);
    float direct=max(0.,dot(face,sun)+.076*dust);
    float above=.69+.31*face.y;
    vec3 light=vec3(.26,.357,.48)*above*(.44+.56*d.x)+vec3(1.96,1.4,.98)*direct*(.28+.72*d.y);
    light=mix(light,vec3(.034,.049,.105)*above,night);
    vec3 tint=pigment*occlusion*(.38+.62*dry)*clamp(.78+dust*1.58,.62,1.42);
    tint*=mix(.69+.31*rock.x,rock.x,shelf);
    vec3 air=mix(vec3(.386,.44,.497),vec3(.053,.067,.13),night);
    float fog=length(cameraPosition-p)*${hazeGLSL};
    gl_FragColor=vec4(mix(air,tint*light,exp(-fog*fog)),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

const stride = 12,
  cellSize = 96
function stones(scene, mat, capacity, ledges) {
  const g = new T.InstancedBufferGeometry()
  const v = [],
    ix = []
  const count = 6
  for (let i = 0; i < count; i++) {
    const a = (i * 6.283) / count
    const x = cos(a),
      z = sin(a)
    v.push(
      x * 0.83,
      -0.91 + 0.21 * sin(6 * i),
      z * 0.84,
      x,
      0.047 + 0.26 * sin(5.24 * i),
      z,
      x * (ledges ? 0.96 : 0.71),
      0.83 + 0.12 * cos(7.12 * i),
      z * (ledges ? 0.93 : 0.72),
    )
    const l = i * 3,
      n = ((i + 1) % count) * 3
    ix.push(l, l + 1, n, l + 1, n + 1, n, l + 1, l + 2, n + 1, n + 1, l + 2, n + 2)
    if (i > 0 && i < count - 1) ix.push(2, n + 2, l + 2)
  }
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  g.setIndex(ix)
  const data = new T.InstancedInterleavedBuffer(new Float32Array(stride * capacity), stride)
  data.setUsage(T.DynamicDrawUsage)
  for (const [i, name] of ['center', 'extent', 'bearing'].entries())
    g.setAttribute(name, new T.InterleavedBufferAttribute(data, 4, i * 4))
  const mesh = new T.Mesh(g, mat)
  mesh.name = ledges ? 'Bedrock shelves' : 'Gravel and riprap'
  mesh.frustumCulled = false
  if (!ledges) mesh.layers.set(1)
  scene.add(mesh)
  return { mesh, data, capacity, count: 0 }
}

function deposits(geo) {
  const p = geo.attributes.position.array
  const field = geo.attributes.strata.array
  const ix = geo.index.array
  const rng = seedRandom(3717)
  const cells = new Map()
  function lay(x, y, z, w, h, d, angle, shelf) {
    if (onStrip(x, z)) return
    const key = cell(floor(x / cellSize), floor(z / cellSize))
    if (!cells.has(key))
      cells.set(key, {
        x: (floor(x / cellSize) + 0.5) * cellSize,
        z: (floor(z / cellSize) + 0.5) * cellSize,
        ledges: new FloatRows(stride, 64),
        stones: new FloatRows(stride, 64),
        radius: 0,
      })
    const c = cells.get(key)
    const range = min(495, 38 + w * (shelf ? 103 : 169))
    c.radius = max(c.radius, range)
    const row = shelf ? c.ledges : c.stones
    const i = row.next(), data = row.block
    data[i] = x
    data[i + 1] = y
    data[i + 2] = z
    data[i + 3] = level(x, z)
    data[i + 4] = w
    data[i + 5] = h
    data[i + 6] = d
    data[i + 7] = range
    data[i + 8] = cos(angle)
    data[i + 9] = sin(angle)
    data[i + 10] = rng()
    data[i + 11] = shelf ? 1 : 0
  }
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i],
      b = ix[i + 1],
      c = ix[i + 2]
    const x = p[3 * a],
      y = p[3 * a + 1],
      z = p[3 * a + 2]
    if (inPark(x, z, 9)) continue
    if (x < -5660 || x > 9800 || (x > -345 && x < 230 && z > -70 && z < 154)) continue
    const inland = min(field[a * 4 + 1], field[b * 4 + 1], field[c * 4 + 1])
    if (inland > 62) continue
    const bed = max(field[a * 4 + 3], field[b * 4 + 3], field[c * 4 + 3])
    const sand = (field[a * 4 + 2] + field[b * 4 + 2] + field[c * 4 + 2]) / 3
    const dx = p[3 * b] - x,
      dy = p[3 * b + 1] - y,
      dz = p[3 * b + 2] - z
    const ex = p[3 * c] - x,
      ey = p[3 * c + 1] - y,
      ez = p[3 * c + 2] - z
    const nx = dy * ez - dz * ey,
      ny = dz * ex - dx * ez,
      nz = dx * ey - dy * ex
    const area = sqrt(nx * nx + ny * ny + nz * nz) * 0.5
    if (area < 0.27) continue
    const steep = 1 - ny / (2 * area)
    const angle = Math.atan2(nx, -nz)
    if (inland === 0) {
      const wet =
        field[a * 4] < 0 && field[b * 4] < 0
          ? [a, b, c]
          : field[b * 4] < 0 && field[c * 4] < 0
            ? [b, c, a]
            : field[c * 4] < 0 && field[a * 4] < 0
              ? [c, a, b]
              : null
      if (wet) {
        const [l, r, s] = wet.map((k) => k * 3)
        const span = Math.hypot(p[l] - p[r], p[l + 2] - p[r + 2])
        const depth = (area * 2) / max(span, 0.1)
        // Vary the size of the stone and the width of the band together.
        const patch = 0.74 + 0.3 * sin(0.061 * x + 0.083 * z) + 0.25 * cos(0.52 * x - 0.38 * z)
        const density = (sand > 0.25 ? 0.13 : 1.11 + patch) * span
        for (let k = 0; k < density; k++) {
          const f = rng(),
            q = rng() ** 2
          const u = min(0.68, (q * min(3.5, patch * 3.2)) / depth)
          const v = (1 - u) * f,
            t = 1 - u - v
          const scale = (sand > 0.25 ? 0.48 : 1) * (0.096 + rng() ** 1.86 * 0.49) * (0.6 + 0.62 * patch)
          lay(
            t * p[l] + v * p[r] + u * p[s],
            t * p[l + 1] + v * p[r + 1] + u * p[s + 1] + 0.28 * scale,
            t * p[l + 2] + v * p[r + 2] + u * p[s + 2],
            scale * (1 + rng()),
            scale * (0.71 + 0.61 * rng()),
            scale * (1 + rng()),
            rng() * 6.28,
            false,
          )
        }
      }
    }
    if (sand > 0.33 || steep < 0.116 || (!bed && inland > 17)) continue
    const density = bed ? 0.22 : steep > 0.25 ? 0.145 : 0.056
    const number = min(236, floor(area * density + rng()))
    for (let j = 0; j < number; j++) {
      const k = sqrt(rng()),
        v = k * rng(),
        u = k - v
      const radius = 0.28 + rng() ** 1.26 * (bed ? 1.97 : 1.31)
      lay(
        x + dx * u + ex * v,
        y + dy * u + ey * v,
        z + dz * u + ez * v,
        radius * (1.11 + 1.63 * rng()),
        radius * (0.086 + 0.23 * rng()),
        radius * (0.117 + 0.29 * rng()),
        angle + 0.28 * (rng() - 0.5),
        true,
      )
    }
  }
  for (const c of cells.values()) {
    c.ledges = c.ledges.pack()
    c.stones = c.stones.pack()
  }
  return Array.from(cells.values())
}

export function talus(scene, geo) {
  const cells = deposits(geo)
  const focus = { value: 1 },
    night = { value: 0 }
  const mat = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      sun: { value: toSun },
      woodlandShade: { value: scene.userData.woodlandShade },
      cut: { value: scene.userData.cut },
      scree: { value: scene.userData.gravel },
      focus,
      night,
    },
  })
  const slabs = stones(scene, mat, 18000, true),
    chips = stones(scene, mat, 12000, false)
  const batches = [slabs, chips]
  scene.userData.talus = (camera, lens) => {
    const m = camera.matrixWorld.elements,
      eye = camera.position
    const width = 1 / camera.projectionMatrix.elements[0],
      edge = width + 0.086 * (1 + width)
    const scale = (focus.value = min(3.35, lens * (compact ? 0.239 : 0.412)))
    slabs.count = chips.count = 0
    for (const c of cells) {
      const cx = c.x - eye.x,
        cz = c.z - eye.z
      if (cx * cx + cz * cz > (c.radius * scale + 69) ** 2) continue
      fill(c.ledges, slabs)
      fill(c.stones, chips)
    }
    for (const b of batches) {
      b.mesh.visible = b.count > 0
      if (!b.count) continue
      b.mesh.geometry.instanceCount = b.count
      b.data.clearUpdateRanges()
      b.data.addUpdateRange(0, b.count * stride)
      b.data.needsUpdate = true
    }
    function fill(row, b) {
      for (let j = 0; j < row.length && b.count < b.capacity; j += stride) {
        const x = row[j] - eye.x,
          z = row[j + 2] - eye.z
        const radius = row[j + 7] * scale
        if (x * x + z * z > radius * radius) continue
        const y = row[j + 1] - eye.y
        const forward = -m[8] * x - m[10] * z + Math.abs(m[9]) * (Math.abs(y) + 2 * (eye.y + 34))
        if (Math.abs(m[0] * x + m[2] * z) > (forward + 8) * edge + 8) continue
        const n = b.count++ * stride
        for (let k = 0; k < stride; k++) b.data.array[n + k] = row[j + k]
      }
    }
  }
  return (value) => {
    night.value = Number(value)
  }
}
