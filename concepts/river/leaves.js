import * as T from 'three'
import { sprig } from './sprig.js'
import { gust } from './wind.js'
import { V } from './model.js'
import { toSun } from './sky.js'
import { signCenter } from './sign.js'

// These two transmission fields let a low sun light one side of a whole
// stand, even where the shadow map cannot resolve an individual leaf. The
// grid only covers the island reach. Distant trees use their crown height.
function transmittance(stands) {
  const width = 384,
    height = 40,
    depth = 152,
    step = 0.75
  const size = V(width, height, depth)
  const origin = V(width / 2, 0, depth / 2)
  const slice = width * height
  const density = new Float32Array(slice * depth)
  const candidates = []
  const point = V(0, 0, 0)
  for (const cells of stands.values())
    for (const item of cells) {
      const { matrix } = item
      point.set(0.0, 0.56, 0).applyMatrix4(matrix)
      // Only trees beside the island end of the walk come this close.
      const near = point.x > 21 && point.x < 41.25 && point.z > -13.5 && point.z < 18
      point.divideScalar(step).add(origin)
      const { x, y, z } = point
      if (x < 1 || x >= width - 2 || y < 0 || y >= height - 2 || z < 1 || z >= depth - 2) continue
      if (near) candidates.push([item, point.clone()])
      const i = x | 0,
        j = y | 0,
        k = z | 0
      const e = matrix.elements
      const area = Math.hypot(e[0], e[1], e[2]) * Math.hypot(e[4], e[5], e[6])
      const opacity = (area * 0.135) / (step * step)
      for (let a = 0; a <= 1; a++)
        for (let b = 0; b <= 1; b++)
          for (let c = 0; c <= 1; c++) {
            const f = (a ? x - i : 1 - x + i) * (b ? y - j : 1 - y + j) * (c ? z - k : 1 - z + k)
            density[i + a + (j + b) * width + (k + c) * slice] += f * opacity
          }
    }

  // Trace through the same density grid towards three points on the
  // bridge walk. Keep this choice fixed under camera motion and reflection.
  const eyes = [6, 15, 26].map((z) => V(41, 14, z).divideScalar(step).add(origin))
  const delta = V(0, 0, 0)
  function visible(tip, eye) {
    delta.subVectors(eye, tip)
    const cells = delta.length()
    // Equivalent range in open air. A layer of foliage shortens it.
    let reach = 16.65 - cells * step
    if (reach <= 0) return false
    if (cells < 1.5) return true
    delta.divideScalar(cells)
    for (let i = 1.5; i < cells; i++) {
      const ix = Math.round(tip.x + i * delta.x)
      const iy = Math.round(tip.y + i * delta.y)
      const iz = Math.round(tip.z + i * delta.z)
      reach -= 2.8 * density[ix + iy * width + iz * slice]
      if (reach <= 0) return false
    }
    return true
  }
  for (const [item, tip] of candidates) item.individual = eyes.some((eye) => visible(tip, eye))

  const data = new Uint8Array(density.length * 2).fill(255)
  // Advance along the dominant horizontal axis so the previous slice is
  // at most one voxel away in both other axes. Skylight travels down Y.
  const across = -toSun.x >= toSun.z
  const major = across ? -toSun.x : toSun.z
  const next = 2 * (across ? -1 : slice)
  const side = 2 * (across ? slice : -1)
  const f = (across ? toSun.z : -toSun.x) / major
  const rise = toSun.y / major
  for (let z = depth - 2; z >= 0; z--)
    for (let y = height - 2; y >= 0; y--) {
      for (let x = 1; x < width; x++) {
        const i = x + y * width + z * slice
        const at = i * 2
        const a = at + 1 + next
        const b = a + 2 * width
        const sun =
          (data[a] * (1 - f) + data[a + side] * f) * (1 - rise) +
          (data[b] * (1 - f) + data[b + side] * f) * rise
        const d = density[i]
        data[at] = Math.round(data[at + 2 * width] * Math.exp(-d * 0.77))
        data[at + 1] = Math.round(sun * Math.exp(-d / major))
      }
    }
  const tex = new T.Data3DTexture(data, width, height, depth)
  tex.format = T.RGFormat
  tex.minFilter = tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return {
    shade: { value: tex },
    origin: { value: origin.addScalar(0.5).divide(size) },
    voxel: { value: V(1, 1, 1).divide(size).divideScalar(step) },
  }
}

