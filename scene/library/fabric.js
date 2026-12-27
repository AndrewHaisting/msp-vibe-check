import * as T from 'three'
import { partUniforms } from './part-light.js'
import hardwareCode from './hardware.glsl'
import fabricCode from './fabric.glsl'

const code = fabricCode.replace('#include <hardware>', hardwareCode)

export function fabric(light, { leaves = false, plant = false, hardware, ...options } = {}) {
  const material = new T.MeshStandardMaterial({ color: 0xffffff, ...options })
  if (hardware) material.defines.HARDWARE = 1
  if (plant) material.defines.PLANT = 1
  const inked = Boolean(options.map)
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, light.uniforms, hardware)
    shader.vertexShader = `
      #ifdef HARDWARE
        uniform mat4 partProjection[4];
        varying vec3 vPart, vPartFace, vPartRay, vProjected;
        flat varying float vPatina;
      #endif
      attribute vec4 paint;
      attribute vec4 trait;
      varying vec3 vBlock, vFace, vRay, vPaint;
      flat varying vec4 vTrait;
    ` + shader.vertexShader.replace('#include <begin_vertex>', `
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
        #ifdef USE_INSTANCING_COLOR
          if(trait.x==23.)vPaint*=sqrt(instanceColor);
        #endif
      #endif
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
    shader.fragmentShader = (leaves ? '#define LEAVES\n' : '') + code + shader.fragmentShader
      .replace('#include <map_fragment>', inked ? 'if(texture2D(map,vMapUv).a<.5)discard;' : '')
      .replace('#include <color_fragment>', `
        dress(diffuseColor.rgb);
        float mountSun=1.;
        #if !defined(LEAVES) && !defined(HARDWARE) && !defined(USE_MAP)
          if(vTrait.x==1.||vTrait.x==14.||vTrait.x==3.)mountSun=fittingShadow(vBlock,normalize(vFace),diffuseColor.rgb);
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
      `)
  }
  material.customProgramCacheKey = () => 'district-fabric' + inked + leaves + plant + Boolean(hardware)
  return material
}

export function surfaces(light, map) {
  const offset = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, depthWrite: false }
  return {
    skin: fabric(light),
    paint: fabric(light, offset),
    foliage: fabric(light, { side: T.DoubleSide, leaves: true }),
    plant: fabric(light, { side: T.DoubleSide, leaves: true, plant: true }),
    glyphs: fabric(light, { map, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }),
  }
}

export function primer(scene, renderer, programs) {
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
    night: 0, localFloor: 0, noiseBook: map, blockDepth: depth, blockSun: new T.Matrix4(), blockSky: map,
    skyExtent: new T.Vector4(0, 0, 1, 1), blockTurn: new T.Matrix3(), localSun: new T.Vector3(0, 1, 0), lampBook: lamps, lampCells: map,
  }
  const uniforms = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, { value }]))
  const materials = surfaces({ uniforms }, map)
  const geometry = new T.PlaneGeometry(1, 1)
  for (const key of ['paint', 'trait']) geometry.setAttribute(key, new T.BufferAttribute(new Uint8Array(16), 4))
  const root = new T.Group()
  root.position.y = -1e7
  materials.hardware = fabric({ uniforms }, { hardware: partUniforms(depth) })
  for (const program of programs) {
    const name = program.split('/').at(-1)
    const material = materials[name]
    const mesh = program.startsWith('instance/')
      ? new T.InstancedMesh(geometry, material, 1)
      : new T.Mesh(geometry, material)
    if (name === 'plant') mesh.setColorAt(0, new T.Color())
    mesh.frustumCulled = false
    mesh.layers.set(1)
    root.add(mesh)
  }
  scene.add(root)
  function release() {
    root.removeFromParent()
    for (const mesh of root.children) if (mesh.isInstancedMesh) mesh.dispose()
    geometry.dispose()
    map.dispose()
    depth.dispose()
    lamps.dispose()
    target.dispose()
  }
  return { root, release }
}

export function bindTraits(shape, bytes) {
  const packed = new T.InterleavedBuffer(bytes, 12)
  const signed = new T.InterleavedBuffer(new Int8Array(packed.array.buffer), 12)
  shape.setAttribute('normal', new T.InterleavedBufferAttribute(signed, 3, 0, true))
  shape.setAttribute('paint', new T.InterleavedBufferAttribute(packed, 4, 4, true))
  shape.setAttribute('trait', new T.InterleavedBufferAttribute(packed, 4, 8))
}
