import * as T from 'three'
import { batch, V, surface } from '../model.js'
import { toSun } from '../sky.js'
import { inlandZ, slopeAt, walkY } from './profile.js'
import { castings } from './castings.js'

function patina(map) {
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

// Four strips, about four millimetres per texel. Red holds the projected
// solar silhouette, green the contact stain, blue the thin incised trails.
function seatMap() {
  const el = document.createElement('canvas')
  el.width = 4096
  el.height = 640
  const c = el.getContext('2d')
  c.fillRect(0, 0, el.width, el.height)
  c.globalCompositeOperation = 'lighter'
  function plot(model, origin, orientation, scale, trail) {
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
      const tip = model.tip.clone()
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
    const geometry = model.shadow
    const { position } = geometry.attributes
    const vertices = new Float32Array(position.count * 2)
    const p = V()
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).multiply(scale).applyQuaternion(orientation).add(origin)
      p.addScaledVector(toSun, (walkY(p.x) + .474 - p.y) / toSun.y)
      vertices[2 * i] = p.x - x0
      vertices[2 * i + 1] = p.z - inlandZ(p.x)
    }
    // Union the front faces without seams between individual triangles.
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
  }
  const map = new T.CanvasTexture(el)
  map.flipY = false
  map.anisotropy = 4
  return { map, plot }
}

export function creatures(parent, lit, map) {
  const { turtle, frog, salamander, worm } = castings()
  const shade = seatMap()
  const bronze = lit(patina(map))
  const group = batch(parent)
  function seat(model, x, d, length, angle = 0, height = 1, trail = 0) {
    const origin = V(x, walkY(x) + .474, inlandZ(x) + d)
    const yaw = Math.PI - Math.atan(slopeAt(inlandZ, x)) + angle
    const tilt = Math.atan(slopeAt(walkY, x))
    const rotation = new T.Quaternion().setFromEuler(new T.Euler(0, yaw, tilt, 'ZYX'))
    const scale = V(length, height * length, length)
    group.place(model.geometry, bronze, origin, scale, rotation)
    shade.plot(model, origin, rotation, scale, trail)
  }
  // Spacing and size estimated from the photographs. Leave plenty
  // of empty wall between the groups, as in the view from Hennepin.
  const gaps = [91.85, 92.96, 93.99, 95.17, 96.17, 96.91, 97.97]
  gaps.forEach((x, i) => seat(frog, x, .232 + .021 * Math.sin(3.6 * i),
    .166 + .003 * i, Math.sin(i * 2.4) * .14))

  seat(turtle, 113.65, .252, .411, .061)
  seat(worm, 113.323, .268, .059)
  seat(turtle, 115.61, .323, .141, -.13, 1, -.057)
  seat(turtle, 116.4, .124, .155, .073, 1, .057)
  seat(turtle, 117.88, .337, .149, -.08, 1, -.023)
  seat(salamander, 129.5, .27, .232, .2, 1, .064)
  seat(frog, 147.85, .193, .128, -2.93, .61)
  seat(frog, 148.18, .38, .126, -1.65, .61)
  seat(frog, 148.52, .136, .133, .39, .61)
  group.finish(() => false)
  return shade.map
}
