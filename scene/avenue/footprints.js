import * as T from 'three'
import { toSun } from '../sky.js'
import { roadway } from './road.js'

// Project the wheel contact, body shadow and light beams onto short
// strips of pavement. Moving the sun's 4096-wide shadow map with every
// wheel would also require resubmitting all the static trees and steel.
const vertexShader = `
  attribute vec4 shape;
  attribute vec4 patchUV;
  varying vec4 body, offset;
  void main(){
    body=shape;
    offset=patchUV;
    gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
  }`

const fragmentShader = `
  varying vec4 body, offset;
  uniform float night;
  float distanceToBox(vec2 p, vec2 size) {
    vec2 d=abs(p)-size;
    return max(d.x,d.y);
  }
  void main(){
    vec2 p=offset.xy;
    vec2 size=body.xy;
    float contact=1.-smoothstep(-.21,.29,distanceToBox(p,size));
    float shade=0.;
    if(night<.5) {
      // Overlap the shadow of the roof with a lower, longer silhouette.
      vec2 ray=offset.zw;
      float d=distanceToBox(p-ray*.32,size*.96);
      float along=clamp(dot(p,ray)/max(.01,dot(ray,ray)),.24,1.);
      vec2 roof=size*vec2(.91,mix(.59,.96,smoothstep(1.8,2.54,body.z)));
      d=min(d,distanceToBox(p-ray,roof));
      d=min(d,distanceToBox(p-along*ray,mix(size,roof,along)));
      shade=(1.-smoothstep(-.09,.115,d))*.7;
    }
    float alpha=1.-(1.-shade)*(1.-contact*.846);
    vec3 color=vec3(.008,.011,.017)*alpha;
    if(night>.5){
      float z=p.y-size.y;
      float lateral=abs(p.x)-size.x*.77;
      float spread=lateral/(.86+.14*max(z,0.));
      float beam=exp(-1.72*spread*spread-.033*max(0.,z-3.)*max(0.,z-3.));
      color+=vec3(.38,.414,.483)*beam*smoothstep(0.,2.8,z);
      float rear=p.y+size.y;
      float stop=exp(-2.05*lateral*lateral-.886*rear*rear);
      color+=vec3(.228,.007,.002)*stop*smoothstep(0.,.5,-rear);
    }
    gl_FragColor=vec4(color,alpha)*body.w;
  }`

const strips = 14
export function footprints(parent, count, night) {
  const g = new T.BufferGeometry()
  const at = new T.Vector3()
  const data = new T.InterleavedBuffer(new Float32Array(count * 2 * (strips+1) * 11), 11)
  data.setUsage(T.DynamicDrawUsage)
  g.setAttribute('position', new T.InterleavedBufferAttribute(data,3,0))
  g.setAttribute('shape', new T.InterleavedBufferAttribute(data,4,3))
  g.setAttribute('patchUV', new T.InterleavedBufferAttribute(data,4,7))
  const index = []
  for (let i = 0; i < count; i++) {
    const start = 2 * i * (strips+1)
    for (let j = 0; j < strips; j++) {
      const k = start + j * 2
      index.push(k,k+2,k+1,k+1,k+2,k+3)
    }
  }
  g.setIndex(index)
  const mat = new T.ShaderMaterial({
    uniforms: { night }, vertexShader, fragmentShader, depthWrite: false,
    transparent: true, premultipliedAlpha: true, polygonOffset: true,
    polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  })
  const mesh = new T.Mesh(g, mat)
  mesh.name = 'Traffic shadows and lights'
  mesh.layers.set(1)
  mesh.frustumCulled = false
  parent.add(mesh)
  const buf = data.array
  let used, size
  return {
    reset() { used = size = 0 },
    add(pos, dir, car, opacity) {
      const { width, length, height } = car.shape
      const a = width * .5, b = length * .5
      const vx = dir.x, vz = dir.z
      const rayX = -height * (toSun.x * vz - toSun.z * vx) / toSun.y
      const rayZ = -height * (toSun.x * vx + toSun.z * vz) / toSun.y
      const reach = night.value ? 15 : Math.max(1, rayZ + 1)
      const tail = night.value ? 3 : Math.max(1, 1 - rayZ)
      const across = a + (night.value ? 3.65 : Math.abs(rayX) + .59)
      for (let i = 0; i <= strips; i++) {
        const dy = (length + reach + tail) * i / strips - b - tail
        for (let step = -1; step <= 1; step += 2) {
          const dx = step * across
          const x = pos.x + dx * vz + dy * vx
          const z = pos.z - dx * vx + dy * vz
          roadway(car.side, z, at)
          buf[used++] = x
          buf[used++] = at.y + .029
          buf[used++] = z
          buf[used++] = a
          buf[used++] = b
          buf[used++] = height
          buf[used++] = opacity
          buf[used++] = dx
          buf[used++] = dy
          buf[used++] = rayX
          buf[used++] = rayZ
        }
      }
      size++
    },
    finish() {
      mesh.visible = size > 0
      if (size) {
        data.clearUpdateRanges()
        data.addUpdateRange(0, used)
        data.needsUpdate = true
        g.setDrawRange(0, 6 * strips * size)
      }
    }
  }
}
