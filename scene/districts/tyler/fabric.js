import code from './fabric.glsl'

export function fabric(T, light, { leaves = false, ...options } = {}) {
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
      vRay=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;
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
  material.customProgramCacheKey = () => 'tyler-fabric' + inked + leaves
  return material
}
