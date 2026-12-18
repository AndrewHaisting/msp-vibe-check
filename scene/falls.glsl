// At grazing angles retain the live planar reflection. Above the span
// integrate the unresolved ripples into a broad specular lobe. The
// downstream pools use their own heights and cannot share that mirror.
float crest(vec2 p, vec2 a, vec2 b, float spread) {
  vec2 edge=b-a;
  vec2 delta=p-a-edge*clamp(dot(p-a,edge)/dot(edge,edge),0.,1.);
  return exp(-dot(delta,delta)/(spread*spread));
}

vec3 current(vec3 p, float shadow) {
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

  if (p.x>285. && p.x<1490.) {
    vec2 q=p.xz;
    vec2 ledge=vec2(577.6,-208.);
    vec2 endLip=vec2(646.7,-97.1);
    vec2 lip=q-ledge;
    float station=dot(lip,vec2(.528,.85));
    float down=dot(lip,flow);
    float slide=smoothstep(-2.,2.,down)*(1.-smoothstep(36.,61.,down));
    slide*=smoothstep(-3.,3.,station)*(1.-smoothstep(125.,133.,station));
    float froth=texture2D(ripple,(sheet*vec2(.38,1.)-vec2(2.2*time,0.))/28.).b;
    float base=texture2D(ripple,(sheet-vec2(2.1*time,0.))/143.).a;
    vec2 wake=texture2D(ripple,(q-vec2(.87,-.47)*time)/179.).ba-.5;
    float streaks=texture2D(ripple,(sheet*vec2(.49,1.)+wake*3.-vec2(1.7*time,0.))/58.).a;
    float plume=exp(-abs(down-37.)/138.)*smoothstep(20.,34.,down);
    float spread=clamp((down-38.)*.55,0.,108.);
    float across=station+wake.y*min(spread,45.);
    plume*=smoothstep(-23.-spread,14.-spread,across)*(1.-smoothstep(111.,146.,across));
    plume*=1.-smoothstep(-16.,-4.,p.y);
    vec2 eddies=sheet*vec2(.64,1.)+wake*13.-vec2(time*.99,0.);
    float fringe=texture2D(ripple,eddies/54.).b;
    float pattern=streaks*.27+base*.31+fringe*.42;
    float lace=1.-smoothstep(.004,.032,abs(pattern-.535));
    float trails=smoothstep(.45,.62,texture2D(ripple,(sheet*vec2(.27,.87)+wake*19.-time*.31)/147.).b);
    float rush=slide*(.42+.31*froth+.14*chop.b+.12*base+.1*trails);
    rush+=.36*crest(q+wake*6.,ledge+flow*30.,endLip+flow*30.,8.);
    rush+=plume*(.035+1.53*trails)*(.082*base+lace*(.63+.52*froth));
    rush+=.77*crest(q,vec2(1278.,-688.),vec2(1324.,-651.),8.);
    q+=wake*1.8;
    float foam=crest(q,vec2(637.,-92.),vec2(487.,-28.),1.85);
    foam+=crest(q,vec2(487.,-28.),vec2(341.,-4.),1.85);
    foam+=crest(q,vec2(341.,-4.),vec2(324.,-31.),1.85);
    foam+=crest(q,vec2(324.,-31.),vec2(393.,-120.),1.85);
    foam+=crest(q,vec2(393.,-120.),vec2(503.,-227.),1.85);
    foam+=crest(q,vec2(434.,-18.),vec2(393.,-120.),1.85);
    float white=clamp(rush+foam*(.13+.36*base+.21*froth+.41*streaks),0.,1.);
    white*=smoothstep(292.,320.,p.x);
    white*=.87+.26*base;
    color=mix(color,mix(vec3(.93,.89,.77),vec3(.026,.047,.09),night),white);
  }
  return aerialPerspective(color,p-cameraPosition);
}
