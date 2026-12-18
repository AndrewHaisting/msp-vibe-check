import * as T from 'three'
import { batch, mesh, V, surface, canvasMap, rand } from './model.js'
import plan from './plan.json'

function buildings(scene, m) {
  const { box, finish } = batch(scene)
  const lit = surface(0x414347)
  const colors = [0xd9c5ae, 0xa5a59b, 0x968578, 0xa99c86]
  for (const { id, levels, outline } of plan.buildings) {
    if (outline.length < 3) continue
    const floors = Number(levels) || 2
    const school = id === 65863411
    const base = 2.85,
      h = floors * (school ? 4.4 : 3.35) + 1
    const wall = school ? m.brick : m.stone
    const tint = school ? 0xffffff : colors[Math.floor(rand() * colors.length)]
    for (let i = 0; i < outline.length; i++) {
      const [x, z] = outline[i],
        [u, v] = outline[(i + 1) % outline.length]
      const w = Math.hypot(u - x, v - z)
      if (w < 0.25) continue
      const a = Math.atan2(z - v, u - x)
      box(wall, (x + u) / 2, base + h / 2, (z + v) / 2, w + 0.2, h, 0.43, tint, a)
      box(m.mortar, (x + u) / 2, base + h, (z + v) / 2, w + 0.35, 0.44, 0.75, 0xf6ebd8, a)
      if (w < 3 || (!levels && !school)) continue
      const count = Math.max(1, Math.floor(w / 3.3))
      for (let j = 0; j < count; j++) {
        const t = (j + 0.5) / count,
          px = x + (u - x) * t,
          pz = z + (v - z) * t
        for (let f = 0; f < floors; f++) {
          box(
            rand() < 0.25 ? lit : m.glass,
            px,
            base + ((f + 0.56) * (h - 1)) / floors,
            pz,
            school ? 1.66 : 2,
            school ? 2.5 : 1.8,
            0.48,
            0xffffff,
            a,
          )
        }
        if (school)
          box(
            m.stone,
            x + ((u - x) * j) / count,
            base + h / 2,
            z + ((v - z) * j) / count,
            0.58,
            h + 0.6,
            1,
            0xddc49f,
            a,
          )
      }
    }
  }
  finish()
  return (n) => lit.emissive.set(n ? 0xc78043 : 0)
}

function leafTexture() {
  // One cutout bough. Sub-branches and gaps survive into lower mip levels.
  return canvasMap(512, 512, (c) => {
    function twig(x, y, angle, len, depth) {
      const x2 = x + Math.sin(angle) * len,
        y2 = y - Math.cos(angle) * len
      c.lineWidth = depth * 0.75 + 0.5
      c.strokeStyle = '#706251'
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x2, y2)
      c.stroke()
      if (depth > 0) {
        for (let i = -1; i <= 1; i++)
          twig(x2, y2, angle + 0.66 * i + rand() * 0.52 - 0.26, len * (0.58 + rand() * 0.32), depth - 1)
      } else {
        for (let i = 0; i < 19; i++) {
          const t = rand(),
            a = rand() * 6.283,
            r = rand() * 47
          const k = 75 + Math.floor(rand() * 157)
          c.fillStyle = 'rgb(' + k + ',' + k + ',' + k + ')'
          c.beginPath()
          c.ellipse(
            x + (x2 - x) * t + Math.cos(a) * r,
            y + (y2 - y) * t + Math.sin(a) * r,
            3.6 + rand() * 4,
            2.6 + rand() * 2,
            a,
            0,
            6.283,
          )
          c.fill()
        }
      }
    }
    for (let i = -1; i <= 1; i++) twig(256, 434, i * 0.67, 84, 4)
  })
}

