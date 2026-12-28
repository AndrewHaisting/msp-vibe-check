import * as T from 'three'

export function spillLight() {
  const row = new Float32Array(1024 * 4)
  const map = new T.DataTexture(row, 1024, 1, T.RGBAFormat, T.FloatType)
  function update(tiles) {
    row.fill(0)
    const lamps = tiles.flatMap(tile => tile.rowLights ?? []).sort((a, b) => a[0] - b[0])
    for (const [x, y, z] of lamps) {
      for (let i = Math.round(x) - 7; i <= Math.round(x) + 7; i++) row.set([x, y, z, 1], (i + 128) * 4)
    }
    map.needsUpdate = true
  }
  const night = { value: 0 }
  function lit(material) {
    material.userData.dappled = true
    const compile = material.onBeforeCompile
    const key = material.customProgramCacheKey()
    material.onBeforeCompile = function (shader, renderer) {
      compile.call(this, shader, renderer)
      shader.uniforms.lampRow = { value: map }
      shader.uniforms.afterDark = night
      shader.fragmentShader = `
        uniform highp sampler2D lampRow;
        uniform float afterDark;
      ` + shader.fragmentShader.replace('#include <emissivemap_fragment>', `
        #include <emissivemap_fragment>
        if(afterDark>.5){
          vec3 at=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
          vec4 lamp=texelFetch(lampRow,ivec2(clamp(floor(at.x+128.5),0.,1023.),0.),0);
          vec3 r=lamp.xyz-at;
          float d2=dot(r,r);
          float edgeFade=lamp.w*(1.-smoothstep(26.,49.,dot(r.xz,r.xz)));
          vec3 L=(viewMatrix*vec4(r,0.)).xyz*inversesqrt(d2+.01);
          float incidence=clamp(dot(normal,L),0.,1.);
          float glint=pow(max(0.,dot(normal,normalize(L+normalize(vViewPosition)))),36.);
          vec3 bulb=vec3(1.,.515,.205)*edgeFade*5.4/(5.6+d2);
          totalEmissiveRadiance+=(diffuseColor.rgb*(.13+.87*incidence)+.093*glint)*bulb;
        }
      `)
    }
    material.customProgramCacheKey = () => key + '|spill'
    return material
  }
  return { lit, night, update, set: n => { night.value = Number(n) } }
}