// A gust has a moving front, a lull, and a quicker tremor out at the tips.
// Phase is evaluated in world space, also for the mirror camera and bark.
const wind =
  gust +
  /* glsl */ `
  uniform float time;
  vec3 bend(vec3 p, float tip){
    float along=dot(p.xz,vec2(.94,-.35));
    float gust=windAt(p.xz,time);
    float sway=sin(time*1.69-along*.38+p.y*.15);
    float flutter=sin(time*5.1+p.x*2.4+p.z*.9);
    float reach=clamp((p.y-2.)*.063,0.,1.25);
    float motion=gust*((.155+.133*sway)*reach*reach+tip*(.072+.059*flutter));
    return vec3(.97,-.32-.20*flutter,-.35)*motion;
  }
`

export function barkMaterial(map, time, night) {
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  const bark = new T.MeshStandardMaterial({ map, roughness: 0.96, color: 0x797369 })
  bark.onBeforeCompile = (s) => {
    s.uniforms.night = night
    s.fragmentShader =
      'uniform float night;\nvarying float openBark;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      // Indirect daylight within the crown
      outgoingLight+=diffuseColor.rgb*vec3(.295,.32,.195)*openBark*(1.-night);
      #include <opaque_fragment>
    `,
      )
    s.uniforms.time = time
    s.vertexShader =
      wind +
      'varying float openBark;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
      vMapUv=uv*vec2(1.,length(instanceMatrix[1].xyz)*.72)+instanceMatrix[3].xy;
      openBark=smoothstep(2.,12.,p.y);
      transformed+=inverse(mat3(instanceMatrix))*bend(p,0.);
    `,
      )
  }
  return bark
}

