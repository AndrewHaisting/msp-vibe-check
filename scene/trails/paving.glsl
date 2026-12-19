varying vec3 site;
varying vec4 section;
uniform sampler2D aggregate, grit;
uniform float night;

float band(float distanceToLine, float halfWidth, float aa) {
  return 1. - smoothstep(halfWidth-aa, halfWidth+aa, abs(distanceToLine));
}

void main() {
  float d = abs(section.x), s = section.y, edge = section.z - d;
  float kind = section.w;
  vec2 aa = max(vec2(.001),fwidth(section.xy)*.68);
  vec2 noise = texture2D(grit, site.xz*.038).ba-.5;
  vec2 dust = texture2D(grit, site.xz*.27).ba-.5;
  float pebble = texture2D(aggregate,site.xz*1.36).r;
  float close = 1.-smoothstep(.015,.21,length(aa));
  float textureGain = .99+.33*noise.x+.35*dust.y+clamp(pebble*2.2-.42,-.28,.43);
  float worn = clamp(.82-.39*dust.x-.69*noise.y+.23*(pebble-.32),.24,1.);
  float seam = abs(fract(s/3.048)-.5)*3.048;
  float paint = 0.;
  vec3 yellow = vec3(.81,.482,.037);
  vec3 pale = vec3(.78,.74,.63);
  vec3 base = vec3(.119,.114,.111);
  vec3 coating = yellow;
  float curb = 0.;
  if (kind < 2.5) {
    // Local street, two-way arterial or a street with paired bike lanes.
    float shoulder = kind>1.5 ? 1.86 : .44;
    float track = d - (section.z - shoulder)*.5;
    float wear = smoothstep(.17,.52,abs(abs(track)-.81));
    base *= mix(.82,1.02,wear);
    curb = band(edge,.285,aa.x);
    if (kind>.5) {
      paint = band(d-.103,.054,aa.x);
      float white = band(edge-shoulder,.068,aa.x);
      coating = mix(yellow,pale,step(.6,d));
      paint = max(paint,white);
    }
  } else if (kind < 4.5) {
    // Asphalt. Two-way trails get a broken line. Keep it clear of
    // corners where the ground offsets are less than a brush width.
    base = vec3(.094,.091,.09);
    base *= .9+.13*smoothstep(.08,.57,abs(d-section.z*.51));
    base *= .87+.13*smoothstep(.014,.22,edge+.095*dust.x);
    if (kind>3.5) {
      float dash = band(seam,.46,aa.y);
      paint = band(d,.042,aa.x)*dash;
    }
  } else if (kind < 5.5) {
    base = vec3(.386,.348,.28);
    float joint = band(abs(fract(s/1.54)-.5)*1.54,.009,aa.y);
    base *= (1.-.51*joint*close)*(.91+.09*smoothstep(.005,.047,edge));
    base *= 1.+.06*sin(floor(s/1.54+.5)*73.17)*close;
  } else if (kind < 6.5) {
    paint = band(abs(fract(s/.89)-.5)*.89,.216,aa.y);
    coating = pale;
  } else if (kind < 7.5) {
    base = vec3(.244,.174,.103)*(.81+pebble);
  } else {
    float plank = fract(s/.17);
    base = vec3(.282,.19,.129)*(.86+.17*sin(floor(s/.17)*53.)*close);
    base *= 1.-.72*band(plank-.5,.021,aa.y/.17)*close;
  }
  float detail = 1.-smoothstep(.08,.34,aa.x);
  base = mix(base,vec3(.33,.312,.271),curb);
  base = mix(base,coating,worn*paint*detail);
  vec2 shade = visibility(site.xz+noise*2.);
  vec3 light = mix(vec3(.29,.354,.429),vec3(1.47,1.251,1.01),pow(shade.x*shade.y,.65));
  vec3 dusk = vec3(.046,.074,.143)*(.52+.48*shade.x);
  vec3 color = base * textureGain * mix(light,dusk,night);
  float dist = distance(cameraPosition, site);
  float fog = 1.-exp(-density*density*dist*dist);
  gl_FragColor = vec4(mix(color, mix(vec3(.476,.621,.712),vec3(.012,.026,.066),night),fog),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
