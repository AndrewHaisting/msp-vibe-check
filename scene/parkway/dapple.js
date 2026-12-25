import * as T from 'three'
import { toSun } from '../sky.js'
import { gust } from '../wind.js'

// Project along the evening sun onto a plane parallel to the local
// river surface. Shear into the narrow strip occupied by the trees.
const project = `
  uniform vec3 sunDirection;
  vec2 shadowPlane(vec3 p){
    vec2 point=p.xz-(p.y-2.5)*sunDirection.xz/sunDirection.y;
    return vec2(point.x, point.y+point.x*.203);
  }
  vec2 sheetUV(vec2 plane){
    return (plane-vec2(78.,147.))/vec2(268.,42.);
  }
`

const shade = `
  #include <lights_fragment_end>
  vec3 atPath=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
  vec2 plane=shadowPlane(atPath);
  vec2 uvSheet=sheetUV(plane);
  vec2 dx=dFdx(uvSheet),dy=dFdy(uvSheet);
  if(dusk<.5 && all(lessThan(abs(uvSheet-.5),vec2(.499)))){
    float pulse=windAt(atPath.xz,windTime);
    float wave=dot(atPath.xz,vec2(.94,-.35));
    float drift=sin(windTime*1.69-wave*.38);
    vec2 flutter=sin(windTime*4.6+plane*vec2(3.2,5.3)+plane.yx*vec2(2.1,-3.4));
    vec2 offset=pulse*(vec2(.126,-.02)*drift+.029*flutter);
    vec2 q=sheetUV(plane-offset);
    float cover=textureGrad(leafShadow,q,dx,dy).r;
    float veil=textureLod(leafShadow,q,2.35).r;
    float occlusion=.81*cover+.19*veil;
    reflectedLight.directDiffuse*=1.-.96*occlusion;
    reflectedLight.directSpecular*=1.-occlusion;
    reflectedLight.indirectDiffuse*=1.-.20*veil;
  }
`

// The sun shadow for the entire river has texels wider than a leaf.
// Rasterize the local sprays once, into one channel with mipmaps. Tiny
// offsets carry wind through the shadow without rebuilding it each frame.
export function canopyLight(scene, renderer, time, night) {
  if (renderer.capabilities.maxTextureSize < 4096) return
  const map = new T.WebGLRenderTarget(4096, 1024, {
    format: T.RedFormat, depthBuffer: false, generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const sheet = new T.Scene()
  sheet.background = new T.Color(0)
  const opacity = new T.ShaderMaterial({
    side: T.DoubleSide, transparent: true, depthTest: false, depthWrite: false,
    forceSinglePass: true,
    uniforms: { atlas: { value: null }, sunDirection: { value: toSun } },
    vertexShader: project + `
      attribute vec2 cell;
      varying vec2 at;
      void main(){
        vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
        at=(cell+uv)*.25;
        gl_Position=vec4(sheetUV(shadowPlane(p))*2.-1.,0.,1.);
      }`,
    fragmentShader: `
      varying vec2 at;
      uniform sampler2D atlas;
      void main(){
        float alpha=texture2D(atlas,at,-1.15).a;
        gl_FragColor=vec4(1.,0.,0.,smoothstep(.18,.74,alpha)*.86);
      }`,
  })
  const receivers = new Set()
  scene.traverse(obj => {
    if (obj.userData.walkCanopy) {
      obj.castShadow = false
      opacity.uniforms.atlas.value = obj.material.map
      const copy = new T.InstancedMesh(obj.geometry, opacity, obj.count)
      copy.instanceMatrix = obj.instanceMatrix
      copy.frustumCulled = false
      sheet.add(copy)
    }
    if (obj.material?.userData.dappled) receivers.add(obj.material)
  })
  const projectLeaves = () => {
    if (renderer.getContext().isContextLost()) return
    const previous = renderer.getRenderTarget()
    try {
      renderer.setRenderTarget(map)
      renderer.render(sheet, lens)
    } finally {
      renderer.setRenderTarget(previous)
    }
  }
  projectLeaves()
  renderer.domElement.addEventListener('webglcontextrestored', projectLeaves)
  for (const material of receivers) {
    const previous = material.onBeforeCompile
    const key = material.customProgramCacheKey()
    material.onBeforeCompile = function (shader, renderer) {
      previous.call(this, shader, renderer)
      shader.uniforms.sunDirection = { value: toSun }
      shader.uniforms.leafShadow = { value: map.texture }
      shader.uniforms.windTime = time
      shader.uniforms.dusk = night
      shader.fragmentShader = gust + project + `
        uniform float windTime, dusk;
        uniform sampler2D leafShadow;
      ` + shader.fragmentShader.replace('#include <lights_fragment_end>', shade)
    }
    material.customProgramCacheKey = () => key + '|dapple'
  }
}
