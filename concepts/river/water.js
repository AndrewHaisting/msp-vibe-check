import * as T from 'three'
import { reflection } from './reflection.js'
import { seedRandom } from './model.js'

const surface = /* glsl */ `
  varying vec4 worldPosition;
  #include <common>
  #include <shadowmap_pars_vertex>

  void main(){
    worldPosition=modelMatrix*vec4(position,1.);
    vec4 mvPosition=viewMatrix*worldPosition;
    gl_Position=projectionMatrix*mvPosition;
    #include <beginnormal_vertex>
    #include <defaultnormal_vertex>
    #include <shadowmap_vertex>
  }`

const shading = /* glsl */ `
  uniform sampler2D image,rangeMap,ripple;
  uniform mat4 reflectedClip;
  uniform float maxRise,time,night;
  uniform vec2 frustumScale;
  varying vec4 worldPosition;
  #include <common>
  #include <packing>
  #include <bsdfs>
  #include <lights_pars_begin>
  #include <shadowmap_pars_fragment>
  #include <shadowmask_pars_fragment>

  float waves(vec2 p){
    vec2 q=p*vec2(.72,1.25);
    return texture2D(ripple,(q*2.3+vec2(-time*.7,time*.24))/256.).r*.47
      +texture2D(ripple,(q*5.4+vec2(-time*1.64,-time*.34))/256.).r*.27
      +texture2D(ripple,(q*12.5+vec2(-time*3.8,time*.8))/256.).r*.15
      +texture2D(ripple,(p*.42-time*.07)/256.).r*.11;
  }
  vec2 project(vec4 clip){
    return vec2(.5)+.5*clip.xy/max(.0001,clip.w);
  }
  void main(){
    vec3 p=worldPosition.xyz;
    vec3 towardEye=cameraPosition-p;
    float dist=length(towardEye);
    vec3 eye=towardEye/dist;
    vec2 slope=vec2(waves(p.xz+15.),waves(p.xz))-.5;
    vec3 n=normalize(vec3(slope.x*.19,1.,slope.y*.19));
    vec3 ray=reflect(-eye,n);
    ray.y=abs(ray.y);
    vec4 foot=reflectedClip*worldPosition;
    vec2 anchor=project(foot);
    vec2 farUV=project(reflectedClip*vec4(ray,0.));
    float range=texture2D(rangeMap,anchor).r;
    float damp=clamp(range*maxRise*foot.w/cameraPosition.y,0.,1.);
    vec2 at=mix(anchor,farUV,damp);
    vec3 mirror=textureLod(image,at,.79).rgb;
    float fresnel=pow(1.-clamp(dot(eye,n),0.,1.),3.);
    float sun=getShadowMask();
    vec3 river=mix(vec3(.055,.039,.018),vec3(.0008,.002,.004),night)*(.41+.59*sun);
    vec3 reflected=mirror*vec3(.74,.84,.85);
    gl_FragColor=vec4(mix(river,reflected,.27+.47*fresnel)*(1.+slope.y*.38),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

export function river(scene, renderer, night, time) {
  const { uniforms, paint } = reflection(renderer, time, night)
  const random = seedRandom(831)
  const noise = new T.DataTexture(
    Uint8Array.from({ length: 256 * 256 }, () => random() * 255),
    256,
    256,
    T.RedFormat,
  )
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.minFilter = noise.magFilter = T.LinearFilter
  noise.needsUpdate = true
  const water = new T.Mesh(
    new T.PlaneGeometry(3072, 2450).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      vertexShader: surface,
      fragmentShader: shading,
      uniforms: {
        ...T.UniformsUtils.clone(T.UniformsLib.lights),
        ...uniforms,
        time,
        night,
        ripple: { value: noise },
      },
      lights: true,
    }),
  )
  water.onBeforeRender = paint
  water.receiveShadow = true
  water.renderOrder = 1
  scene.add(water)
}
