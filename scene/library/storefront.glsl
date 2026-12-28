vec3 shopWindow(vec3 facing, vec3 eye, vec2 uv, vec3 daylight, float lamp) {
  vec3 dir = reflect(eye, facing);
  float toward = clamp(abs(dot(facing, eye)),.18,1.);
  vec2 stepUV = vec2(dot(eye.xz, vec2(facing.z, -facing.x)), eye.y) / toward;
  vec2 back = uv + stepUV * .69;
  vec2 mid = uv + stepUV * .29;
  float room = abs(fract(back.x * 4. + .13) - .5);
  float rails = abs(fract(back.y * 7. + .2) - .5);
  float slots = smoothstep(.11,.15,rails) * smoothstep(.07,.13,room);
  float lamps = length(vec2(room*.287, back.y-.81));
  float table = smoothstep(.012,.02,abs(mid.y-.28));
  float intensity = clamp(.35+lamp*1.43,.38,1.);
  vec3 inside = vec3(.108,.048,.016)*(.67+.33*slots)*intensity;
  inside *= .27+.72*smoothstep(.05,.44,back.y);
  inside += vec3(1.,.55,.24) * intensity * (1. - smoothstep(.021,.04,lamps)) * smoothstep(.14,.51,uv.y);
  inside += vec3(.11,.048,.019) * (1.-table) * smoothstep(.17,.43,room);
  inside *= .77+.23*step(.12,fract(mid.x*3.));
  vec3 reflected = site + dir * (8.6/toward);
  float volume = 1.-visibility(reflected.xz).r;
  vec2 n = texture2D(noiseMap, reflected.xy*.172+reflected.zy*.091).rb;
  float leafy = smoothstep(.075,.56,volume+.33*(n.r-.5))*smoothstep(2.,8.,reflected.y);
  vec3 environment = mix(daylight, vec3(.065,.119,.042)*(.53+.94*n.g), leafy);
  float fresnel = .169+.67*pow(1.-toward,2.);
  float distant = smoothstep(.018,.11,fwidth(uv.x)+fwidth(uv.y));
  vec3 interior = mix(inside, vec3(.102,.055,.023)*intensity, distant);
  return (1.-fresnel)*interior*mix(.22,2.64,night) + fresnel*environment*mix(1.46,.11,night);
}
