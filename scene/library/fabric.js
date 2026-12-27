import * as T from 'three'
import code from './fabric.glsl'

export function fabric(light, { leaves = false, ...options } = {}) {
  const material = new T.MeshStandardMaterial({ color: 0xffffff, ...options })
  const inked = Boolean(options.map)
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, light.uniforms)
    shader.vertexShader = `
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
    `)
    const lights = T.ShaderChunk.lights_fragment_begin.replace(
      'getDirectionalLightInfo( directionalLight, directLight );',
      'getDirectionalLightInfo( directionalLight, directLight );\ndirectLight.color*=sunlit;',
    )
    shader.fragmentShader = (leaves ? '#define LEAVES\n' : '') + code + shader.fragmentShader
      .replace('#include <map_fragment>', inked ? 'if(texture2D(map,vMapUv).a<.5)discard;' : '')
      .replace('#include <color_fragment>', 'dress(diffuseColor.rgb);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=grit;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=shine;')
      .replace('#include <normal_fragment_maps>', 'normal=raise(normal);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=radiant;')
      .replace('#include <lights_fragment_begin>', `
        vec3 blockFace=normalize(vFace)*(gl_FrontFacing?1.:-1.);
        float sunlit=sunThrough(vBlock,blockFace);
        ${lights}
      `)
      .replace('#include <aomap_fragment>', `
        float open=skyOpen(vBlock,blockFace);
        bool foliage=vTrait.x>17.5&&vTrait.x<19.5;
        reflectedLight.indirectDiffuse*=mix(.46,1.36,open);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.42,.3,.19)*open*(1.-night)*(.35+.65*max(0.,.6-blockFace.y));
        if(foliage)reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.05,.95,.4)*sunlit*(1.-night)*.55;
        if(night>.5)reflectedLight.directDiffuse+=diffuseColor.rgb*lampsAt(vBlock,normalize(blockFace+(blockFace.y>.7?vec3(relief.x,0.,relief.y):vec3(0.))*.3));
      `)
  }
  material.customProgramCacheKey = () => 'district-fabric' + inked + leaves
  return material
}

export function surfaces(light, map) {
  const offset = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, depthWrite: false }
  return {
    skin: fabric(light),
    paint: fabric(light, offset),
    foliage: fabric(light, { side: T.DoubleSide, leaves: true }),
    glyphs: fabric(light, { map, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }),
  }
}

export function primer(scene, renderer) {
  const depth = new T.DepthTexture(4, 4, T.UnsignedShortType)
  depth.compareFunction = T.LessEqualCompare
  depth.minFilter = depth.magFilter = T.LinearFilter
  const target = new T.WebGLRenderTarget(4, 4, { depthTexture: depth, format: T.RedFormat })
  renderer.initRenderTarget(target)
  const lamps = new T.DataTexture(new Float32Array(12), 3, 1, T.RGBAFormat, T.FloatType)
  lamps.needsUpdate = true
  const map = new T.DataTexture(new Uint8Array(4), 1, 1)
  map.needsUpdate = true
  const values = {
    night: 0, localFloor: 0, noiseBook: map, blockDepth: depth, blockSun: new T.Matrix4(), blockSky: map,
    skyExtent: new T.Vector4(0, 0, 1, 1), blockTurn: new T.Matrix3(), lampBook: lamps, lampCells: map,
  }
  const uniforms = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, { value }]))
  const materials = surfaces({ uniforms }, map)
  const geometry = new T.PlaneGeometry(1, 1)
  for (const key of ['paint', 'trait']) geometry.setAttribute(key, new T.BufferAttribute(new Uint8Array(16), 4))
  const root = new T.Group()
  root.position.y = -1e7
  for (const material of Object.values(materials)) {
    const mesh = new T.Mesh(geometry, material)
    mesh.frustumCulled = false
    mesh.layers.set(1)
    root.add(mesh)
  }
  for (const material of [materials.foliage, materials.skin]) {
    const mesh = new T.InstancedMesh(geometry, material, 1)
    mesh.frustumCulled = false
    mesh.layers.set(1)
    root.add(mesh)
  }
  const flower = new T.InstancedMesh(geometry, materials.foliage, 1)
  flower.setColorAt(0, new T.Color())
  flower.frustumCulled = false
  flower.layers.set(1)
  root.add(flower)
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
