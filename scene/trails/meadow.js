import * as T from 'three'
import { plazaLocal } from './columbia.js'
import { ground } from '../river/ground.js'
import { surfaceLevel } from '../river/course.js'
import { compact } from '../quality.js'
import { seedRandom } from '../model.js'
import { gust } from '../wind.js'
import { shadeGLSL } from '../river/shade.js'
import { onStrip, strips } from './lines.js'
import { inPark } from '../parkway/grade.js'

const key = (x, z) => Math.floor(x / 16) * 1024 + Math.floor(z / 16)
const vertexShader =
  gust +
  shadeGLSL +
  `
  attribute vec4 root;
  attribute vec2 variety;
  varying vec3 pigment;
  uniform float time, night;
  void main() {
    float h = abs(root.w);
    float d = distance(cameraPosition,root.xyz);
    float fade = 1.-smoothstep(16.,34.,d);
    vec2 dir = variety;
    vec2 spread = mat2(dir.x,dir.y,-dir.y,dir.x)*position.xz;
    float tip = max(position.y,0.);
    float breeze = windAt(root.xz,time)*sin(3.2*time+root.x*3.7+root.z);
    spread.x += h*tip*tip*breeze*.4;
    vec3 site = root.xyz+vec3(spread.x,position.y*h*fade-.014,spread.y);
    vec2 shade = visibility(root.xz);
    float light = sqrt(shade.x*shade.y);
    vec3 leaf = mix(vec3(.08,.121,.026),vec3(.325,.354,.071),.5+.5*dir.x);
    vec3 sun = mix(vec3(.18,.24,.27),vec3(1.25,1.04,.83),light);
    pigment = leaf*mix(sun,vec3(.045,.067,.14),night)*(.32+tip*.95)*(.82+.24*dir.y);
    if (position.y>1.18) pigment=mix(vec3(.95,.52,.068),vec3(.88,.8,.57),step(.21,dir.y))*(.24+.76*light)*(1.-.88*night);
    if (position.y>1.18 && (root.w<0. || h<.18 || dir.x<.27)) site=root.xyz-vec3(0.,.05,0.);
    gl_Position = projectionMatrix*modelViewMatrix*vec4(site,1.);
  }`

export function meadow(scene, night, clock) {
  const random = seedRandom(2639)
  const cells = new Map()
  strips((type, half, line) => {
    if (type === 6 || type === 16 || line[0].y !== null) return
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1],
        b = line[i]
      if (a.x < -1160 || a.x > 2310 || a.z < -1540 || a.z > 510) continue
      const length = b.station - a.station
      const dx = (b.x - a.x) / length,
        dz = (b.z - a.z) / length
      for (const side of [-1, 1]) {
        for (let t = random() * 0.3; t < length; t += 0.14 + random() * 0.23) {
          const wide = random() ** 3
          const width = (a.half ?? half) * (1 - t / length) + (b.half ?? half) * t / length
          const offset = side * (width + 0.025 + wide * 2.46)
          const x = a.x + t * dx - dz * offset,
            z = a.z + t * dz + dx * offset
          if (x > 561 && x < 618 && z > 51 && z < 91) {
            const [u,v]=plazaLocal(x,z)
            if (u > -29 && u < 25 && v > (u<5 ? -6.62 : -4.22) && v < 12) continue
          }
          if (inPark(x, z) || onStrip(x, z, 0.935)) continue
          const y = ground(x, z)
          if (y < surfaceLevel(x, z) + 0.07) continue
          const tuft = Math.sin(x * 0.52 + z * 0.17) + Math.cos(z * 0.41 - x * 0.16)
          const tall = type >= 3 && wide > 0.12 && tuft > 0.67
          const height = (tall ? 0.19 + 0.25 * random() : 0.049 + 0.067 * random()) * (0.86 + 0.14 * tuft)
          const k = key(x, z)
          if (!cells.has(k)) cells.set(k, [])
          const angle = 6.28 * random()
          cells.get(k).push(x, y, z, height, Math.cos(angle), Math.sin(angle))
        }
      }
    }
  })
  for (const [x, z, height, angle] of scene.userData.grasses) {
    const k = key(x, z)
    if (!cells.has(k)) cells.set(k, [])
    cells.get(k).push(x, ground(x, z), z, -height, Math.cos(angle), Math.sin(angle))
  }
  for (const [k, list] of cells) cells.set(k, new Float32Array(list))
  const geometry = new T.InstancedBufferGeometry()
  const positions = []
  for (let j = 0; j < (compact ? 9 : 16); j++) {
    const a = j * 2.4,
      x = 0.18 * random() * Math.cos(a),
      z = 0.16 * random() * Math.sin(a)
    const dx = 0.011 * Math.cos(a),
      dz = 0.011 * Math.sin(a)
    positions.push(
      x - dx,
      -0.32,
      z - dz,
      x + dx,
      -0.32,
      z + dz,
      x + dx * 4,
      0.53 + random() * 0.62,
      z + dz * 4,
    )
  }
  for (let j = 0; j < 3; j++) {
    const x = 0.091 * j - 0.09,
      z = 0.11 * Math.sin(2.7 * j),
      tip = 1.21 + j * 0.11
    positions.push(x - 0.003, -0.03, z, x + 0.003, -0.03, z, x, tip, z)
    for (let i = 0; i < 5; i++) {
      const a = i * 1.2566
      const u = 0.031 * Math.cos(a),
        v = 0.031 * Math.sin(a)
      positions.push(
        x,
        tip,
        z,
        x + u - v * 0.52,
        tip + 0.037,
        z + v + u * 0.52,
        x + u + v * 0.52,
        tip + 0.037,
        z + v - u * 0.52,
      )
    }
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  const data = new T.InstancedInterleavedBuffer(new Float32Array(6 * (compact ? 3100 : 6400)), 6)
  data.setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('root', new T.InterleavedBufferAttribute(data, 4, 0))
  geometry.setAttribute('variety', new T.InterleavedBufferAttribute(data, 2, 4))
  const mesh = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      uniforms: { time: clock, night, woodlandShade: { value: scene.userData.woodlandShade } },
      side: T.DoubleSide,
      vertexShader,
      fragmentShader: `
      varying vec3 pigment;
      void main(){
        gl_FragColor=vec4(pigment,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  )
  mesh.layers.set(1)
  mesh.frustumCulled = false
  mesh.name = 'Grass along the paths'
  scene.add(mesh)
  let lastX, lastZ
  scene.userData.meadow = ({ position: { x, y, z } }) => {
    if (y > 57) {
      mesh.visible = false
      return
    }
    if (Math.abs(x - lastX) < 1.5 && Math.abs(z - lastZ) < 1.5) {
      mesh.visible = geometry.instanceCount > 0
      return
    }
    lastX = x
    lastZ = z
    let n = 0
    for (let r = 0; r <= 3; r++)
      for (let i = -r; i <= r; i++)
        for (let j = -r; j <= r; j++) {
          if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue
          const row = cells.get(key(x + i * 16, z + j * 16))
          if (!row) continue
          for (let p = 0; p < row.length && n < data.array.length; p += 6) {
            if ((x - row[p]) ** 2 + (z - row[p + 2]) ** 2 > 37 ** 2) continue
            for (let k = 0; k < 6; k++) data.array[n++] = row[p + k]
          }
        }
    geometry.instanceCount = n / 6
    mesh.visible = n > 0
    if (!n) return
    data.clearUpdateRanges()
    data.addUpdateRange(0, n)
    data.needsUpdate = true
  }
}
