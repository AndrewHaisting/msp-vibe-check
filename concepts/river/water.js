import * as T from 'three'
import { Water } from 'three/addons/objects/Water.js'
import { rand } from './model.js'
export function river(scene, night, time) {
  // The reflected image comes from the same camera mirrored in the water.
  // Cache the planar pass while the viewer is stationary. Ripples move every frame.
  const water = new Water(new T.PlaneGeometry(1950, 1950), {
    textureWidth: 1024,
    textureHeight: 576,
    clipBias: 0.002,
  })
  water.rotation.x = -Math.PI / 2
  const shader = water.material
  const noise = new T.DataTexture(
    Uint8Array.from({ length: 256 * 256 }, () => rand() * 255),
    256,
    256,
    T.RedFormat,
  )
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.minFilter = noise.magFilter = T.LinearFilter
  noise.needsUpdate = true
  Object.assign(shader.uniforms, { time, night, ripple: { value: noise } })
  shader.fragmentShader = `
    uniform sampler2D mirrorSampler,ripple;
    uniform float time,night;
    varying vec4 mirrorCoord,worldPosition;
    float waves(vec2 p) {
      vec2 q=p*vec2(.72,1.25);
      return texture2D(ripple,(q*2.3+vec2(-time*.7,time*.24))/256.).r*.47
        +texture2D(ripple,(q*5.4+vec2(-time*1.64,-time*.34))/256.).r*.27
        +texture2D(ripple,(q*12.5+vec2(-time*3.8,time*.8))/256.).r*.15
        +texture2D(ripple,(p*.42-time*.07)/256.).r*.11;
    }
    void main(){
      vec3 view=cameraPosition-worldPosition.xyz;
      float dist=length(view);
      vec2 p=worldPosition.xz;
      vec2 uv=mirrorCoord.xy/mirrorCoord.w;
      float w=waves(p)-.5;
      vec2 slope=vec2(waves(p+15.)-.5,w);
      float scale=.066+.128*exp(-dist*.038);
      uv+=slope*vec2(.46,1.)*scale;
      float smear=.0015+.0025*abs(w);
      vec3 mirror=texture2D(mirrorSampler,uv).rgb*.56
        +texture2D(mirrorSampler,uv+vec2(0.,smear)).rgb*.22
        +texture2D(mirrorSampler,uv-vec2(0.,smear)).rgb*.22;
      float fresnel=pow(1.-clamp(normalize(view).y-w*.15,0.,1.),3.);
      float shade=smoothstep(38.,41.,p.x)*(1.-smoothstep(78.,82.,p.x));
      vec3 river=mix(vec3(.027,.044,.039),vec3(.0008,.002,.004),night)*(1.-.88*shade);
      vec3 reflected=mirror*vec3(.74,.84,.85);
      gl_FragColor=vec4(mix(river,reflected,.27+.47*fresnel)*(1.+w*.38),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  const reflect = water.onBeforeRender
  let last = '',
    stamp = -100
  water.onBeforeRender = function (r, s, c) {
    const key = c.matrixWorld.elements.join() + c.projectionMatrix.elements.join() + night.value
    if (key === last && time.value - stamp < 0.5) return
    last = key
    stamp = time.value
    reflect.call(this, r, s, c)
  }
  scene.add(water)
}
