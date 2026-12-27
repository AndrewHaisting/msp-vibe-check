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

vec3 vergeColor(vec3 base,vec3 position,sampler2D grain){
  float proximity=1.-smoothstep(22.,94.,length(position-cameraPosition));
  if(proximity<=0.)return base;
  vec2 p=position.xz;
  float broad=texture2D(grain,p/328.).g-.5;
  float patchValue=texture2D(grain,p/92.).g-.5;
  vec2 tuft=texture2D(grain,p/15.).rg-.5;
  vec2 fine=texture2D(grain,mat2(.268,.118,-.21,.46)*p).rg-.5;
  float sun=smoothstep(-.2,.23,broad+.59*patchValue);
  vec3 turf=mix(vec3(.052,.079,.024),vec3(.177,.21,.068),sun);
  float dry=smoothstep(.14,.43,tuft.y+.44*patchValue+.34*fine.y);
  turf=mix(turf,vec3(.27,.213,.092),dry*.44);
  turf*=clamp(.95+.53*tuft.x+.56*tuft.y+.68*fine.x+1.02*fine.y,.17,1.86);
  turf*=mix(vec3(1.23,1.11,.82),vec3(.053,.084,.154),night);
  float green=smoothstep(-.016,.021,base.g-base.b)*smoothstep(-.034,.011,base.g-base.r);
  return mix(base,turf,proximity*mix(.38+.45*green,.42,night));
}
