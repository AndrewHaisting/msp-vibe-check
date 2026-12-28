const filter = `
  #if defined(USE_SHADOWMAP) && defined(SHADOWMAP_TYPE_PCF)
    float fixedShadow(sampler2DShadow map,vec2 size,float intensity,float bias,float radius,vec4 coord) {
      vec3 uv=coord.xyz/coord.w;
      #ifdef USE_REVERSED_DEPTH_BUFFER
        uv.z-=bias;
      #else
        uv.z+=bias;
      #endif
      if (any(lessThan(uv.xy,vec2(0.))) || any(greaterThan(uv,vec3(1.)))) return 1.;
      vec2 cell=uv.xy*size-.5;
      vec2 s=fract(cell),base=floor(cell)+.5;

      vec2 a=3.-2.*s,b=1.+2.*s;
      vec2 lo=(base-(1.-s)/a)/size,hi=(base+1.+s/b)/size;
      float value=(
         a.y*(a.x*texture(map,vec3(lo,uv.z))+b.x*texture(map,vec3(hi.x,lo.y,uv.z)))+
         b.y*(a.x*texture(map,vec3(lo.x,hi.y,uv.z))+b.x*texture(map,vec3(hi,uv.z)))
      )/16.;

      return mix(1.,value,intensity);
    }
    #define getShadow fixedShadow
  #endif
`

const stable = new WeakSet()

export function stableShadows(scene, materials = []) {
  const receivers = new Set(materials.filter(m => m?.isMeshStandardMaterial || m?.lights))
  scene.traverse((obj) => {
    if (!obj.receiveShadow) return
    const m = obj.material
    if (m?.isMeshStandardMaterial || m?.lights) receivers.add(m)
  })
  for (const material of receivers) {
    if (stable.has(material)) continue
    stable.add(material)
    const customize = material.onBeforeCompile
    const key = material.customProgramCacheKey()
    material.onBeforeCompile = function (shader, renderer) {
      customize.call(this, shader, renderer)
      const include = '#include <shadowmap_pars_fragment>'
      shader.fragmentShader = shader.fragmentShader.replace(include, include + filter)
    }
    material.customProgramCacheKey = () => key + '|tent'
  }
}