const leafVertex = /* glsl */ `
  uniform highp sampler3D shade;
  uniform vec3 voxel,origin,signCenter,toSun;
  uniform float night;
  #ifdef INDIVIDUAL
    attribute float tone;
    attribute vec3 bud;
  #else
    attribute vec2 cell;
  #endif
  varying vec2 leafUv;
  varying vec3 irradiance;
  varying float distanceZ;
  varying vec3 ray;

  void main(){
    vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
    vec3 at=p*voxel+origin;
    vec2 transmission=texture(shade,at).rg;
    float border=max(abs(at.x-.5),abs(at.z-.5));
    vec2 distant=vec2(.22,.1)+vec2(.64,.58)*smoothstep(3.,17.,p.y);
    transmission=mix(transmission,distant,smoothstep(.43,.50,border));
    float openSky=transmission.x;
    float beam=transmission.y;
    vec3 branch=normalize(instanceMatrix[1].xyz);
    float facing=dot(branch,toSun);
    #ifdef INDIVIDUAL
      float growth=clamp(bud.y,0.,1.);
    #else
      float growth=uv.y;
    #endif
    float direct=clamp(.77+.24*facing+.19*(growth-.5),.23,1.4);
    float diffuse=clamp(.81+.23*branch.y+.22*(growth-.5),.4,1.4);
    float shadeDeck=1.-smoothstep(-2.,1.,max(abs(p.x-60.)-21.,p.y-10.));
    float forward=pow(max(0.,dot(normalize(p-cameraPosition),toSun)),5.);
    vec3 ambient=vec3(.286,.418,.54)*(.15+.85*openSky)*diffuse;
    vec3 key=vec3(2.16,1.86,1.15)*(1.+forward*1.4)*direct*beam;
    vec3 evening=(key*(1.-shadeDeck)+ambient*(1.-.69*shadeDeck));

    // The two perimeter tubes are green. Most light reaching the island
    // comes from the much warmer apron and the bottom of the diamond.
    vec3 d=p-signCenter;
    float localZ=dot(d.xz,vec2(.315,.949));
    float localX=dot(d.xz,vec2(.949,-.315));
    float excess=max(0.,abs(localX)-8.);
    float rim=length(vec3(excess,d.y+7.78,localZ));
    float apron=length(vec3(localX*.79,d.y+6.,localZ-1.9));
    float spill=(.17+.83*openSky)*diffuse;
    vec3 dusk=vec3(.041,.064,.14)*(.26+.74*openSky)*diffuse;
    dusk+=vec3(4.,1.48,.42)*exp(-apron*.198)*spill;
    dusk+=vec3(.09,.64,.6)*exp(-rim*.44)*spill;
    irradiance=instanceColor*mix(evening,dusk,night);
    #ifdef INDIVIDUAL
      // Linear displacement along the leader keeps each leaf base
      // on its moving shoot. Only the free end has additional flutter.
      vec3 root=instanceMatrix[3].xyz;
      vec3 anchor=(instanceMatrix*vec4(bud,1.)).xyz;
      vec3 tip=root+instanceMatrix[1].xyz;
      vec3 displaced=p+mix(bend(root,0.),bend(tip,1.),bud.y);
      float phase=dot(anchor,vec3(2.7,3.9,.79));
      float dance=sin(time*7.1+phase)*windAt(anchor.xz,time);
      vec3 twist=vec3(.2,.14,1.)*dance*.093;
      displaced+=cross(twist,p-anchor);

      // Dappled light changes as each blade turns away from the sky.
      // The branch can have different scale along each of its three axes.
      mat3 m=mat3(instanceMatrix);
      vec3 scale2=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
      vec3 n=normalize(m*(normal/scale2));
      n=normalize(n+cross(twist,n));
      float light=abs(dot(n,toSun));
      float field=.72+.73*light;
      float exposure=.76+.43*abs(n.y);
      float lobe=mix((field*beam+exposure*.21)/(beam+.21),exposure,night);
      vec3 toEye=normalize(cameraPosition-p);
      vec3 h=toEye+toSun;
      vec3 halfLight=h*inversesqrt(max(dot(h,h),1e-6));
      float gloss=pow(abs(dot(halfLight,n)),17.0);
      vec3 yellow=vec3(1.25,1.,.91);
      vec3 tint=tone<0.?vec3(.75,.5,.29):mix(vec3(.86,1.,1.16),yellow,smoothstep(.8,1.55,tone))*tone*lobe;
      if(tone>=0.) tint+=vec3(.4,.32,.56)*gloss*(1.-night)*beam;
      irradiance*=tint;
      leafUv=uv;
    #else
      leafUv=(uv+cell)*.25;
      vec3 displaced=p+bend(p,growth*growth);
    #endif
    ray=displaced-cameraPosition;
    vec4 eye=modelViewMatrix*vec4(displaced,1.);
    distanceZ=-eye.z;
    gl_Position=projectionMatrix*eye;
  }`

