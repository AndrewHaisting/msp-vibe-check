export const screenSample = 'fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))'

export const revealFrames = 12

export function advanceReveal(state, settle) {
  if (state.step === revealFrames) return false
  state.step = settle ? revealFrames : (state.step ?? 0) + 1
  const t = state.step / revealFrames
  state.opacity = Math.round(t * t * (3 - 2 * t) * 255) / 255
  return state.step < revealFrames
}

export function bindReveal(material, mesh) {
  const value = mesh.userData.opacity ?? 1
  if (material.uniforms.presence.value === value) return
  material.uniforms.presence.value = value
  material.uniformsNeedUpdate = true
}

export const revealTest = `
  #ifdef PLACED
    if(presence<1.||vExposure.x>0.||vExposure.y<1.){
      float level=${screenSample};
      if(level>=min(vExposure.y,presence)||level<vExposure.x)discard;
    }
  #else
    if(presence<1.&&${screenSample}>=presence)discard;
  #endif
`

export function fadeMaterial(material) {
  const compile = material.onBeforeCompile
  const key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => key + '|fade'
  material.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer)
    shader.vertexShader = 'attribute vec2 tileOpacity; varying vec2 tileSample;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n tileSample=tileOpacity;')
    shader.fragmentShader = 'varying vec2 tileSample;\n' +
      shader.fragmentShader.replace('#include <clipping_planes_fragment>', `
        #include <clipping_planes_fragment>
        if(tileSample.x>0.||tileSample.y<1.){
          float level=${screenSample};
          if(level<tileSample.x||level>=tileSample.y)discard;
        }
      `)
  }
  material.userData.tileFade = true
  return material
}
