import { hazeGLSL } from '../haze.js'
// One instanced draw per structure. Local Z follows the deck and X its width.
import * as T from 'three'
import { waveMap } from '../current.js'
import { FloatRows } from '../records.js'
import { toSun } from '../sky.js'
import { level } from './course.js'

const vertexShader = `
  attribute vec4 finish;
  #ifndef USE_INSTANCING
    attribute vec3 coating;
  #endif
  varying vec3 site,face,tint;
  varying vec4 paint;
  #ifdef RIVETED
    varying vec4 plate;
  #endif
  varying float depth;
  void main() {
    #ifdef USE_INSTANCING
      mat4 transform=modelMatrix*instanceMatrix;
      tint=instanceColor;
      #ifdef RIVETED
        // Distances along and across this particular plate in metres.
        vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        vec3 uvw=(position+.5)*size;
        plate=abs(normal.x)>.5?vec4(uvw.zy,size.zy):abs(normal.y)>.5?vec4(uvw.zx,size.zx):vec4(uvw.xy,size.xy);
      #endif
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
  #ifdef RIVETED
    varying vec4 plate;
  #endif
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
    #ifdef RIVETED
      if(paint.z<0.){
        vec2 edge=min(plate.xy, plate.zw-plate.xy);
        vec2 spacing=fract((plate.xy+.057)/.127)-.5;
        vec2 bolt=edge.x<edge.y?vec2(edge.x-.058,spacing.y*.127):vec2(edge.y-.058,spacing.x*.127);
        float dist=length(bolt);
        float aa=max(.001,.4*length(fwidth(plate.xy)));
        float close=1.-smoothstep(.011,.05,aa);
        float rim=smoothstep(.021-aa,.031+aa,dist);
        float stud=1.-smoothstep(.014-aa,.019+aa,dist);
        float shade=dot(bolt,vec2(-32.,18.))+.64;
        color*=mix(1.,.58+.42*rim+shade*stud,close);
        float seam=min(edge.x,edge.y);
        vec3 oxide=texture2D(noiseMap,st/vec2(1.1,3.6)).gba;
        float wear=oxide.r*.52+oxide.g*.27+oxide.b*.21+grain.x*.31+streak*.26;
        float stain=smoothstep(.884,1.035,wear+.182*(1.-smoothstep(.003,.106,seam)));
        color*=mix(vec3(.97,.992,1.),vec3(.64,.273,.136),stain);
        color*=.68+.47*smoothstep(.0,.14,seam)+.29*(dust-.51);
      }
    #endif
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
    float fog=depth*${hazeGLSL};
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
  const riveted = new T.ShaderMaterial({
    defines: { RIVETED: 1 },
    uniforms: material.uniforms,
    vertexShader,
    fragmentShader,
  })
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
    // Sweep rectangular sections through a tapered or skewed span or pier.
    const verts = new FloatRows(13, 4096)
    const winding = []
    const normal = new T.Vector3(),
      d1 = new T.Vector3(),
      d2 = new T.Vector3(),
      center = new T.Vector3()
    let a = Array.from({ length: 4 }, () => new T.Vector3())
    let b = a.map(() => new T.Vector3())
    function loft(tint, sections, light = 1, glow = 0, stone = 0) {
      if (sections.length < 2) return
      color.set(tint)
      function vertex(v, glow) {
        const i = verts.next()
        const block = verts.block
        v.toArray(block, i)
        normal.toArray(block, i + 3)
        color.toArray(block, i + 6)
        block[i + 9] = glow
        block[i + 10] = light
        block[i + 11] = stone
        block[i + 12] = water
      }
      function face(a, b, c, d, brightness, far = brightness) {
        normal.crossVectors(d1.subVectors(b, a), d2.subVectors(c, a)).normalize()
        const reverse = normal.dot(d1.subVectors(a, center)) < 0
        if (reverse) normal.negate()
        winding.push(reverse)
        vertex(a, brightness)
        vertex(b, brightness)
        vertex(c, far)
        vertex(d, far)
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
        // Interpolate downlight pools along each face, including the last seam.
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
    function finish(clip) {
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
        geometry.setAttribute('coating', new T.InterleavedBufferAttribute(buffer, 3, 6))
        geometry.setAttribute('finish', new T.InterleavedBufferAttribute(buffer, 4, 9))
        // Corners coincide across faces but only the two triangles of
        // a single face share both their normal and downlight values.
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
