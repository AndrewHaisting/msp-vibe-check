import { masonry, vertexShader, fragmentShader } from '../library/masonry.js'
import { silhouette, stations } from './silhouette.js'
import * as T from 'three'
import { FloatRows } from '../records.js'
import { level } from './course.js'

const up = new T.Vector3(0, 1, 0),
  side = new T.Vector3(),
  axis = new T.Vector3(),
  rise = new T.Vector3()
const matrix = new T.Matrix4(),
  color = new T.Color()
export function workshop(scene) {
  const night = { value: 0 }
  const { shade, material, riveted } = masonry(scene, night)
  scene.userData.sections = { section: material, profile: material, riveted }
  const shadows = []
  function site(name, x, z, dx = 0, dz = 1) {
    const length = Math.hypot(dx, dz)
    dx /= length
    dz /= length
    const water = level(x, z)
    const matrices = new FloatRows(16),
      colors = new FloatRows(3),
      finishes = new FloatRows(4)
    let hasPlates = false
    function save(tint, light = 1, glow = 0, stone = 0) {
      const a = matrices.next(), b = colors.next(), c = finishes.next()
      matrix.toArray(matrices.block, a)
      color.set(tint).toArray(colors.block, b)
      if (stone < 0) hasPlates = true
      finishes.block[c] = glow
      finishes.block[c + 1] = light
      finishes.block[c + 2] = stone
      finishes.block[c + 3] = water
    }
    function box(tint, u, y, t, w, h, d, light, glow, stone) {
      matrix.makeScale(w, h, d).setPosition(u, y, t)
      save(tint, light, glow, stone)
    }
    function beam(tint, a, b, w, h = w, light, glow, stone) {
      axis.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
      const len = axis.length()
      if (len < 0.0001) return
      axis.multiplyScalar(1 / len)
      if (Math.abs(axis.y) > 0.99999) side.set(1, 0, 0)
      else side.crossVectors(up, axis).normalize()
      rise.crossVectors(axis, side).normalize()
      matrix.makeBasis(side.multiplyScalar(w), rise.multiplyScalar(h), axis.multiplyScalar(len + 0.004))
      matrix.setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
      save(tint, light, glow, stone)
    }
    function lamp(u, y, t, tint = 0xffbd70, size = 0.38, gain = 9) {
      box(tint, u, y, t, size, size * 0.68, size, 0.76, gain)
    }
    const verts = new FloatRows(13, 4096)
    const winding = [], runs = []
    const normal = new T.Vector3(),
      d1 = new T.Vector3(),
      d2 = new T.Vector3(),
      center = new T.Vector3()
    let a = Array.from({ length: 4 }, () => new T.Vector3())
    let b = a.map(() => new T.Vector3())
    function vertex(v, glow, light, stone, n = normal) {
      const i = verts.next()
      const block = verts.block
      v.toArray(block, i)
      n.toArray(block, i + 3)
      color.toArray(block, i + 6)
      block[i + 9] = glow
      block[i + 10] = light
      block[i + 11] = stone
      block[i + 12] = water
    }
    function panel(tint, corners, light = 1, glow = 0, stone = 0, normals) {
      color.set(tint)
      const [p, q, r] = a
      for (let i = 0; i < 4; i++) a[i].fromArray(corners[i] ?? corners[2])
      if (!normals) normal.crossVectors(d1.subVectors(q, p), d2.subVectors(r, p)).normalize()
      winding.push(false)
      for (let i = 0; i < 4; i++) vertex(a[i], glow, light, stone, normals?.[i])
    }
    function loft(tint, sections, light = 1, glow = 0, stone = 0) {
      if (sections.length < 2) return
      if (sections.length >= 5 && typeof glow !== 'function') {
        const stops = stations(sections)
        if (stops.length < sections.length) runs.push({ first: winding.length, stops })
      }
      color.set(tint)
      function face(a, b, c, d, brightness, far = brightness) {
        normal.crossVectors(d1.subVectors(b, a), d2.subVectors(c, a)).normalize()
        const reverse = normal.dot(d1.subVectors(a, center)) < 0
        if (reverse) normal.negate()
        winding.push(reverse)
        vertex(a, brightness, light, stone)
        vertex(b, brightness, light, stone)
        vertex(c, far, light, stone)
        vertex(d, far, light, stone)
      }
      for (let j = 0; j < 4; j++) a[j].fromArray(sections[0][j])
      const last = sections.length - 1
      for (let i = 1; i <= last; i++) {
        center.set(0, 0, 0)
        for (let j = 0; j < 4; j++) {
          b[j].fromArray(sections[i][j])
          center.add(a[j]).add(b[j])
        }
        center.multiplyScalar(0.125)
        const intensity = typeof glow === 'function' ? glow((i - 1) / last) : glow
        const next = typeof glow === 'function' ? glow(i / last) : glow
        if (i === 1) face(...a, intensity)
        if (i === last) face(...b, next)
        for (let j = 0; j < 4; j++) {
          const k = (j + 1) % 4
          face(a[j], a[k], b[k], b[j], intensity, next)
        }
        const previous = a
        a = b
        b = previous
      }
    }
    function finish(clip, castsSun = true) {
      const geo = new T.BoxGeometry()
      geo.setAttribute('finish', new T.InstancedBufferAttribute(finishes.pack(), 4))
      const surface = clip
        ? new T.ShaderMaterial({
            uniforms: material.uniforms,
            vertexShader,
            fragmentShader: fragmentShader.replace(
              'void main(){',
              `void main(){
          float t=dot(site.xz-vec2(${x.toFixed(4)},${z.toFixed(4)}),vec2(${dx},${dz}));
          if(t<${clip[0].toFixed(4)}||t>${clip[1].toFixed(4)})discard;
        `,
            ),
          })
        : hasPlates
          ? riveted
          : material
      const object = new T.InstancedMesh(geo, surface, colors.count)
      matrices.pack(object.instanceMatrix.array)
      object.instanceColor = new T.InstancedBufferAttribute(colors.pack(), 3)
      object.userData.sunCaster = castsSun && !clip
      object.userData.workshop = true
      object.name = name
      object.position.set(x, 0, z)
      object.rotation.y = Math.atan2(dx, dz)
      object.computeBoundingSphere()
      if (colors.count) scene.add(object)
      if (verts.count) {
        const geometry = new T.BufferGeometry()
        const buffer = new T.InterleavedBuffer(verts.pack(), verts.width)
        geometry.setAttribute('position', new T.InterleavedBufferAttribute(buffer, 3, 0))
        geometry.setAttribute('normal', new T.InterleavedBufferAttribute(buffer, 3, 3))
        const panel = new Uint8Array(2 * verts.count)
        for (let j = 0; j < panel.length; j += 8) panel.set([0, 0, 1, 0, 1, 1, 0, 1], j)
        geometry.setAttribute('panelAt', new T.BufferAttribute(panel, 2))
        geometry.setAttribute('coating', new T.InterleavedBufferAttribute(buffer, 3, 6))
        geometry.setAttribute('finish', new T.InterleavedBufferAttribute(buffer, 4, 9))
        const Index = verts.count > 65535 ? Uint32Array : Uint16Array
        const indices = new Index(winding.length * 6)
        for (let i = 0; i < winding.length; i++) {
          const k = i * 4, j = i * 6, reverse = winding[i]
          indices[j] = indices[j + 3] = k
          indices[j + 1] = k + (reverse ? 2 : 1)
          indices[j + 2] = k + (reverse ? 1 : 2)
          indices[j + 4] = k + (reverse ? 3 : 2)
          indices[j + 5] = k + (reverse ? 2 : 3)
        }
        geometry.setIndex(new T.BufferAttribute(indices, 1))
        silhouette(geometry, runs)
        const body = new T.Mesh(geometry, material)
        body.userData.sunCaster = castsSun
        body.userData.workshop = true
        body.name = name + ' · profiles'
        body.position.copy(object.position)
        body.rotation.copy(object.rotation)
        scene.add(body)
      }
      return object
    }
    function shadow(width, height) {
      shadows.push({ x, z, dx, dz, width, height })
    }
    return { box, beam, lamp, water, finish, shadow, loft, panel }
  }
  return {
    site,
    shadows,
    shade,
    animations: [],
    night,
    setNight: (n) => {
      night.value = Number(n)
    },
  }
}
