import { finishMaterial } from './finishes.js'

export function steelFinish(m) {
  return finishMaterial(m.girder, 0x7e9eaa, {
    scale: 4.42,
    roughness: 0.53,
    metalness: 0.17,
    strength: 0.18,
    coating: `
   vec3 stain=texture2D(map,vMapUv).rgb;
   vec3 streak=texture2D(map,vMapUv*vec2(6.62,.58)).rgb;
   vec3 grit=texture2D(map,vMapUv.yx*3.5).rgb;
   float oxidation=smoothstep(.355,.408,(stain.r-stain.b)*.52+(grit.r-grit.b)*.45);
   vec3 baseCoat=diffuseColor.rgb*(.81+.42*stain.b+.33*streak.g+.24*grit.g);
   diffuseColor.rgb=mix(baseCoat,vec3(.066,.025,.013),oxidation*.94);
   float x=abs(deckX(stationP)), z=stationP.z;
   float depth=deckHeight(z)-stationP.y;
   float outer=smoothstep(20.695,20.801,x);
   vec3 paint=mix(vec3(1.),vec3(.383,.772,1.184),outer*(1.-.453*isDark));
   diffuseColor.rgb*=paint;
   float joint=abs(mod(z+9.57+7.62,15.24)-7.62);
   float lap=1.-smoothstep(.005,.087,abs(joint-.307));
   float deposit=exp(-14.*abs(joint-.449))*(.167+.743*streak.g);
   float rust=outer*max(deposit,lap*.42);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.28,.086),rust);
   float seam=min(abs(depth-.35),abs(depth-2.516));
   float lip=1.-smoothstep(.006,.081,seam);
   diffuseColor.rgb*=1.-lip*(.11+.76*streak.b);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.56,.36,.24),lip*streak.b*.9);
  `,
    shading: `
   vec3 n=normal;
   float fascia=max(1.-smoothstep(.22,.33,depth),smoothstep(21.70,21.74,x));
   float skylight=max(fascia,outer)*.6, water=max(0.,-n.y), below=water;
   float marker=min(abs(z-9.48),abs(z-139.02));
   float green=1./(1.+.67*(z-74.25)*(z-74.25));
   float red=1./(1.+marker*marker);
   vec3 channel=vec3(2.1,.063,.028)*red+vec3(.026,1.31,.79)*green;
   channel*=exp(-1.14*abs(x-21.41)-1.25*abs(depth-2.77));
   float street=abs(mod(z-2.+24.,48.)-24.);
   vec3 amber=vec3(1.54,.604,.139)*exp(-.0094*street*street-.31*x);
   float lens=mod(z+24.81,7.62)-3.81;
   vec3 blue=vec3(.081,.118,.163)*exp(-.26*lens*lens-1.52*depth);
   channel+=outer*(blue+vec3(.011,.021,.023)*(.72*below+.37));
   vec3 nightFill=channel+amber*(.068+skylight)+vec3(.016,.03,.037)*water;
   nightFill+=vec3(.23,.11,.033)*exp(-.043*abs(z+21.))*(.21+water);
   if(z>132.){
     float run=z<171.6?162.4:(z<188.35?180.8:(z<201.6?195.9:(z<219.?207.3:230.7)));
     vec2 delta=vec2(min(abs(x-6.46),abs(x-15.77)),z-run);
     vec3 park=vec3(.41,.63,.594)*14./(5.+dot(delta,delta));
     nightFill+=smoothstep(132.,154.,z)*(.34+.66*below)*(.51+.49*skylight)*park;
   }
   outgoingLight+=diffuseColor.rgb*nightFill*isDark;
  `,
  })
}
