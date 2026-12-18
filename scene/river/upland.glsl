// Resolve the same survey, road lights and afternoon shadows as the
// sphere and the district facades. Use the bank shader at the waterline.
vec3 plateau(vec3 p, vec3 n, float shade) {
  vec2 en=eastNorth(p.xz-column);
  vec2 uv=surveyUV(en,length(en));
  vec3 base=surfaceColor(periodic(meridian,uv));
  float lamp=night>.5?periodic(lamps,uv).r:0.;
  vec4 lines=texture2D(streetMap,streetPosition(p.xz)*.5+.5);
  float range=length(p.xz-column);
  float detail=1.-smoothstep(1520.,2980.,range);
  float area=clamp(lines.a,0.,1.);
  float value=lines.r/max(.00001,area);
  float grain=clamp(.84+.62*base.g,.79,1.14);
  vec3 asphalt=vec3(1.,.968,.942)*value*value*grain;
  base=mix(base,asphalt,area*.82*detail);
  base=mix(base,vec3(.85,.441,.057),lines.g*detail);
  float spill=lamp*(.17+.04*area)+.205*lines.b;
  float strength=mix(lamp,spill,detail);
  vec3 color=groundLight(base,strength,mix(toSun.y,-.285,night));
  float light=clamp(.43+1.34*dot(n,toSun),.32,1.4);
  float shadow=.33+.67*min(cityLight(p),shade);
  float rim=1.-smoothstep(2250.,3650.,length(p.xz));
  float cliff=1.-smoothstep(.22,.78,abs(n.y));
  color=mix(color,vec3(.118,.088,.073)*(1.-.94*night),cliff*.87);
  color*=mix(1.,light*shadow,(1.-night)*rim);
  return aerialPerspective(color,p-cameraPosition);
}
