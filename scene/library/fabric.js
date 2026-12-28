import { bindReveal, revealTest } from '../engine/reveal.js'
import { environment } from '../environment/calendar.js'
import paintedSteel from './painted-steel.glsl'
import * as T from 'three'
import { surface } from '../river/survey.js'
import { focusUniforms } from './focus.js'
import { InstanceBatch } from '../engine/poses.js'
import { partUniforms } from './part-light.js'
import probe from './probe.glsl'
import reflection from './reflection.glsl'
import { windowGlass } from './window.js'
import hardwareCode from './hardware.glsl'
import fabricCode from './fabric.glsl'

const code = paintedSteel + fabricCode.replace('#include <hardware>', hardwareCode).replace('#include <reflection>', reflection).replace('#include <probe>', probe)
const scenery = '!defined(LEAVES) && !defined(USE_MAP) && !defined(HARDWARE)'
const ground = scenery + ' && !defined(PLACED)'
const boundary = `
  #if ${ground}
    uniform vec4 surveyBounds;
    uniform float surveyMargin;
    ${surface}
    vec3 border(vec3 color) {
      if(surveyBounds.z<=surveyBounds.x)return color;
      vec2 inset=min(vBlock.xz-surveyBounds.xy,surveyBounds.zw-vBlock.xz);
      float distance=min(inset.x,inset.y);
      if(distance>156. || vFace.y<.8)return color;
      float kind=vTrait.x;
      bool turf=kind==16.||kind==15.;
      if(!turf && kind!=6. && kind!=2. && kind!=17.)return color;
      float wide=min(surveyMargin,turf?148.:67.);
      float age=clouded(vBlock.xz*.105)*.47+clouded(vBlock.xz*.29)*.32+.56;
      float blend=1.-smoothstep(0.,wide,distance*age);
      vec3 p=cameraPosition+blockTurn*vRay;
      vec3 ground=plateau(p,vec3(0.,1.,0.),1.);
      return mix(color,vergeColor(ground,p,noiseBook),blend);
    }
  #endif
`

