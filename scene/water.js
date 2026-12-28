import { sunGLSL } from './environment/sun.js'
import cityDepth from './environment/city-depth.glsl'
import { mapShader } from './environment/earth.js'
import upstream from './falls.glsl'
import { shadeGLSL } from './environment/woodland-shade.js'
import { whitewater, spray } from './river/rapids.js'
import { compact } from './quality.js'
import * as T from 'three'
import { pools } from './river/pools.js'
import { reflection } from './reflection.js'
import { waveMap, banks, flecks } from './current.js'
import { gust } from './environment/wind.js'
import { toSun } from './environment/sky.js'

const surface = `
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
  `
  uniform sampler2D image,rangeMap,ripple,crossSection;
  uniform mat4 reflectedClip;
  uniform vec3 poolLevels;
  uniform sampler2D otherImage,otherRange;
  uniform vec3 toSun;
  uniform sampler2D drift;
  uniform vec4 spans[4];
  uniform vec2 sizes[4];
  uniform float maxRise,time,night;
  uniform vec2 frustumScale;
  varying vec4 worldPosition;
  #include <common>
  #include <packing>
  #include <bsdfs>
  #include <lights_pars_begin>
  #include <shadowmap_pars_fragment>
  #include <shadowmask_pars_fragment>

  ${sunGLSL}
  ${shadeGLSL}
  ${mapShader}
  ${cityDepth}
  ${upstream}
  ${whitewater}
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

  vec2 waves(vec2 p, float footprint, out float rough, out float bank, out float coverage){
    vec4 limits=texture2D(crossSection,vec2((p.x+312.)/512.,.5));
    vec2 d=vec2(p.y-limits.r,limits.g-p.y);
    float shoreRise=mix(limits.b,limits.a,smoothstep(-35.,35.,d.x-d.y));
    bank=max(0.,min(d.x,d.y));
    bank=mix(bank,55.,smoothstep(190.,390.,length(p)));
    float water=smoothstep(0.,28.,bank);
    vec2 current=vec2(.45,-.067);
    vec2 q=p-time*current;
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
    coverage=0.;
    if(night<.5 && footprint<.122){
      vec2 uv1=(q-shear*clock.x)/5.54;
      vec2 uv2=(q-shear*clock.y)/5.54+vec2(.38,.291);
      float lod=max(0.,log2(71.*footprint));
      vec2 cover=vec2(textureLod(drift,uv1,lod).r,textureLod(drift,uv2,lod).r);
      float trail=smoothstep(-.62,.67,field.y*.6+swirls.y*.55-slick.y*.28);
      coverage=min(1.,dot(cover,weights))*(.19+.81*trail)*(1.-smoothstep(.026,.122,footprint));
    }
    vec2 longWave=packet(q,shear,clock,weights,vec2(.94,-.34),31.7,1.51,footprint);
    vec2 crossWave=packet(q,shear,clock,weights,vec2(-.34,-.940),12.3,.82,footprint);
    vec2 shortWave=packet(q,shear,clock,weights,vec2(.88,-.475),4.36,.45,footprint);
    #ifdef LIGHT_RIPPLES
    vec2 capillary=.67*vec2(-shortWave.y,shortWave.x);
    #else
    vec2 capillary=packet(q,shear,clock,weights,vec2(.969,-.247),1.465,.237,footprint);
    #endif
    vec2 slope=(longWave*.007+crossWave*.009)*energy;
    slope+=(shortWave*.022+capillary*.027)*wind;
    vec4 unresolved=smoothstep(.078,.46,footprint/vec4(1.58,.615,.218,.073));
    vec4 sigma=vec4(.007*energy,.009*energy,.022*wind,.027*wind);
    rough=sqrt(dot(sigma*sigma,unresolved)+.000012+.000014*wind);
    return slope*1.080;
  }
  vec2 project(vec4 clip){
    return vec2(.5)+.5*clip.xy/max(.0001,clip.w);
  }
  vec3 gloss(sampler2D image, sampler2D rangeMap, vec2 anchor, vec2 farUV,
             float spread, float sine, float depth, float elevation){
    float range=textureLod(rangeMap,anchor,0.).r;
    float damp=clamp(range*maxRise*depth/max(.25,cameraPosition.y-elevation),0.,1.);
    vec2 at=mix(anchor,farUV,damp);
    float span=min(.62*sine,.67*spread)*damp;
    vec2 smear=vec2(.0,frustumScale.y*span);
    float lod=clamp(log2(.01+float(textureSize(image,0).y)*length(smear)*0.33),.65,5.1);
    #ifdef LIGHT_RIPPLES
    lod+=.34;
    vec3 mirror=.42*textureLod(image,at,lod).rgb;
    mirror+=.29*(textureLod(image,at+smear*.91,lod).rgb+textureLod(image,at-smear*.91,lod).rgb);
    #else
    vec3 mirror=.26*textureLod(image,at,lod).rgb;
    mirror+=.22*(textureLod(image,at+smear*.55,lod).rgb+textureLod(image,at-smear*.55,lod).rgb);
    mirror+=.115*(textureLod(image,at+smear*1.22,lod).rgb+textureLod(image,at-smear*1.22,lod).rgb);
    mirror+=.035*(textureLod(image,at+smear*2.02,lod).rgb+textureLod(image,at-smear*2.02,lod).rgb);
    #endif
    return mirror;
  }
  vec3 reflectionAt(vec3 p, float footprint, float sun){
    vec3 towardEye=cameraPosition-p;
    float dist=length(towardEye);
    vec3 eye=towardEye/dist;
    float rough,bank,coverage;
    vec2 slope=waves(p.xz,footprint,rough,bank,coverage);
    vec3 n=normalize(vec3(slope.x,1.,slope.y));
    vec3 ray=reflect(-eye,n);
    ray.y=abs(ray.y);
    vec4 foot=reflectedClip*vec4(-towardEye.x,towardEye.y,-towardEye.z,0.);
    vec2 anchor=project(foot);
    vec2 farUV=project(reflectedClip*vec4(ray,0.));
    float spread=night>.5 ? rough : sqrt(rough*rough+.000128);
    float blend=0.;
    if(poolLevels.z>0.) blend=poolLevels.z*smoothstep(.34,.66,(p.y-poolLevels.x)/(poolLevels.y-poolLevels.x));
    vec3 mirror=vec3(0.);
    if(blend<1.) mirror=gloss(image,rangeMap,anchor,farUV,spread,eye.y,foot.w,poolLevels.x);
    if(blend>0.) mirror=mix(mirror,gloss(otherImage,otherRange,anchor,farUV,spread,eye.y,foot.w,poolLevels.y),blend);
    float spanX=abs((p.x-60.73-p.z*.00455));
    float shade=(atan((spanX+21.8)*.103)-atan((spanX-21.8)*.103))*.3183*(1.-smoothstep(150.,285.,abs(p.z-75.)));
    float cloud=texture2D(ripple,(p.xz-vec2(.45,-.067)*time)/361.).a;
    float s=clamp(.22+.45*cloud+.17*smoothstep(4.,80.,bank),0.,1.);
    float shallow=1.-smoothstep(.25,4.8,bank);
    vec3 sediment=mix(vec3(.086,.046,.012),vec3(.051,.024,.009),s);
    sediment+=vec3(.034,.011,.002)*shallow;
    float incidence=clamp(dot(n,toSun)/toSun.y,.45,1.55);
    float diffuse=mix(1.1,.69,smoothstep(.06,.92,shade));
    vec3 scattered=diffuse*sun*sediment*incidence+vec3(.012,.013,.014)*(1.-shade);
    scattered=mix(scattered,vec3(.0014,.0025,.0047)*(1.-shade),night);
    vec3 reflected=mirror*mix(vec3(.716,.878,.998),vec3(.78,.84,.88),night);
    float facing=clamp(dot(eye,n),0.,1.);
    float fresnel=.0203+.9797*pow(1.-facing,5.);
    fresnel*=1.-.18*smoothstep(.9,1.,fresnel);
    vec3 water=mix(scattered,reflected,fresnel);
    vec3 speck=vec3(.279,.239,.161)*(.04+sun*incidence);
    return mix(water,speck,coverage);
  }

  void main(){
    vec3 p=worldPosition.xyz;
    vec3 hy=dFdy(p);
    float dist=length(cameraPosition-p);
    float footprint=min(pow(length(hy),0.82)*pow(length(dFdx(p)),0.18), .256+dist*.00062);
    float sun=getShadowMask()*(.19+.81*visibility(p.xz).g);
    float structure=.12+.88*pathSun(p,vec3(0.,1.,0.));
    float deck=1.;
    for(int i=0; i<4; i++) {
      vec2 q=p.xz-spans[i].xy+toSun.xz*(sizes[i].y-p.y)/toSun.y;
      float side=abs(dot(q,spans[i].zw));
      float occlusion=(1.-smoothstep(sizes[i].x-1.,sizes[i].x+1.,side))
        *(1.-smoothstep(160.,235.,length(q)));
      deck*=1.-.88*occlusion;
    }
    sun*=min(deck,structure);
    float aerial=smoothstep(98.,215.,max(dist*.115,cameraPosition.y));
    vec3 color=vec3(0.);
    if(aerial<1.) {
      #ifdef LIGHT_RIPPLES
      color=reflectionAt(p,footprint,sun);
      #else
      vec3 delta=hy*0.265;
      vec3 left=reflectionAt(p-delta,footprint,sun);
      vec3 right=reflectionAt(p+delta,footprint,sun);
      color=.5*(left+right);
      #endif
    }
    if(aerial>0.) {
      sun*=mix(1.,cityLight(p),.74*aerial);
      color=mix(color,distantWater(p,sun),aerial);
    }
    color=rapids(color,p.xz,footprint,sun,p.y);
    if(aerial>0.) color=mix(color,aerialPerspective(color,p-cameraPosition),aerial);
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

export function river(scene, renderer, night, time, shadows) {
  const { uniforms, paint } = reflection(renderer, time, night)
  const spans = Array.from({ length: 4 }, () => new T.Vector4())
  const sizes = spans.map(() => new T.Vector2())
  const crossings = scene.userData.spans
  const water = new T.Mesh(
    pools(),
    new T.ShaderMaterial({
      vertexShader: surface,
      fragmentShader: shading,
      defines: compact ? { LIGHT_RIPPLES: 1 } : {},
      uniforms: {
        ...T.UniformsUtils.clone(T.UniformsLib.lights),
        ...uniforms,
        ...shadows.uniforms,
        ...scene.userData.sun,
        woodlandShade: { value: scene.userData.woodlandShade },
        spans: { value: spans },
        sizes: { value: sizes },
        time,
        night,
        toSun: { value: toSun },
        ripple: { value: waveMap },
        crossSection: { value: banks() },
        drift: { value: flecks() },
      },
      lights: true,
    }),
  )
  water.receiveShadow = true
  water.renderOrder = 1
  scene.add(water)
  spray(scene, night, time)
  return function reflect(root, c, refresh) {
    if (!water.visible || !water.layers.test(c.layers)) return
    for (const b of crossings) b.distance = (b.x - c.position.x) ** 2 + (b.z - c.position.z) ** 2
    crossings.sort((a, b) => a.distance - b.distance)
    for (let i = 0; i < spans.length; i++) {
      const b = crossings[i]
      if (!b) {
        sizes[i].set(-1, 0)
        continue
      }
      spans[i].set(b.x, b.z, b.dz, -b.dx)
      sizes[i].set(b.width * 0.5, b.height)
    }
    if (c.position.y < 215) paint(root, c, water, refresh)
  }
}
