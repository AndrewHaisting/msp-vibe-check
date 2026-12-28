import { sites } from '../engine/catalog.js'
import { parcels } from '../engine/coverage.js'
import { environment } from '../environment/calendar.js'
import * as T from 'three'
import { plazaLocal } from '../geography/columbia.js'
import { ground } from '../geography/ground.js'
import { surfaceLevel } from '../river/course.js'
import { compact } from '../quality.js'
import { seedRandom } from '../model.js'
import { verge } from '../library/verge.js'
import { gust } from '../environment/wind.js'
import { shadeGLSL } from '../environment/woodland-shade.js'
import { onStrip, strips } from '../geography/lines.js'
import { inPark } from '../geography/parkway-grade.js'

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
    ${environment.bare ? 'leaf=vec3(.41,.29,.152)*(.63+.38*dir.x);' : ''}
    vec3 sun = mix(vec3(.18,.24,.27),vec3(1.25,1.04,.83),light);
    pigment = leaf*mix(sun,vec3(.045,.067,.14),night)*(.32+tip*.95)*(.82+.24*dir.y);
    if (position.y>1.18) pigment=mix(vec3(.95,.52,.068),vec3(.88,.8,.57),step(.21,dir.y))*(.24+.76*light)*(1.-.88*night);
    if (position.y>1.18 && (${environment.month < 6 || environment.month > 10 ? 'true' : 'false'} || root.w<0. || h<.18 || dir.x<.27)) site=root.xyz-vec3(0.,.05,0.);
    gl_Position = projectionMatrix*modelViewMatrix*vec4(site,1.);
  }`

export function meadow(scene, night, clock) {
  const random = seedRandom(2639)
  const paved = parcels(sites.filter(site => site.vergeCut).map(site => ({
    ...site, coverage: site.vergeCut, surround: undefined,
  })))
  const grasses = verge((x, z) => {
    if (x > 561 && x < 618 && z > 51 && z < 91) {
      const [u, v] = plazaLocal(x, z)
      if (u > -29 && u < 25 && v > (u < 5 ? -6.62 : -4.22) && v < 12) return
    }
    if (inPark(x, z) || onStrip(x, z, .935) || paved(x, z)) return
    const y = ground(x, z)
    if (y >= surfaceLevel(x, z) + .07) return y
  })
  strips((type, half, line) => {
    if (type === 6 || type === 16 || line[0].y !== null) return
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1]
      if (a.x < -1160 || a.x > 2310 || a.z < -1540 || a.z > 510) continue
      grasses.edge(a, line[i], half, type >= 3)
    }
  })
  for (const [x, z, height, angle] of scene.userData.grasses)
    if (!paved(x, z)) grasses.plant(x, ground(x, z), z, height, angle)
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
  let lastX, lastZ, filling
  scene.userData.meadow = ({ position: { x, y, z } }, settle) => {
    if (y > 57) {
      mesh.visible = false
      return
    }
    if (!filling && Math.abs(x - lastX) < 1.5 && Math.abs(z - lastZ) < 1.5) {
      mesh.visible = geometry.instanceCount > 0
      return
    }
    lastX = x
    lastZ = z
    const { count, pending } = grasses.collect(x, z, data.array, settle ? Infinity : performance.now() + 1)
    filling = pending
    geometry.instanceCount = count
    mesh.visible = count > 0
    if (count) {
      data.clearUpdateRanges()
      data.addUpdateRange(0, count * 6)
      data.needsUpdate = true
    }
    return pending
  }
}
