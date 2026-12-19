import * as T from 'three'
import { edgeZ, shelfY, walkY, corners } from './profile.js'

// On the tall First Bridge poles the glass is just under four metres up.
// The shorter lamps downstream repeat at close to 50 feet. Fill obscured
// positions by pitch. Leave a gap underneath each bridge.
const poles = [-27.8, -1.55, 24.6, 100.93, 127.57, corners[0], corners[3],
  197.19, 213.31, 229.58, 245.52, corners[4], corners[7],
  302.11, 317.3, 332.52, 347.58, 362.83, 378.1, 393.25, 408.35, 441.5, 456.1]
export const lights = poles.map(x => ({
  x, y: walkY(x), z: edgeZ(x) + 0.032, height: x < 155 ? 4.04 : 3.71,
}))
// Offset the downstream lanterns into the unpaved shoulder. Leave the
// short path to the bike trail and both sides of the fork unobstructed.
for (const x of [474.6, 494.9, 513.65, 534.48, 556.57, 579.08, 601.35]) {
  const z = edgeZ(x) - .91
  lights.push({ x, y: shelfY(x, z), z, height: 4.04 })
}

// Separated fixtures in a narrow strip. Index by the fragment's position
// along the river to evaluate a single small pool of light at night.
export function spillLight() {
  const row = new Float32Array(1024 * 4)
  for (const { x, y, z, height } of lights) {
    for (let i = Math.round(x) - 7; i <= Math.round(x) + 7; i++) {
      row.set([x, y + height - 0.36, z, 1], (i + 128) * 4)
    }
  }
  const map = new T.DataTexture(row, 1024, 1, T.RGBAFormat, T.FloatType)
  map.needsUpdate = true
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
  return { lit, night, set: n => { night.value = Number(n) } }
}
