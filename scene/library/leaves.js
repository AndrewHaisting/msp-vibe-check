import spraysURL from '../assets/sprays.webp'
import barkURL from '../assets/bark.webp'
import bladesURL from '../assets/blades.webp'

import { hazeGLSL } from '../environment/haze.js'
import { compact } from '../quality.js'
import * as T from 'three'
import { screenSample } from '../engine/reveal.js'
import { sprig } from './sprig.js'
import { canopyTransmission } from './transmission.js'
import { gust } from '../environment/wind.js'
import { V, seedRandom } from '../model.js'
import { toSun } from '../environment/sky.js'
import { signCenter } from '../geography/grain-belt.js'

export function treeMaps(texture) {
  const [atlas, bark, blades] = [spraysURL, barkURL, bladesURL].map(texture)
  atlas.anisotropy = 2
  return { atlas, bark, blades }
}

export function transmittance(stands, park) {
  const [width, height, depth, step] = park ? [405, 26, 152, 1] : [384, 40, 152, 0.75]
  const size = V(width, height, depth)
  const origin = park ? V(36, 0, -67) : V(width / 2, 0, depth / 2)
  const slice = width * height
  const density = new Float32Array(slice * depth)
  const candidates = []
  const point = V(0, 0, 0)
  for (const cells of stands.values())
    for (const item of cells) {
      const { matrix } = item
      point.set(0.0, 0.56, 0).applyMatrix4(matrix)
      const near = !park && point.x > 21 && point.x < 41.25 && point.z > -13.5 && point.z < 18
      point.divideScalar(step).add(origin)
      const { x, y, z } = point
      if (x < 1 || x >= width - 2 || y < 0 || y >= height - 2 || z < 1 || z >= depth - 2) continue
      if (near && !compact) candidates.push([item, point.clone()])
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

  const eyes = [6, 15, 26].map((z) => V(41, 14, z).divideScalar(step).add(origin))
  const delta = V(0, 0, 0)
  function visible(tip, eye) {
    delta.subVectors(eye, tip)
    const cells = delta.length()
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

  const data = canopyTransmission(density, width, height, depth, toSun)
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

export const wind =
  gust +
  `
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

export function coating(map, time) {
  const bark = new T.MeshStandardMaterial({ color: 0x918b82,
    map, vertexColors: true, bumpMap: map, bumpScale: 0.014, roughness: .94,
  })
  bark.userData.dappled = true
  bark.onBeforeCompile = shader => {
    shader.uniforms.time = time
    shader.vertexShader = wind + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      transformed+=bend(position,0.)*smoothstep(3.,6.,position.y);
    `)
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      vec2 grain=vMapUv;
      vec3 fine=texture2D(map,grain*vec2(3.,1.45)).rgb;
      float groove=texture2D(map,grain*vec2(1.91,.43)).r;
      float line=sin(161.*grain.x+2.*sin(5.*grain.y+13.*grain.x)+9.*fine.g);
      float valley=smoothstep(.25,1.,line)*(1.-smoothstep(.027,.12,groove));
      float crust=smoothstep(.14,.23,fine.r+groove*.5);
      diffuseColor.rgb*=mix(.69,1.39,smoothstep(.03,.18,fine.r))*(1.-.58*valley);
      diffuseColor.rgb+=vec3(.069,.087,.063)*crust;
    `)
  }
  return bark
}

export function barkMaterial(map, time, night) {
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  const bark = new T.MeshStandardMaterial({ map, roughness: 0.96, color: 0x797369 })
  bark.userData.dappled = true
  bark.onBeforeCompile = (s) => {
    s.uniforms.night = night
    s.fragmentShader =
      'uniform float night;\nvarying float openBark;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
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

const leafVertex = `
  uniform highp sampler3D shade;
  uniform vec3 voxel,origin,signCenter,toSun;
  #ifdef PARKWAY
    attribute float lamplight;
    attribute vec2 tileOpacity;
    varying vec2 tileSample;
  #endif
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
    #ifdef PARKWAY
      tileSample=tileOpacity;
    #endif
    vec3 local=position;
    #ifndef INDIVIDUAL
      float reach=distance(instanceMatrix[3].xyz,cameraPosition)/projectionMatrix[1][1];
      vec3 flatTip=vec3(uv.x-.5-.09*uv.y,uv.y-.08,.19*uv.y-.20);
      local=mix(local,flatTip,smoothstep(39.,81.,reach));
    #endif
    #ifndef INDIVIDUAL
      local*=1.+.426*smoothstep(146.,435.,reach);
    #endif
    vec3 p=(instanceMatrix*vec4(local,1.)).xyz;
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

    #ifdef PARKWAY
    vec3 dusk=vec3(.051,.086,.17)*(.33+.67*openSky)*diffuse;
    dusk+=vec3(1.73,.77,.25)*lamplight*diffuse*(.37+.63*openSky);
    #else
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
    #endif
    irradiance=instanceColor*mix(evening,dusk,night);
    #ifdef INDIVIDUAL
      vec3 root=instanceMatrix[3].xyz;
      vec3 anchor=(instanceMatrix*vec4(bud,1.)).xyz;
      vec3 tip=root+instanceMatrix[1].xyz;
      vec3 displaced=p+mix(bend(root,0.),bend(tip,1.),bud.y);
      float phase=dot(anchor,vec3(2.7,3.9,.79));
      float dance=sin(time*7.1+phase)*windAt(anchor.xz,time);
      vec3 twist=vec3(.2,.14,1.)*dance*.093;
      displaced+=cross(twist,p-anchor);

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

const leafFragment = `
  uniform sampler2D atlas;
  #ifdef PARKWAY
    varying vec2 tileSample;
  #endif
  uniform float night;
  varying vec2 leafUv;
  varying vec3 irradiance;
  varying float distanceZ;
  varying vec3 ray;
  void main(){
    vec3 normal=normalize(cross(dFdx(ray),dFdy(ray)));
    float angle=abs(dot(normalize(ray),normal));
    vec4 leaf=texture2D(atlas,leafUv,-.42);
    float amount=leaf.a*smoothstep(.025,.35,angle);
    #if defined(PARKWAY) && defined(INDIVIDUAL)
      amount*=1.-smoothstep(7.,13.,length(ray));
    #endif
    if(amount<.22) discard;
    #ifdef PARKWAY
      if(tileSample.x>0.||tileSample.y<1.){
        float level=${screenSample};
        if(level<tileSample.x||level>=tileSample.y)discard;
      }
    #endif
    float a=smoothstep(.22,.67,amount);
    float pigment=leaf.g*leaf.g;
    vec3 color=irradiance*mix(vec3(pigment),leaf.rgb*leaf.rgb,.24)*1.95;
    color*=.78+.36*smoothstep(.54,.88,leaf.g);
    vec3 air=mix(vec3(.385,.436,.50),vec3(.053,.066,.13),night);
    float fog=distanceZ*${hazeGLSL};
    color=mix(air,color,exp(-fog*fog));
    gl_FragColor=vec4(color,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

export function spray(steps = 2) {
  const geometry = new T.PlaneGeometry(1, 1, steps, steps).translate(0, 0.5, 0)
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

export function reflectedCrowns(scene, stands, night, stride = 19) {
  const centers = [], colors = []
  for (const items of stands.values()) {
    for (let i = 0; i < items.length; i += stride) {
      const { matrix, pigment } = items[i]
      const m = matrix.elements
      centers.push(
        m[12] + m[4] * 0.5, m[13] + m[5] * 0.5, m[14] + m[6] * 0.5,
        Math.hypot(m[4], m[5], m[6]) * 2.85,
      )
      colors.push(pigment.r, pigment.g, pigment.b)
    }
  }
  const shape = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1))
  shape.setAttribute('centerSize', new T.InstancedBufferAttribute(new Float32Array(centers), 4))
  shape.setAttribute('hue', new T.InstancedBufferAttribute(new Float32Array(colors), 3))
  shape.instanceCount = colors.length / 3
  const canopy = new T.Mesh(shape, new T.ShaderMaterial({
    uniforms: { night },
    vertexShader: `
      attribute vec4 centerSize;
      attribute vec3 hue;
      uniform float night;
      varying vec3 colorAt;
      varying vec2 offset;
      void main(){
        vec4 p=modelViewMatrix*vec4(centerSize.xyz,1.);
        p.xy+=position.xy*centerSize.w;
        offset=position.xy;
        float sun=smoothstep(2.,16.,centerSize.y);
        colorAt=hue*(.11+.54*sun)*mix(vec3(.9,1.,.75),vec3(.04,.07,.15),night);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec3 colorAt;
      varying vec2 offset;
      void main(){
        if(dot(offset,offset)>.215)discard;
        gl_FragColor=vec4(colorAt,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }))
  canopy.frustumCulled = false
  canopy.layers.set(2)
  scene.add(canopy)
  return canopy
}

export function leafMaterials(stands, atlas, blades, time, night, park = false) {
  const material = new T.ShaderMaterial({
    defines: park ? { PARKWAY: 1 } : {},
    uniforms: {
      time,
      night,
      atlas: { value: atlas },
      toSun: { value: toSun },
      signCenter: { value: signCenter },
      ...transmittance(stands, park),
    },
    side: T.DoubleSide,
    alphaToCoverage: true,
    vertexShader: wind + leafVertex,
    fragmentShader: leafFragment,
  })
  material.map = atlas
  const shadow = new T.MeshDepthMaterial({
    map: atlas,
    depthPacking: T.RGBADepthPacking,
    side: T.DoubleSide,
  })
  shadow.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>',
      'if(diffuseColor.a < .43) discard;')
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
    defines: { ...material.defines, INDIVIDUAL: 1 },
    uniforms: { ...material.uniforms, atlas: { value: blades } },
    side: T.DoubleSide,
    alphaToCoverage: true,
    vertexShader: material.vertexShader,
    fragmentShader: material.fragmentShader,
  })
  detailed.map = blades

  return { material, detailed, shadow }
}

