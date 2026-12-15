import { finishMaterial } from './finishes.js'

// The main cables are wrapped. The helical galvanised strands are only
// exposed on the paired droppers. Filter the fine turns away at a distance.
export function jacket(m, night) {
  return finishMaterial(m.rail, 0x78aba9, {
    scale: 1.44,
    strength: 0.156,
    metalness: 0.145,
    roughness: 0.466,
    pipe: true,
    uniforms: { isDark: night },
    coating: `
    vec3 p=stationP;
    vec3 grain=texture2D(map,vMapUv).rgb;
    vec3 streak=texture2D(map,vMapUv.yx*vec2(2.1,.423)+.31).rgb;
    float t=p.z-74.38;
    float u=clamp(t,-95.13,95.13);
    // Integral of the main cable tangent, continued along the back spans.
    float s=u*(1.+u*u*(.00000438-u*u*.0000000000173))+(t-u)*1.206;
    float turn=s/.0514;
    float width=max(.004,fwidth(turn));
    float seam=1.-smoothstep(.004,width*.58+.058,abs(fract(turn)-.5));
    float band=1.-smoothstep(.01,width*.039+.031,abs(fract(turn*.07143)-.5));
    float coat=1.-.215*seam*(1.-smoothstep(.18,.63,width))-.191*band*(1.-smoothstep(1.,7.,width));
    float up=1.-smoothstep(94.,96.,abs(t));
    float space=mix(7.43,7.62,up);
    float clampZ=mod(p.z+21.+space*.5,space)-space*.5;
    float mate=1.-smoothstep(.29,.624,abs(clampZ));
    float dirt=.81+grain.b*.565+streak.g*.24;
    diffuseColor.rgb*=coat*dirt*(1.-mate*.25);
  `,
    shading: `
    vec3 n=inverseTransformDirection(normal,viewMatrix);
    float side=sign(p.x);
    float light=length(vec2(clampZ*.798,1.17-.71*n.x*side-.46*n.y));
    float lens=exp(-3.51*light);
    float pool=exp(-.79*abs(clampZ))*(.32+.66*max(.0,n.y));
    float outer=smoothstep(18.,20.,abs(p.x));
    vec3 city=vec3(.17,.085,.043)*exp(-.18*abs(p.y-13.))*(.52-.46*n.y);
    vec3 cap=vec3(.36,.23,.146)*exp(-.061*abs(95.-abs(t)));
    vec3 reflected=vec3(.8,.937,1.17)*(lens*4.9+.64*pool);
    outgoingLight+=diffuseColor.rgb*isDark*(outer*reflected+city+cap);
  `,
  })
}
export function galvanised(m, night) {
  return finishMaterial(m.girder, 0x8c9596, {
    scale: 0.66,
    metalness: 0.57,
    strength: 0.22,
    roughness: 0.38,
    uniforms: { isDark: night },
    coating: `
      vec3 p=stationP;
      float t=(p.y+p.z*1.18+p.x*1.04)*91.;
      float grain=texture2D(map,vMapUv).g;
      float twist=sin(t*6.283)*(1.-smoothstep(.04,.47,fwidth(t)));
      diffuseColor.rgb*=(.593+1.27*grain)*(1.+twist*.29);
    `,
    shading: `
      vec3 n=inverseTransformDirection(normal,viewMatrix);
      float up=max(.0,n.y);
      float crown=pow(max(.0,dot(n,normalize(vec3(.38,.835,.393)))),52.);
      float away=abs(p.z-74.38);
      float top=exp(-.79*abs(15.74+.002564*away*away-p.y));
      float rim=1.-pow(abs(dot(normal,normalize(vViewPosition))),.64);
      vec3 spill=vec3(.052,.048,.044)*rim+vec3(.043,.079,.095)*(.141+.91*up);
      spill+=top*(.59*up+.9*rim)*vec3(.041,.088,.127);
      outgoingLight+=vec3(.22,.169,.121)*crown*(1.-isDark);
      outgoingLight+=isDark*spill;
    `,
  })
}

export function banding(m, night) {
  return finishMaterial(m.girder, 0x689692, {
    scale: 0.51,
    roughness: 0.437,
    metalness: 0.28,
    strength: 0.33,
    uniforms: { isDark: night },
    coating: `
    vec3 p=stationP;
    float t=p.z-74.38;
    vec3 grain=texture2D(map,vMapUv).rgb;
    vec3 stain=texture2D(map,vMapUv.yx*vec2(2.1,.59)).rgb;
    float age=smoothstep(.493,.627,(grain.r-grain.b)*.8+.63*(stain.r-stain.b));
    float joint=1.-smoothstep(.0,.083,abs(abs(p.x)-21.31));
    float below=clamp(15.74+.002564*t*t-p.y,0.,.48);
    vec3 pigment=diffuseColor.rgb*(.64+1.06*grain.g+.74*stain.g);
    diffuseColor.rgb=mix(pigment,vec3(.036,.021,.014),age*.654);
    diffuseColor.rgb*=1.-joint*below;
  `,
    shading: `
    vec3 n=inverseTransformDirection(normal,viewMatrix);
    float up=max(.0,n.y);
    float tilt=max(.0,n.x*sign(p.x));
    float glint=pow(max(.0,abs(dot(normal,normalize(vViewPosition)))),.65);
    float warmth=.078*exp(-.19*abs(p.y-13.));
    vec3 fromLens=vec3(.77,.93,1.13)*(.081+.66*up+.96*tilt)*step(20.,abs(p.x));
    outgoingLight+=isDark*(diffuseColor.rgb*(fromLens+vec3(.98,.41,.22)*warmth)+vec3(.03,.052,.089)*(1.-glint));
  `,
  })
}
