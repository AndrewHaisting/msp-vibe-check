// One instanced draw per structure. Local Z follows the deck and X its width.
import * as T from 'three'
import { waveMap } from '../current.js'
import { toSun } from '../sky.js'
import { level } from './course.js'

const vertexShader = `
  attribute vec4 finish;
  #ifndef USE_INSTANCING
    attribute vec3 coating;
  #endif
  varying vec3 site,face,tint;
  varying vec4 paint;
  varying float depth;
  void main() {
    #ifdef USE_INSTANCING
      mat4 transform=modelMatrix*instanceMatrix;
      tint=instanceColor;
    #else
      mat4 transform=modelMatrix;
      tint=coating;
    #endif
    site=(transform*vec4(position,1.)).xyz;
    face=normalize(mat3(transform)*normal);
    paint=finish;
    vec4 eye=viewMatrix*vec4(site,1.);
    depth=-eye.z;
    gl_Position=projectionMatrix*eye;
  }`
const fragmentShader = `
  varying vec3 site,face,tint;
  varying vec4 paint;
  varying float depth;
  uniform sampler2D noiseMap;
  uniform vec3 sun;
  uniform float night;
  void main(){
    vec2 st=vec2(site.x*.72+site.z*.63,site.y);
    vec3 grain=texture2D(noiseMap,st/vec2(19.,34.)).rgb;
    float dust=texture2D(noiseMap,(st+site.zx*.37)/6.).a;
    float streak=texture2D(noiseMap,st/vec2(23.,460.)).b;
    float waterline=site.y-paint.w;
    float dry=smoothstep(.12,.95,waterline+grain.x*.4);
    float direct=max(0.,dot(face,sun));
    float sky=.66+.34*face.y;
    float light=paint.y;
    vec3 day=vec3(.31,.402,.53)*sky+vec3(1.97,1.43,.935)*direct;
    day+=vec3(.077,.069,.043)*(1.-abs(face.y));
    vec3 dusk=vec3(.034,.058,.122)*sky+vec3(.03,.041,.069)*direct;
    float patina=.65+grain.z*.28+dust*.26+streak*.16;
    vec3 color=tint*mix(day,dusk,night)*light*patina*mix(.35,1.,dry);
    vec3 accent=paint.x<0.?vec3(.022,.152,1.):vec3(1.);
    float grazing=paint.x<0.?mix(1.,.082,abs(face.y)):1.;
    color+=accent*tint*abs(paint.x)*night*grazing;
    if(paint.z>0.) {
      float course=fract((site.y+grain.r*.015)/paint.z);
      float edge=min(course,1.-course);
      float seam=fract((st.x+.73*floor(site.y/paint.z))/(2.35*paint.z));
      float gap=min(edge,min(seam,1.-seam)*2.35);
      color*=mix(1.,.55+.45*smoothstep(.005,.052,gap),1.-smoothstep(.02,.32,fwidth(site.y/paint.z)));
    }
    vec3 air=mix(vec3(.386,.44,.497),vec3(.053,.067,.13),night);
    float fog=depth*mix(.00096,.00119,night);
    gl_FragColor=vec4(mix(air,color,exp(-fog*fog)),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

const up = new T.Vector3(0, 1, 0),
  side = new T.Vector3(),
  axis = new T.Vector3(),
  rise = new T.Vector3()
const matrix = new T.Matrix4(),
  color = new T.Color()
export function workshop(scene) {
  const night = { value: 0 }
  const material = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { sun: { value: toSun }, noiseMap: { value: waveMap }, night },
  })
  const shadows = []
  function site(name, x, z, dx = 0, dz = 1) {
    const length = Math.hypot(dx, dz)
    dx /= length
    dz /= length
    const water = level(x, z)
    const matrices = [],
      colors = [],
      finishes = []
    function save(tint, light = 1, glow = 0, stone = 0) {
      matrices.push(...matrix.elements)
      color.set(tint)
      colors.push(color.r, color.g, color.b)
      finishes.push(glow, light, stone, water)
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
    // Sweep rectangular sections through a tapered or skewed span or pier.
    const verts = [],
      faces = [],
      coats = [],
      paint = []
    const normal = new T.Vector3(),
      d1 = new T.Vector3(),
      d2 = new T.Vector3()
    function loft(tint, sections, light = 1, glow = 0, stone = 0) {
      color.set(tint)
      function face(a, b, c, d, center, brightness) {
        normal.crossVectors(d1.subVectors(b, a), d2.subVectors(c, a)).normalize()
        const reverse = normal.dot(d1.subVectors(a, center)) < 0
        if (reverse) normal.negate()
        for (const v of reverse ? [a, c, b, a, d, c] : [a, b, c, a, c, d]) {
          verts.push(v.x, v.y, v.z)
          faces.push(normal.x, normal.y, normal.z)
          coats.push(color.r, color.g, color.b)
          paint.push(brightness, light, stone, water)
        }
      }
      const rows = sections.map((row) => row.map((v) => new T.Vector3(...v)))
      const center = new T.Vector3()
      for (let i = 1; i < rows.length; i++) {
        const a = rows[i - 1],
          b = rows[i]
        center.set(0, 0, 0)
        for (let j = 0; j < 4; j++) center.add(a[j]).add(b[j])
        center.multiplyScalar(0.125)
        const intensity = typeof glow === 'function' ? glow((i - 0.5) / (rows.length - 1)) : glow
        if (i === 1) face(...a, center, intensity)
        if (i === rows.length - 1) face(...b, center, intensity)
        for (let j = 0; j < 4; j++) {
          const k = (j + 1) % 4
          face(a[j], a[k], b[k], b[j], center, intensity)
        }
      }
    }
    function finish(clip) {
      const geo = new T.BoxGeometry()
      geo.setAttribute('finish', new T.InstancedBufferAttribute(new Float32Array(finishes), 4))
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
        : material
      const object = new T.InstancedMesh(geo, surface, colors.length / 3)
      object.instanceMatrix.array.set(matrices)
      object.instanceColor = new T.InstancedBufferAttribute(new Float32Array(colors), 3)
      object.name = name
      object.position.set(x, 0, z)
      object.rotation.y = Math.atan2(dx, dz)
      object.computeBoundingSphere()
      if (colors.length) scene.add(object)
      if (verts.length) {
        const geometry = new T.BufferGeometry()
        geometry.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
        geometry.setAttribute('normal', new T.Float32BufferAttribute(faces, 3))
        geometry.setAttribute('coating', new T.Float32BufferAttribute(coats, 3))
        geometry.setAttribute('finish', new T.Float32BufferAttribute(paint, 4))
        const body = new T.Mesh(geometry, material)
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
    return { box, beam, lamp, water, finish, shadow, loft }
  }
  return {
    site,
    shadows,
    animations: [],
    night,
    setNight: (n) => {
      night.value = Number(n)
    },
  }
}
