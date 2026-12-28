import * as T from 'three'
import { surface } from '../model.js'
import { toSun } from '../environment/sky.js'
import { inlandZ, walkY } from '../geography/parkway.js'

export function patina(map) {
  const bronze = surface(0xffffff, { metalness: .42, roughness: .37, vertexColors: true })
  bronze.onBeforeCompile = shader => {
    shader.uniforms.oxide = { value: map }
    shader.fragmentShader = 'uniform sampler2D oxide;\n' + shader.fragmentShader
      .replace('#include <color_fragment>', `
        #include <color_fragment>
        vec3 here=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
        vec3 weight=abs((vec4(vNormal,0.)*viewMatrix).xyz);
        weight*=weight;
        weight/=max(.001,dot(weight,vec3(1.)));
        vec2 flecks=texture2D(oxide,here.zy*5.7).gb*weight.x
          +texture2D(oxide,here.xz*6.9).gb*weight.y
          +texture2D(oxide,here.xy*5.2).gb*weight.z;
        float spot=flecks.y, pits=flecks.x;
        float rust=texture2D(oxide,here.xz*1.96+here.y).g;
        float shine=smoothstep(.79,1.61,diffuseColor.r/max(.01,diffuseColor.g));
        float relief=clamp(1.15+.67*(rust-.27)+1.21*(pits-.29)+1.38*(spot-.145),.48,1.52);
        diffuseColor.rgb*=relief*mix(vec3(.83,.75,.72),vec3(.93,1.15,1.03),spot);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.081,.05,.027),
          .42*(1.-smoothstep(.118,.26,pits+.29*spot)));
      `).replace('#include <roughnessmap_fragment>', `
        float roughnessFactor=.39-.125*shine+.167*spot;
      `).replace('#include <normal_fragment_maps>', `
        #include <normal_fragment_maps>
        vec2 ridge=vec2(dFdx(relief),dFdy(relief));
        normal=normalize(normal+.18*vec3(ridge,0.)*(1.-.75*shine));
      `).replace('#include <emissivemap_fragment>', `
        #include <emissivemap_fragment>
        vec3 ray=reflect(-normalize(vViewPosition),normal);
        float skyward=(vec4(ray,0.)*viewMatrix).y;
        float strip=exp(-7.*abs(skyward-.18))+.39*smoothstep(.12,.68,skyward);
        vec3 sky=mix(vec3(.051,.074,.103),vec3(.005,.009,.017),afterDark);
        totalEmissiveRadiance+=sky*strip*(.23+rust+.46*shine)*relief;
      `)
  }
  return bronze
}

export function seatMap() {
  const el = document.createElement('canvas')
  el.width = 4096
  el.height = 640
  const c = el.getContext('2d')
  function reset() {
    c.resetTransform()
    c.globalCompositeOperation = 'source-over'
    c.fillStyle = '#000'
    c.fillRect(0, 0, el.width, el.height)
    c.globalCompositeOperation = 'lighter'
    map.needsUpdate = true
  }
  function plot(at, geometry, data) {
    const { trail } = data
    const origin = new T.Vector3(...at)
    const orientation = new T.Quaternion(...data.rotation)
    const scale = new T.Vector3(...data.scale)
    const start = 89, slice = 16.5
    const row = Math.floor((origin.x - start) / slice)
    const x0 = start + slice * row
    c.setTransform(el.width / slice, 0, 0, 250, 0, row * 160 + 16)
    c.save()
    c.beginPath()
    c.rect(0, 0, slice, .52)
    c.clip()
    const x = origin.x - x0, z = origin.z - inlandZ(origin.x)
    const radius = scale.x * .645
    const g = c.createRadialGradient(x, z, 0, x, z, radius)
    g.addColorStop(0, '#00ff00')
    g.addColorStop(.53, '#00e000')
    g.addColorStop(.79, '#005200')
    g.addColorStop(1, '#000000')
    c.fillStyle = g
    c.fillRect(x - radius, z - radius, 2 * radius, 2 * radius)
    if (trail) {
      const tip = new T.Vector3(...data.tip)
        .multiply(scale).applyQuaternion(orientation).add(origin)
      c.beginPath()
      for (let i = 0; i <= 40; i++) {
        const t = i / 40
        const drift = Math.sin(t * 8.97) * .035 + t * trail
        c.lineTo(tip.x - x0 + 2.51 * t * scale.x, tip.z - inlandZ(tip.x) + drift)
      }
      c.strokeStyle = '#0000e7'
      c.lineWidth = .005
      c.stroke()
    }
    const { position } = geometry.attributes
    const vertices = new Float32Array(position.count * 2)
    const p = new T.Vector3()
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).multiply(scale).applyQuaternion(orientation).add(origin)
      p.addScaledVector(toSun, (walkY(p.x) + .474 - p.y) / toSun.y)
      vertices[2 * i] = p.x - x0
      vertices[2 * i + 1] = p.z - inlandZ(p.x)
    }
    const index = geometry.index.array
    c.beginPath()
    for (let i = 0; i < index.length; i += 3) {
      const a = index[i] * 2, b = index[i + 1] * 2, d = index[i + 2] * 2
      const u = vertices[a], v = vertices[a + 1]
      if ((vertices[b] - u) * (vertices[d + 1] - v) >=
        (vertices[d] - u) * (vertices[b + 1] - v)) continue
      c.moveTo(u, v)
      c.lineTo(vertices[b], vertices[b + 1])
      c.lineTo(vertices[d], vertices[d + 1])
      c.closePath()
    }
    c.fillStyle = '#ff0000'
    c.fill()
    c.restore()
    map.needsUpdate = true
  }
  const map = new T.CanvasTexture(el)
  map.flipY = false
  map.anisotropy = 4
  reset()
  return { map, plot, reset }
}
