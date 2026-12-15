import * as T from 'three'
import { reflection } from './reflection.js'
import { spectrum, banks } from './current.js'
import { gust } from './wind.js'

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

const shading =
  gust +
  /* glsl */ `
  uniform sampler2D image,rangeMap,ripple,crossSection;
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

  // Move the same directional wave packet in four bands. Cross-fade
  // two locally advected patches before the velocity gradient stretches
  // either one very far. Their mid-channel phase never resets.
  vec2 packet(vec2 q, vec2 shear, vec2 clock, vec2 weights, vec2 direction,
              float span, float speed, float footprint){
    mat2 rotation=mat2(direction,vec2(-direction.y,direction.x));
    vec2 uv=(q*rotation-vec2(speed*time,0.))/span;
    vec2 delta=(shear*rotation)/span;
    float lod=max(0.,log2(174.*footprint/span));
    vec2 a=textureLod(ripple,uv-delta*clock.x,lod).rg;
    vec2 b=textureLod(ripple,uv-delta*clock.y+vec2(.19,.32),lod).rg;
    return rotation*((a*255.-128.)*weights.x+(b*255.-128.)*weights.y)/32.;
  }

  vec2 waves(vec2 p, float footprint, out float rough, out float bank){
    vec4 limits=texture2D(crossSection,vec2((p.x+312.)/512.,.5));
    vec2 d=vec2(p.y-limits.r,limits.g-p.y);
    float shoreRise=mix(limits.b,limits.a,smoothstep(-35.,35.,d.x-d.y));
    bank=max(0.,min(d.x,d.y));
    float water=smoothstep(0.,28.,bank);
    // Approximate summer flow in metres per second. Slow down and
    // turn tangent to the bank over the last few metres of water.
    vec2 current=vec2(.45,-.067);
    vec2 q=p-time*current;
    // Broad sweeps across the pool, plus long slicks dragged downstream.
    vec2 field=texture2D(ripple,p/816.).ba*8.-4.;
    vec2 swirls=texture2D(ripple,vec2(q.x,q.y+q.x*.128)*vec2(.0039,.0163)+field*.022).ba*8.-4.;
    vec2 slick=texture2D(ripple,p/315.+vec2(-.004,.0014)*time).ba*8.-4.;
    float flow=water*.322+.131+.034*field.y+.019*swirls.y;
    vec2 shear=flow*vec2(1.,mix(shoreRise,-.141,water))+field*.026-current;
    float gust=windAt(p,time);
    float fine=smoothstep(-.44,1.51,slick.x*.22+swirls.x*.46+field.y*.42+gust*.97);
    float wind=(.06+1.06*fine)*(.42+.58*smoothstep(.7,17.,bank));
    float energy=.43+.24*gust+.43*fine;
    float phase=.164*time+.116*field.x;
    vec2 clock=fract(vec2(phase,phase+.5));
    vec2 weights=normalize(.5-.5*cos(clock*6.283185));
    clock=(clock-.5)/.164;
    q+=.114*field+.012*swirls;
    vec2 longWave=packet(q,shear,clock,weights,vec2(.94,-.34),31.7,1.51,footprint);
    vec2 crossWave=packet(q,shear,clock,weights,vec2(-.34,-.940),12.3,.82,footprint);
    vec2 shortWave=packet(q,shear,clock,weights,vec2(.88,-.475),4.36,.45,footprint);
    vec2 capillary=packet(q,shear,clock,weights,vec2(.969,-.247),1.465,.237,footprint);
    vec2 slope=(longWave*.007+crossWave*.009)*energy;
    slope+=(shortWave*.022+capillary*.027)*wind;
    // Transfer variance from individual normals to roughness as each
    // wavelength drops below screen resolution.
    vec4 unresolved=smoothstep(.078,.46,footprint/vec4(1.58,.615,.218,.073));
    vec4 sigma=vec4(.007*energy,.009*energy,.022*wind,.027*wind);
    rough=sqrt(dot(sigma*sigma,unresolved)+.000012+.000014*wind);
    return slope*1.080;
  }
  vec2 project(vec4 clip){
    return vec2(.5)+.5*clip.xy/max(.0001,clip.w);
  }
  vec3 reflectionAt(vec3 p, float footprint, float sun){
    vec3 towardEye=cameraPosition-p;
    float dist=length(towardEye);
    vec3 eye=towardEye/dist;
    float rough,bank;
    vec2 slope=waves(p.xz,footprint,rough,bank);
    vec3 n=normalize(vec3(slope.x,1.,slope.y));
    vec3 ray=reflect(-eye,n);
    ray.y=abs(ray.y);
    vec4 foot=reflectedClip*vec4(p,1.);
    vec2 anchor=project(foot);
    vec2 farUV=project(reflectedClip*vec4(ray,0.));
    float range=texture2D(rangeMap,anchor).r;
    float damp=clamp(range*maxRise*foot.w/cameraPosition.y,0.,1.);
    vec2 at=mix(anchor,farUV,damp);
    // Short unresolved crests widen the specular lobe. At a low eye
    // angle it is much narrower across the channel than up and down.
    float span=min(.62*eye.y,rough*0.67)*damp;
    vec2 smear=vec2(.0,frustumScale.y*span);
    float lod=clamp(log2(.01+float(textureSize(image,0).y)*length(smear)*0.33),.65,5.1);
    vec3 mirror=.26*textureLod(image,at,lod).rgb;
    mirror+=.22*(textureLod(image,at+smear*.55,lod).rgb+textureLod(image,at-smear*.55,lod).rgb);
    mirror+=.115*(textureLod(image,at+smear*1.22,lod).rgb+textureLod(image,at-smear*1.22,lod).rgb);
    mirror+=.035*(textureLod(image,at+smear*2.02,lod).rgb+textureLod(image,at-smear*2.02,lod).rgb);
    // The deck masks diffuse sky, the directional shadow masks the sun.
    float spanX=abs((p.x-60.73-p.z*.00455));
    float shade=(atan((spanX+21.8)*.103)-atan((spanX-21.8)*.103))*.3183;
    float cloud=texture2D(ripple,(p.xz-vec2(.45,-.067)*time)/361.).a;
    float s=clamp(.22+.45*cloud+.17*smoothstep(4.,80.,bank),0.,1.);
    float shallow=1.-smoothstep(.25,4.8,bank);
    vec3 sediment=mix(vec3(.081,.051,.015),vec3(.046,.029,.013),s);
    sediment+=vec3(.034,.011,.002)*shallow;
    vec3 scattered=1.17*sun*sediment+vec3(.012,.013,.014)*(1.-shade);
    scattered=mix(scattered,vec3(.0014,.0025,.0047)*(1.-shade),night);
    vec3 reflected=mirror*vec3(.78,.84,.88);
    float facing=clamp(dot(eye,n),0.,1.);
    float fresnel=.0203+.9797*pow(1.-facing,5.);
    fresnel*=1.-.18*smoothstep(.9,1.,fresnel);
    return mix(scattered,reflected,fresnel);
  }

  void main(){
    vec3 p=worldPosition.xyz;
    // A grazing ray spans a long patch of water from top to bottom
    // of a pixel. Sample each half before averaging the reflected light.
    vec3 hy=dFdy(p);
    float dist=length(cameraPosition-p);
    float footprint=min(pow(length(hy),0.82)*pow(length(dFdx(p)),0.18), .256+dist*.00062);
    float sun=getShadowMask();
    vec3 delta=hy*0.265;
    vec3 left=reflectionAt(p-delta,footprint,sun);
    vec3 right=reflectionAt(p+delta,footprint,sun);
    gl_FragColor=vec4(.5*(left+right),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

export function river(scene, renderer, night, time) {
  const { uniforms, paint } = reflection(renderer, time, night)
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
        ripple: { value: spectrum() },
        crossSection: { value: banks() },
      },
      lights: true,
    }),
  )
  water.onBeforeRender = paint
  water.receiveShadow = true
  water.renderOrder = 1
  scene.add(water)
}
