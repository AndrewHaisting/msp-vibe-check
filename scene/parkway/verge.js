import * as T from 'three'
import { nearDetail } from '../detail.js'
import { seedRandom, surface, V } from '../model.js'
import { gust } from '../wind.js'
import { basins } from './basins.js'
import { inlandZ, trailWest, landY, wallStart, wallEnd } from './profile.js'

const { cos, sin, PI } = Math
const { clamp, lerp } = T.MathUtils

// Small tufts close the silhouette at the lip of the pavement. Give
// their normals an upward bias so both faces catch a little sky.
function tuft(random) {
  const vertices = [], colors = [], normals = []
  for (let j = 0; j < 21; j++) {
    const angle = j * 2.4
    const radius = random() * .073
    const x = radius * cos(angle), z = radius * sin(angle)
    const s = random() * 2 * PI, w = .003 + .0025 * random()
    const dx = cos(s) * w, dz = sin(s) * w
    const h = .033 + .043 * random()
    const reach = .012 + random() * .041
    const tip = random() * 5 + angle
    vertices.push(x - dx, -.009, z - dz, x + dx, -.009, z + dz,
      x + reach * cos(tip), h, z + reach * sin(tip))
    const tone = .69 + random() * .66
    for (const t of [.41, .59, 1.36]) {
      colors.push(t * tone, t * tone, .85 * t * tone)
      normals.push(.31 * sin(s), .951, -.31 * cos(s))
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  return nearDetail(geometry, 17)
}

function litter() {
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute([
    -.48, 0, .14, -.31, .37, -.24, .52, 0, -.18, .46, .14, .24, -.032, 1, -.05,
  ], 3))
  shape.setAttribute('color', new T.Float32BufferAttribute([
    .46, .46, .46, .81, .81, .77, .66, .66, .66, .76, .76, .73, 1, 1, 1,
  ], 3))
  shape.setIndex([0, 4, 1, 1, 4, 2, 2, 4, 3, 3, 4, 0])
  shape.computeVertexNormals()
  return nearDetail(shape, 17)
}

function cover(lit, time) {
  const material = surface(0xffffff, {
    side: T.DoubleSide, vertexColors: true, roughness: 1,
  })
  material.onBeforeCompile = shader => {
    shader.uniforms.clock = time
    shader.vertexShader = gust + 'uniform float clock;\n' +
      shader.vertexShader.replace('#include <project_vertex>', `
        vec3 anchor=instanceMatrix[3].xyz;
        vec4 mvPosition=modelViewMatrix*vec4(anchor,1.);
        float scale=min(3.,projectionMatrix[1][1]*.6);
        float nearEye=1.-smoothstep(8.,16.,length(mvPosition.xyz)/scale);
        vec3 offset=mat3(instanceMatrix)*transformed;
        float tip=max(0.,offset.y);
        if(tip>.024){
          float pulse=windAt(anchor.xz,clock)*sin(clock*3.1-anchor.x*2.27-anchor.z*1.65);
          offset.xz+=vec2(1.,-.35)*pulse*2.7*tip*tip;
        }
        offset.y=offset.y*nearEye-.032*(1.-nearEye);
        mvPosition+=modelViewMatrix*vec4(offset,0.);
        gl_Position=projectionMatrix*mvPosition;
      `)
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', `
      #include <normal_fragment_begin>
      normal*=faceDirection;
    `)
  }
  return lit(material)
}

function vigorAt(x) {
  return .5 + .23 * sin(x * .73) + .27 * sin(x * 1.48)
}

function planted(x, z, crossings) {
  for (const { ax, az, dx, dz, radius } of crossings) {
    if (x < ax - radius || x > ax + dx + radius) continue
    const u = x - ax, v = z - az
    const t = clamp((u * dx + v * dz) / (dx * dx + dz * dz), 0, 1)
    if ((u - dx * t) ** 2 + (v - dz * t) ** 2 < radius * radius) return false
  }
  return true
}

function addPatch(parent, material, shape, transforms) {
  if (!transforms.length) return
  const mesh = new T.InstancedMesh(shape, material, transforms.length)
  transforms.forEach(([matrix, tint], i) => {
    mesh.setMatrixAt(i, matrix)
    mesh.setColorAt(i, tint)
  })
  mesh.receiveShadow = true
  parent.add(mesh)
}

export function verge(parent, lit, crossings) {
  const time = { value: 0 }
  const material = cover(lit, time)
  const random = seedRandom(7081)
  const clump = tuft(random), chip = litter()
  const up = V(0, 1, 0)
  const matrix = (x, y, z, scale) => new T.Matrix4().compose(V(x, y, z),
    new T.Quaternion().setFromAxisAngle(up, random() * 2 * PI), scale)

  // Spend almost all of the geometry on the first metre, and keep
  // some taller clusters just outside the reach of the mower.
  for (let a = 9; a < 511; a += 19) {
    const lawn = [], bed = []
    const stems = basins.filter(tree => tree.x > a - 2 && tree.x < a + 21)
    for (let i = 0; i < 19 * 94; i++) {
      const x = a + 19 * random()
      const seat = x > wallStart && x < wallEnd
      const start = inlandZ(x), end = trailWest(x)
      const left = seat ? 1.94 : .043
      const spread = random()
      const d = left + spread ** 2 * (1.11 + .83 * vigorAt(x))
      const z = start + d
      if (z > end - .055 || !planted(x, z, crossings)) continue
      const vigor = .53 + .19 * sin(x * 1.79 + d) + .19 * sin(x * 4.5 + d * 6)
      const cover = clamp((Math.abs(x - 61) - 16) / 7, .045, 1)
      if (random() > (.44 + .77 * vigor) * cover) continue
      let bare = false
      for (const stem of stems) {
        if ((x - stem.x) ** 2 + (z - stem.z) ** 2 < (.76 * stem.width) ** 2) bare = true
      }
      if (bare) continue
      const y = landY(x, z)
      const grow = lerp(.53, 1.54, vigor) * (1 - .66 * spread ** 3)
      const size = (.33 + random() * .87) * grow
      const dry = random() < .037 || (d < .09 && random() < .23)
      const tint = new T.Color(dry ? 0xa39a54 : random() < .59 ? 0x769036 : 0x627d2e)
        .multiplyScalar(.68 + random() * .51)
      lawn.push([matrix(x, y, z, V(.94, size, .94)), tint])
    }
    for (let i = 0; i < 19 * (a > 65 && a < wallEnd ? 185 : 18); i++) {
      const x = a + 19 * random()
      const seat = x > wallStart + .17 && x < wallEnd - .17
      if (!seat && random() > (a > 65 && a < wallEnd ? .029 : .29)) continue
      const d = seat ? .518 + 1.49 * random() : .41 * random() ** 2
      const z = inlandZ(x) + d
      if (z > trailWest(x) || !planted(x, z, crossings)) continue
      const y = landY(x, z)
      const tone = random()
      const tint = new T.Color(tone < .31 ? 0xc29d76 : tone < .58 ? 0x76593d : 0xae895c)
        .multiplyScalar(.55 + random() * 1.18)
      const l = .018 + .051 * random()
      bed.push([matrix(x, y - .002, z, V(l, .006 + random() * .01, .014 + .51 * l)), tint])
    }
    addPatch(parent, material, clump, lawn)
    addPatch(parent, material, chip, bed)
  }
  return seconds => { time.value = seconds }
}