const leafFragment = /* glsl */ `
  uniform sampler2D atlas;
  uniform float night;
  varying vec2 leafUv;
  varying vec3 irradiance;
  varying float distanceZ;
  varying vec3 ray;
  void main(){
    // Prevent razor-thin, edge-on leaves from turning into bright slivers.
    vec3 normal=normalize(cross(dFdx(ray),dFdy(ray)));
    float angle=abs(dot(normalize(ray),normal));
    vec4 leaf=texture2D(atlas,leafUv,-.42);
    float amount=leaf.a*smoothstep(.025,.35,angle);
    if(amount<.22) discard;
    float a=smoothstep(.22,.67,amount);
    float pigment=leaf.g*leaf.g;
    vec3 color=irradiance*mix(vec3(pigment),leaf.rgb*leaf.rgb,.24)*1.95;
    color*=.78+.36*smoothstep(.54,.88,leaf.g);
    vec3 air=mix(vec3(.385,.436,.50),vec3(.053,.066,.13),night);
    float fog=distanceZ*mix(.00096,.00119,night);
    color=mix(air,color,exp(-fog*fog));
    gl_FragColor=vec4(color,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

// A spray bends across its stem and curls down at its tips. No part of the
// tree rotates with the camera. The reflection sees the same geometry.
function spray() {
  const geometry = new T.PlaneGeometry(1, 1, 2, 2).translate(0, 0.5, 0)
  const p = geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i)
    p.setXYZ(
      i,
      x - 0.09 * y * y,
      y - 0.32 * x * x,
      0.19 * y + 0.17 * Math.sin(y * Math.PI) - x * x * 0.8,
    )
  }
  return geometry
}

export function foliage(scene, stands, atlas, blades, time, night) {
  const material = new T.ShaderMaterial({
    uniforms: {
      time,
      night,
      atlas: { value: atlas },
      toSun: { value: toSun },
      signCenter: { value: signCenter },
      ...transmittance(stands),
    },
    side: T.DoubleSide,
    alphaToCoverage: true,
    vertexShader: wind + leafVertex,
    fragmentShader: leafFragment,
  })
  // Ground shadows are cached in the rest pose. Make the cutout in the
  // depth pass follow exactly the same atlas coordinates as the color pass.
  material.map = atlas
  const shadow = new T.MeshDepthMaterial({
    map: atlas,
    depthPacking: T.RGBADepthPacking,
    side: T.DoubleSide,
  })
  shadow.onBeforeCompile = (s) => {
    s.vertexShader =
      'attribute vec2 cell;\n' +
      s.vertexShader.replace(
        '#include <uv_vertex>',
        `
      #include <uv_vertex>
      vMapUv=(uv+cell)*.25;
    `,
      )
  }
  const detailed = new T.ShaderMaterial({
    defines: { INDIVIDUAL: 1 },
    uniforms: { ...material.uniforms, atlas: { value: blades } },
    side: T.DoubleSide,
    alphaToCoverage: true,
    vertexShader: material.vertexShader,
    fragmentShader: material.fragmentShader,
  })
  // Three uses the map for the alpha cutout in the depth pass.
  detailed.map = blades

  function addMesh(shape, surface, items, depth) {
    const mesh = new T.InstancedMesh(shape, surface, items.length)
    items.forEach(({ matrix, pigment }, i) => {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, pigment)
    })
    if (depth) mesh.customDepthMaterial = depth
    mesh.castShadow = true
    scene.add(mesh)
  }

  const tips = Array.from({ length: 4 }, () => [])
  for (const items of stands.values()) {
    let sprays = items
    if (items.some((item) => item.individual)) {
      sprays = []
      for (const item of items) {
        if (!item.individual) {
          sprays.push(item)
          continue
        }
        const m = item.matrix.elements
        const variant = (item.tile + Math.floor(m[12] * 93 + m[13] * 19)) & 3
        tips[variant].push(item)
      }
    }
    if (!sprays.length) continue
    const shape = spray()
    const cells = new Float32Array(sprays.length * 2)
    sprays.forEach(({ tile }, i) => {
      cells[2 * i] = tile % 4
      cells[2 * i + 1] = Math.floor(tile / 4)
    })
    shape.setAttribute('cell', new T.InstancedBufferAttribute(cells, 2))
    addMesh(shape, material, sprays, shadow)
  }
  tips.forEach((items, i) => {
    if (items.length) addMesh(sprig(i), detailed, items)
  })
  return (elapsed, n) => {
    time.value = elapsed
    night.value = Number(n)
  }
}