export function foliage(scene, stands, atlas, blades, time, night, register, resident) {
  const { material, detailed, shadow } = leafMaterials(stands, atlas, blades, time, night)
  resident.cost.memory += material.uniforms.shade.value.image.data.byteLength
  function addMesh(shape, surface, items, depth) {
    const mesh = new T.InstancedMesh(shape, surface, items.length)
    items.forEach(({ matrix, pigment }, i) => {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, pigment)
    })
    if (depth) mesh.customDepthMaterial = depth
    mesh.castShadow = !!depth
    mesh.computeBoundingSphere()
    register(mesh, items, depth ? 'spray' : 'sprig')
    scene.add(mesh)
    return mesh
  }

  const groups = (scene.userData.foliage ??= [])
  const tips = Array.from({ length: 4 }, () => [])
  const shuffle = seedRandom(337)
  function sheet(items, flat) {
    const geometry = spray(flat ? 1 : 2)
    const cells = new Float32Array(items.length * 2)
    items.forEach(({ tile }, i) => {
      cells[2 * i] = tile % 4
      cells[2 * i + 1] = Math.floor(tile / 4)
    })
    geometry.setAttribute('cell', new T.InstancedBufferAttribute(cells, 2))
    return geometry
  }
  for (const items of stands.values()) {
    if (!items.length) continue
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
    for (let j = sprays.length - 1; j > 0; j--) {
      const k = Math.floor(shuffle() * (j + 1))
      const tmp = sprays[k]
      sprays[k] = sprays[j]
      sprays[j] = tmp
    }
    const near = addMesh(sheet(sprays, compact), material, sprays, shadow)
    near.userData.sprays = true
    if (!compact) {
      const flat = spray(1)
      flat.setAttribute('cell', near.geometry.attributes.cell)
      const far = new T.InstancedMesh(flat, material, 0)
      far.instanceMatrix = near.instanceMatrix
      far.instanceColor = near.instanceColor
      far.count = near.count
      far.userData.sprays = true
      far.boundingSphere = near.boundingSphere.clone()
      far.boundingSphere.radius += 1
      far.customDepthMaterial = shadow
      far.castShadow = true
      near.userData.changingView = far.userData.changingView = true
      register(far, sprays, 'spray', false)
      scene.add(far)
      groups.push({ near, far, bounds: far.boundingSphere })
    }
  }
  tips.forEach((items, i) => {
    if (!items.length) return
    const near = addMesh(sprig(i), detailed, items)
    near.layers.set(1)
    const proxies = items.slice().reverse()
    const shape = sheet(proxies, true)
    const far = addMesh(shape, material, proxies, shadow)
    far.layers.set(1)
    const mirror = new T.InstancedMesh(shape, material, 0)
    mirror.count = far.count
    mirror.instanceMatrix = far.instanceMatrix
    mirror.instanceColor = far.instanceColor
    mirror.boundingSphere = far.boundingSphere
    mirror.layers.set(2)
    scene.add(mirror)
    groups.push({ near, far, bounds: near.boundingSphere, tips: true, count: items.length, mirror })
  })
  return (elapsed, n) => {
    time.value = elapsed
    night.value = Number(n)
  }
}
