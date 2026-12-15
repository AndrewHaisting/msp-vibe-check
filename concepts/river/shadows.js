// Sample at fixed offsets in light space. Rotating the pattern per screen
// pixel makes dappled sunlight crawl on the girder webs during a pan.
// A [1, 2, 1] tent, displaced s texels, gives [1-s, 2-s, 1+s, s].
// Combine each pair with hardware bilinear comparison. Two taps per axis.
const filter = /* glsl */ `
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

// Replace just the directional lookup for this scene. Keep Three's own
// declarations, shadow passes and any earlier surface customizations.
export function stableShadows(scene) {
  const receivers = new Set()
  scene.traverse((obj) => {
    if (!obj.receiveShadow) return
    const m = obj.material
    if (m?.isMeshStandardMaterial || m?.lights) receivers.add(m)
  })
  for (const material of receivers) {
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