function fabric(light, { leaves = false, plant = false, placed = false, cutout = false, hardware, map, ...options } = {}) {
  const { uniforms, vertexShader, fragmentShader } = T.ShaderLib.standard
  const defaults = { ...light.uniforms, ...hardware }
  if (map) defaults.map = { value: map }
  const material = new T.ShaderMaterial({
    vertexShader, fragmentShader, fog: true, lights: true,
    uniforms: { ...T.UniformsUtils.clone(uniforms), presence: { value: 1 }, ...defaults },
    ...options,
  })
  if (map) material.map = map
  let bound
  function bind(inputs) {
    Object.assign(material.uniforms, inputs ?? defaults)
    material.uniformsNeedUpdate = true
    bound = inputs
  }
  material.onBeforeRender = (renderer, scene, camera, shape, mesh) => {
    if (material.envMap !== scene.environment || material.uniforms.envMapIntensity.value !== scene.environmentIntensity) {
      material.envMap = material.uniforms.envMap.value = scene.environment
      material.uniforms.envMapIntensity.value = scene.environmentIntensity
      material.uniformsNeedUpdate = true
    }
    if (bound !== mesh.userData.inputs) bind(mesh.userData.inputs)
    bindReveal(material, mesh)
  }
  material.unbind = inputs => {
    if (inputs === bound) bind()
  }
  if (hardware || placed) material.defines.PLACED = 1
  if (hardware) material.defines.HARDWARE = 1
  if (plant) material.defines.PLANT = 1
  if (leaves) material.defines.AUTUMN = environment.autumn.toFixed(4)
  if (leaves && environment.bare) material.defines.DORMANT = 1
  if (cutout) material.defines.CUTOUT = 1
  const inked = Boolean(map)
  material.onBeforeCompile = shader => {
    shader.vertexShader = `
      #undef USE_SHADOWMAP
      #ifdef PLACED
        #define USE_INSTANCING
        attribute uint placement;
        flat varying vec2 vExposure;
        uniform sampler2D poses;
      #endif
      #ifdef HARDWARE
        uniform mat4 partProjection[4];
        varying vec3 vPart, vPartFace, vPartRay, vProjected;
        flat varying float vPatina;
      #endif
      uniform mat4 focusSun;
      varying vec3 vFocus;
      attribute vec4 paint;
      attribute vec4 trait;
      varying vec3 vBlock, vFace, vRay, vPaint;
      flat varying vec4 vTrait;
    ` + shader.vertexShader.replace('#include <beginnormal_vertex>', `
      #ifdef PLACED
        int w=textureSize(poses,0).x;
        int id=int(placement&1048575u)*2;
        vExposure=vec2(float((placement>>20u)&63u),63.-float(placement>>26u))/63.;
        ivec2 uv=ivec2(id%w,id/w);
        vec4 p=texelFetch(poses,uv,0);
        vec4 pose=texelFetch(poses,uv+ivec2(1,0),0);
        vec2 turn=pose.xy;
        mat4 instanceMatrix=mat4(turn.x,0.,-turn.y,0., 0.,p.w,0.,0., turn.y,0.,turn.x,0., p.xyz,1.);
      #endif
      #include <beginnormal_vertex>
    `).replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vBlock=position;
      vFace=normal;
      vPaint=paint.rgb;
      vTrait=trait;
      #ifdef USE_INSTANCING
        vBlock=(instanceMatrix*vec4(position,1.)).xyz;
        mat3 basis=mat3(instanceMatrix);
        vec3 scale2=vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
        vFace=normalize(basis*(normal/scale2));
        #ifdef PLANT
          if(trait.x==23.){
            vec3 rgb=mod(floor(pose.w/vec3(65536.,256.,1.)),256.)/255.;
            vPaint*=sqrt(mix(rgb/12.92,pow((rgb+.055)/1.055,vec3(2.4)),step(.04045,rgb)));
          }
        #endif
      #endif
      #ifdef AUTUMN
        if(trait.x==18.){
          vec3 pigment=vec3(.72,.47,.16);
          #ifdef PLANT
            if(pose.w!=16777215.)pigment=mod(floor(pose.w/vec3(65536.,256.,1.)),256.)/255.;
          #endif
          float tone=.53+paint.g*.72;
          vPaint=mix(vPaint,pigment*tone,AUTUMN*(.82+.18*fract(trait.y*.317)));
        }
        #ifdef DORMANT
          if(trait.x==19.)vPaint=paint.g*vec3(1.2,1.,.73);
        #endif
      #endif
      vFocus=(focusSun*modelMatrix*vec4(vBlock+vFace*.025,1.)).xyz;
      vRay=(modelMatrix*vec4(vBlock,1.)).xyz-cameraPosition;
      vRay=vRay*mat3(modelMatrix);
      #ifdef HARDWARE
        vPart=position;
        vPartFace=normal;
        vPartRay=vRay*mat3(instanceMatrix);
        vPatina=fract(dot(instanceMatrix[3].xz,vec2(.7123,.212)));
        vec2 front=normalize(instanceMatrix[2].xz);
        int i=abs(front.x)>.707?(front.x>0.?1:3):(front.y>0.?0:2);
        vec3 q=(partProjection[i]*vec4(position+normal*.00031,1.)).xyz*.5+.5;
        vProjected=vec3(.5*(q.xy+vec2(float(i%2),float(i/2))),q.z);
      #endif
    `)
    const lights = T.ShaderChunk.lights_fragment_begin.replace(
      'getDirectionalLightInfo( directionalLight, directLight );',
      'getDirectionalLightInfo( directionalLight, directLight );\ndirectLight.color*=sunlit;',
    )
    shader.fragmentShader = `
      #undef USE_SHADOWMAP
      uniform float presence;
      #ifdef PLACED
        flat varying vec2 vExposure;
      #endif
    ` + (leaves ? '#define LEAVES\n' : '') + code + boundary + shader.fragmentShader
      .replace('#include <clipping_planes_fragment>', revealTest)
      .replace('#include <fog_fragment>', `
        #include <fog_fragment>
        #if ${ground}
          gl_FragColor.rgb=border(gl_FragColor.rgb);
        #endif
      `)
      .replace('#include <map_fragment>', inked ? 'if(texture2D(map,vMapUv).r<.5)discard;' : '')
      .replace('#include <color_fragment>', `
        dress(diffuseColor.rgb);
        float mountSun=1.;
        #if !defined(LEAVES) && !defined(HARDWARE) && !defined(USE_MAP)
          if(vTrait.x==1.||vTrait.x==14.||vTrait.x==3.||vTrait.x==8.||vTrait.x==4.||vTrait.x==2.)mountSun=fittingShadow(vBlock,normalize(vFace),diffuseColor.rgb);
        #endif
      `)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=grit;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=shine;')
      .replace('#include <normal_fragment_maps>', 'normal=raise(normal);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=radiant;')
      .replace('#include <lights_fragment_begin>', `
        vec3 blockFace=normalize(vFace)*(gl_FrontFacing?1.:-1.);
        float sunlit=sunThrough(vBlock,blockFace)*mountSun;
        #ifdef HARDWARE
          sunlit*=partSun();
          reflectedLight.directSpecular+=vec3(bulbGlint*sunlit*(1.-night));
        #endif
        ${lights}
      `)
      .replace('#include <aomap_fragment>', `
        float open=skyOpen(vBlock,blockFace);
        bool foliage=vTrait.x>17.5&&vTrait.x<19.5;
        reflectedLight.indirectDiffuse*=mix(.46,1.36,open);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.42,.3,.19)*open*(1.-night)*(.35+.65*max(0.,.6-blockFace.y));
        if(foliage)reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.05,.95,.4)*sunlit*(1.-night)*.55;
        #ifndef HARDWARE
          if(night>.5)reflectedLight.directDiffuse+=diffuseColor.rgb*lampsAt(vBlock,normalize(blockFace+(blockFace.y>.7?vec3(relief.x,0.,relief.y):vec3(0.))*.3));
        #endif
        #if ${scenery}
          if(roomCount>0 && blockFace.y>.64){
            float ground=occlusionAt(vBlock);
            reflectedLight.indirectDiffuse*=ground;
            reflectedLight.directDiffuse*=mix(ground,1.,.66*(1.-night));
          }
        #endif
      `)
  }
  material.customProgramCacheKey = () => 'district-fabric' + inked + leaves + plant + placed + cutout + Boolean(hardware)
  return material
}

function letteringMaterial(light, map) {
  return fabric(light, { map, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 })
}

function surfaces(light) {
  const offset = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, depthWrite: false }
  return {
    skin: fabric(light),
    cutout: fabric(light, { cutout: true }),
    window: windowGlass(light),
    paint: fabric(light, { cutout: true, ...offset }),
    foliage: fabric(light, { side: T.DoubleSide, leaves: true, cutout: true }),
    'instance/plant': fabric(light, { side: T.DoubleSide, leaves: true, plant: true, placed: true, cutout: true }),
    'instance/stems': fabric(light, { side: T.DoubleSide, leaves: true, plant: true, placed: true }),
    'instance/cutout': fabric(light, { placed: true, cutout: true }),
    'instance/skin': fabric(light, { placed: true }),
  }
}

export function primer(scene, renderer, programs, extra = {}) {
  const depth = new T.DepthTexture(4, 4, T.UnsignedShortType)
  depth.compareFunction = T.LessEqualCompare
  depth.minFilter = depth.magFilter = T.LinearFilter
  const target = new T.WebGLRenderTarget(4, 4, { depthTexture: depth, format: T.RedFormat })
  renderer.initRenderTarget(target)
  const lamps = new T.DataTexture(new Float32Array(16), 4, 1, T.RGBAFormat, T.FloatType)
  lamps.needsUpdate = true
  const map = new T.DataTexture(new Uint8Array(4), 1, 1)
  map.needsUpdate = true
  const values = {
    surveyMargin: 0, surveyBounds: new T.Vector4(0, 0, 0, 0), meridian: map, lamps: map, streetMap: map, cityDepth: depth,
    cityMatrix: new T.Matrix4(), toSun: new T.Vector3(0, 1, 0),
    night: 0, localFloor: 0, noiseBook: map, blockDepth: depth, blockSun: new T.Matrix4(), blockSpan: new T.Vector2(1, 1), blockSky: map,
    skyMix: 0, skyArea: new T.Vector4(0, 0, 0, 0), skyExtent: new T.Vector4(0, 0, 1, 1), blockTurn: new T.Matrix3(), localSun: new T.Vector3(0, 1, 0), skySun: new T.Vector3(0, 1, 0), poses: lamps, lampBook: lamps, lampCells: map, lampLevels: new T.Vector4(0, 4, 1, 1),
    roomCount: 0, firstRoom: 0, probes: null, floorShade: null, contactMap: map, contactCorner: new T.Vector4(0, 0, 0, 0),
  }
  const uniforms = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, { value }]))
  Object.assign(uniforms, focusUniforms(depth))
  const materials = { ...surfaces({ uniforms }), ...extra }
  materials.glyphs = letteringMaterial({ uniforms }, map)
  const geometry = new T.PlaneGeometry(1, 1)
  for (const key of ['paint', 'trait']) geometry.setAttribute(key, new T.BufferAttribute(new Uint8Array(16), 4))
  const root = new T.Group()
  root.position.y = -1e7
  materials['instance/hardware'] = fabric({ uniforms }, { hardware: partUniforms(depth) })
  for (const [name, material] of Object.entries(materials)) {
    material.name = name
    if (material.lights) material.envMap = material.uniforms.envMap.value = scene.environment
  }
  for (const program of [...programs, ...Object.keys(extra)]) {
    if (program.startsWith('shape/')) continue
    const material = materials[program]
    const mesh = program.startsWith('instance/') ?
      new InstanceBatch(geometry, material, { first: 0, length: 1 }, 1) : new T.Mesh(geometry, material)
    mesh.frustumCulled = false
    mesh.layers.set(1)
    root.add(mesh)
  }
  const meshShape = new T.PlaneGeometry(1, 1)
  const flatShape = meshShape.clone().deleteAttribute('normal')
  for (const shape of [meshShape, flatShape]) shape.setDrawRange(0, 0)
  const primed = new Set()
  function primeShapes(complete = true) {
    for (const program of programs) {
      if (!program.startsWith('shape/') || primed.has(program)) continue
      const [, mode, surface] = program.split('/')
      const material = materials[surface]
      if (!material && !complete) continue
      primed.add(program)
      if (!material) throw Error('No tile material for ' + surface)
      material.name ||= surface
      for (const finish of material.steady ? [material, material.steady] : [material]) {
        const mesh = mode === 'mesh' || mode === 'flat' ?
          new T.Mesh(mode === 'flat' ? flatShape : meshShape, finish) : new T.InstancedMesh(meshShape, finish, 1)
        if (mode === 'color') mesh.setColorAt(0, new T.Color())
        mesh.receiveShadow = Boolean(finish.isMeshStandardMaterial)
        mesh.frustumCulled = false
        mesh.layers.set(1)
        root.add(mesh)
      }
    }
  }
  scene.add(root)
  function release() {
    root.removeFromParent()
    for (const mesh of root.children) mesh.dispose?.()
    geometry.dispose()
    meshShape.dispose()
    flatShape.dispose()
    map.dispose()
    depth.dispose()
    lamps.dispose()
    target.dispose()
  }
  return { root, release, primeShapes, materials }
}
