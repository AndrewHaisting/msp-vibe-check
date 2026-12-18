// Integrate the unresolved ripples into a broad specular lobe.
// Use the measured crests and plumes for both near and aerial water.
vec3 distantWater(vec3 p, float shadow) {
  vec3 eye=normalize(cameraPosition-p);
  vec2 flow=vec2(.85,-.528);
  vec2 sheet=vec2(dot(p.xz,flow),dot(p.xz,vec2(-flow.y,flow.x)));
  vec3 chop=texture2D(ripple,(sheet-vec2(time*1.25,0.))/107.).rgb;
  vec3 swell=texture2D(ripple,(p.xz-time*.61*flow)/413.).rgb;
  vec3 normal=normalize(vec3(.074*(chop.r-.5),1.,.074*(chop.g-.5)));
  float specular=pow(max(0.,dot(reflect(-toSun,normal),eye)),260.);
  float grazing=pow(1.-clamp(eye.y,0.,1.),4.);
  vec3 channel=vec3(.043,.061,.055) * (.76+.27*swell.b+.13*chop.b);
  vec3 reflection=vec3(.215,.292,.372)+vec3(.275,.091,.012)*max(0.,dot(-eye,toSun));
  vec3 day=mix(channel,reflection,.085+.84*grazing);
  day+=vec3(1.,.77,.38)*specular*3.;
  day*=.44+.56*shadow;
  vec3 color=mix(day,vec3(.0023,.006,.014)*(.78+grazing),night);

  return color;
}