function grove(scene, shore, far) {
  const { beam, finish } = batch(scene),
    bark = surface(0x40352c)
  const clusters = []
  const palette = [0x628037, 0x3e5b31, 0x67823f, 0x929237, 0x4f722d, 0x45623a]
  function tree(x, z, y, r) {
    const tint = new T.Color(palette[Math.floor(rand() * palette.length)])
    const boughs = far ? 4 : 10
    beam(bark, [x, 0.65, z], [x, y, z], r * 0.11, true)
    for (let j = 0; j < boughs; j++) {
      const phi = j * 2.4
      const dx = Math.cos(phi) * r * 0.61,
        dz = Math.sin(phi) * r * 0.61
      const dy = r * (rand() * 0.95 - 0.3)
      if (!far) beam(bark, [x, y * 0.54, z], [x + dx, y + dy, z + dz], r * 0.046, true)
      const n = far ? 5 : 16
      for (let i = 0; i < n; i++) {
        const a = rand() * Math.PI * 2,
          b = rand() * 2 - 1,
          radial = Math.sqrt(1 - b * b)
        const nx = radial * Math.cos(a),
          nz = radial * Math.sin(a)
        const px = x + dx + nx * r * 0.44,
          py = y + dy + b * r * 0.53,
          pz = z + dz + nz * r * 0.44
        // Soft ambient occlusion at the heart of the crown and under the bridge.
        const shade = (0.62 + 0.29 * b + (0.38 * dy) / r) * (0.82 + rand() * 0.45)
        const occlusion = px > 36 && px < 83 && py < 12 ? 0.38 : 1
        const exposure = Math.max(0.14, shade) * occlusion
        const sunlight = Math.max(0, -0.46 * nx + 0.58 * b + 0.66 * nz)
        const col = tint.clone().multiplyScalar(exposure * (0.48 + 2.75 * sunlight))
        clusters.push([px, py, pz, r * (far ? 1.78 : 0.91) * (0.82 + rand() * 0.45), col, rand() * 6.28])
      }
    }
  }
  for (let j = 1; j < shore.length; j++) {
    const [x, z] = shore[j - 1],
      [u, v] = shore[j],
      length = Math.hypot(x - u, z - v)
    for (let d = 0; d < length; d += far ? 7 : 3 + rand() * 2) {
      const px = x + ((u - x) * d) / length,
        pz = z + ((v - z) * d) / length
      if (px > 32 && px < 87) continue
      const s = far ? -1 : 1
      tree(px, pz - s * (2 + rand() * 3), 2.5 + rand() * 1.65, 1.9 + rand() * 1.51)
      const h = (Math.abs(px) < 19 ? 5 : 7.4 + 1.25 * Math.sin(px * 0.14)) + rand() * 1.85
      tree(px, pz - s * (9 + rand() * 7), h, 3.4 + rand() * 1.96)
    }
  }
  finish()
  const leaf = leafTexture()
  leaf.anisotropy = 1
  const mat = new T.MeshBasicMaterial({
    map: leaf,
    alphaTest: 0.24,
    alphaToCoverage: true,
    side: T.DoubleSide,
  })
  const time = { value: 0 },
    night = { value: 0 }
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { windTime: time, night })
    s.vertexShader =
      'uniform float windTime; uniform float night;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec3 p=instanceMatrix[3].xyz;
      transformed.x+=.014*uv.y*sin(windTime*1.75+p.x*.8+p.z*.7+p.y*.68);
      float spill=exp(-length(p-vec3(0.,14.,5.))*.162);
      vColor.rgb*=mix(vec3(1.),vec3(.029,.049,.11)+vec3(1.72,.45,.06)*spill,night);
    `,
      )
  }
  const leaves = new T.InstancedMesh(new T.PlaneGeometry(), mat, clusters.length)
  clusters.forEach(([x, y, z, size, c, angle], i) => {
    const q = new T.Quaternion().setFromEuler(
      new T.Euler(rand() * 1.6 - 0.8, rand() * Math.PI, angle, 'YXZ'),
    )
    leaves.setMatrixAt(i, new T.Matrix4().compose(V(x, y, z), q, V(size, size, 1)))
    leaves.setColorAt(i, c)
  })
  scene.add(leaves)
  return (elapsed, n) => {
    time.value = elapsed
    night.value = Number(n)
  }
}

export function landscape(scene, m) {
  const stone = surface(0x817466),
    earth = surface(0x493f2f)
  const { box, place, finish } = batch(scene)
  const rock = new T.DodecahedronGeometry(1)
  const island = new T.Shape(plan.island.map(([x, z]) => new T.Vector2(x, -z)))
  const ground = mesh(
    scene,
    new T.ExtrudeGeometry(island, { depth: 1.7, bevelEnabled: false }),
    earth,
    0,
    -1,
    0,
  )
  ground.rotation.x = -Math.PI / 2
  const shore = plan.island
    .filter(([x, z]) => x > -335 && x < 260 && z > -75)
    .sort((a, b) => a[0] - b[0])
  const west = plan.west
  const bank = new T.Shape([...west, [300, 550], [-420, 550]].map(([x, z]) => new T.Vector2(x, -z)))
  mesh(
    scene,
    new T.ExtrudeGeometry(bank, { depth: 4, bevelEnabled: false }),
    earth,
    0,
    -1,
    0,
  ).rotation.x = -Math.PI / 2
  for (let i = 1; i < shore.length; i++) {
    const [x, z] = shore[i - 1],
      [u, v] = shore[i]
    box(
      earth,
      (x + u) / 2,
      1.05,
      (z + v) / 2 - 6,
      Math.hypot(u - x, v - z) + 1,
      2.3,
      7,
      0x807761,
      Math.atan2(z - v, u - x),
    )
    for (let d = x; d < u; d += 0.41) {
      const t = (d - x) / (u - x)
      const r = 0.14 + rand() * 0.43
      const q = new T.Quaternion().setFromEuler(new T.Euler(rand(), rand(), rand()))
      place(
        rock,
        stone,
        V(d, 0.28 + rand() * 0.46, z * (1 - t) + v * t + rand()),
        V(r * 1.58, r * 1.1, r),
        q,
        new T.Color().setScalar(0.27 + 0.58 * rand()),
      )
    }
  }
  finish()
  const a = grove(scene, shore, false),
    b = grove(scene, west, true),
    lights = buildings(scene, m)
  return (t, n) => {
    a(t, n)
    b(t, n)
    lights(n)
  }
}
