import { weather } from './enamel.js'

const sheetGLSL = `
vec4 sheetLines(float at, float first, float pitch, out float cell, out vec2 rolls){
  float w=max(1.,fwidth(at)), c=(at-first)/pitch, delta=(c-floor(c+.5))*pitch, edge=abs(delta);
  cell=floor(c);
  float turn=6.28318*c, near=1.-smoothstep(6.,40.,w);
  rolls=vec2(sin(turn*.5),cos(turn*2.+.41)+.6*sin(turn*3.4))*near;
  return vec4(clamp(.83+.5*w-edge,0.,1.)*min(1.,1.33/w),exp(-.086*edge),-sign(delta)*.121*exp(-.35*edge)*(1.-smoothstep(1.,6.,w)),sin(turn)*near);
}
vec3 sheetRun(vec2 px, vec2 bolt, float slope, float reach, float dark, float seed){
  float dy=bolt.y-px.y, w=max(1.,fwidth(px.x));
  if(dy<-8.||dy>reach)return vec3(0.);
  float t=max(0.,dy/reach), tail=(.74+dice(vec2(seed,3.))*1.23)*(1.-.35*t)+.4*w;
  float dx=(px.x-bolt.x+dy*slope-sin(.19*dy)*.34)/tail;
  float channel=dy>0.?exp(-.57*dx*dx)*pow(1.-t,1.7)/(1.+.3*w):0.;
  vec2 away=px-bolt;
  float d2=dot(away,away), foot=exp(-d2/23.);
  float spot=.89*foot+(.4+.6*dice(vec2(seed,7.)))*channel*1.17;
  return vec3(min(.79,1.19*dark*spot),spot,1.-smoothstep(1.2,1.8+w,sqrt(d2)));
}
void porcelain(vec2 at){
  vec2 px=at*100., rollU, rollV;
  float i, j;
  vec4 u=sheetLines(px.x,-2.,300.,i,rollU), v=sheetLines(px.y,-35.,116.5,j,rollV);
  vec2 cell=vec2(i,j);
  float wear=dice(cell+4.)*.164, grain=dice(cell+9.)*.073, bow=.87*(.014+.013*dice(cell+13.));
  float fine=(haze2(px*.9)-.5)*(1.-smoothstep(.5,3.,fwidth(px.x)));
  float dirt=max(u.y,v.y), gap=max(u.x,v.x);
  float clean=(1.-wear-.305*dirt)*(1.-.64*gap)+.048*fine;
  float rough=.529+grain+.21*gap+.073*dirt+.04*fine;
  vec2 tip=(vec2(dice(cell+21.),dice(cell+27.))-.5)*.045;
  vec2 bend=tip+bow*vec2(u.w+.38*rollU.y*rollV.x,v.w+.36*rollV.y*rollU.x);
  vec2 slot=vec2(floor((px.x+77.)/150.),ceil((px.y+39.6)/116.5)), bolt=vec2(slot.x*150.-2.,slot.y*116.5-39.6);
  float seed=dice(slot);
  vec3 run=sheetRun(px,bolt,SLOPE,17.+42.*seed,.26+.37*dice(slot+5.),seed*40.);
  for(int row=0;row<2;row++){
    float count=row==0?14.:8., top=row==0?-121.:-300., k=clamp(floor(px.x/64.+count*.5),0.,count-1.);
    float s=dice(vec2(k,top));
    run=max(run,sheetRun(px,vec2((k-(count-1.)*.5)*64.,top),SLOPE,24.+21.*s,.45+.33*dice(vec2(k,top+1.)),s*40.));
  }
  clean*=(1.-run.x)*(1.-.59*run.z);
  diffuseColor.rgb*=mix(vec3(.86,.78,.74),vec3(1.),clean)*clean*1.078;
  roughnessFactor=clamp(rough+.125*run.y,.2,1.);
  dent=1.045*(vec2(u.z,v.z)+bend+.008*fine);
}`

export function sheets(tilt, centerY) {
  const c = Math.cos(tilt), s = Math.sin(tilt), helpers = sheetGLSL.replaceAll('SLOPE', Math.tan(tilt).toFixed(5))
  const coat = (mat, at) => weather(mat, { helpers, polish: .43, coat: `porcelain(${at});\n` })
  return {
    cap: mat => coat(mat, `vec2(${c.toFixed(6)}*stationP.x+${s.toFixed(6)}*(stationP.y-${centerY}),${c.toFixed(6)}*(stationP.y-${centerY})-${s.toFixed(6)}*stationP.x)`),
    plate: mat => coat(mat, 'stationP.xy'),
  }
}
