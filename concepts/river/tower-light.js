import { finishMaterial } from './finishes.js'

export function towerFinish(m, night) {
  return finishMaterial(m.stone, 0xffeed2, {
    scale: 5.95,
    strength: 0.54,
    roughness: 0.85,
    uniforms: { isDark: night },
    coating: `
    vec3 p=stationP;
    float x=abs(p.x);
    float y=p.y;
    float z=abs(p.z-(p.z<80.?-20.76:169.5));
    float exterior=step(11.,x);
    float mid=mix(0.,21.31,exterior);
    float relative=x-mid;
    float cable=mix(x-1.067,relative,exterior);
    vec3 stone=texture2D(map,vMapUv).rgb;
    vec3 runnel=texture2D(map,vMapUv*vec2(10.18,.83)).rgb;
    vec3 chip=texture2D(map,vMapUv.yx*3.41+.16).rgb;
    float flute=abs(cable);
    float depth=2.037-clamp(.0227*(y-11.51),0.,.65);
    float rebate=(1.-smoothstep(.234,.367,flute))*smoothstep(depth-.42,depth-.165,z)*(1.-smoothstep(depth-.165,depth,z));
    float side=(1.-smoothstep(.25,.45,z))*smoothstep(1.08,1.32,abs(relative));
    float arch=smoothstep(2.01,2.46,abs(relative))*step(33.82,y);
    float drip=step(.255,chip.g+.05*runnel.b)*(1.-smoothstep(.0,.205,runnel.r));
    float salts=smoothstep(.277,.366,runnel.r*.54+chip.r*.38+stone.r*.32);
    float top=smoothstep(35.8,38.12,y+2.*(stone.r-.28))*arch;
    vec3 patina=mix(stone,vec3(stone.r),.54)*(.415+1.52*runnel.g+1.12*chip.r);
    patina*=mix(vec3(1.),vec3(.63,.52,.45),drip*.56);
    patina+=vec3(.21,.266,.337)*(top+.26)*salts;
    float pocket=(1.-smoothstep(.654,.93,z))*arch;
    patina*=1.-pocket*.23;
    patina*=1.-.28*max(rebate,side);
    // Construction joints are eased in the solid and darkened at their lip.
    float joint=abs(mod(y-11.55+2.81,5.62)-2.81);
    float seam=1.-smoothstep(.01,.03+fwidth(y)*.66,joint);
    patina*=1.-.54*seam*(1.-arch)*step(11.8,y);
    diffuseColor.rgb*=patina;
  `,
    shading: `
    // Deck floods graze the fluted face. Separate narrow beams light up
    // the underside of the two arches. Suppress spill on the fittings.
    vec3 n=inverseTransformDirection(normal,viewMatrix);
    float a=abs(n.z);
    float hot=length(vec2((relative-exterior*.13)*.48,(y-18.77)*.177));
    float close=exp(-.85*hot*hot);
    float foot=exp(-.102*abs(y-13.1)-.28*abs(relative));
    float cover=(.4+.6*a)*(1.-.53*max(side,rebate));
    float beam=exp(-.081*abs(y-25.))*(1.-smoothstep(1.,2.85,abs(relative)));
    vec3 glow=vec3(1.02,.81,.594)*(7.25*close+.75*foot+.19*beam)*cover;
    float archCenter=x-10.95;
    float wash=exp(-.035*archCenter*archCenter)*(.47+.53*max(a,-n.y));
    float upper=exp(-.15*abs(y-34.45))*(.22+.78*wash);
    glow+=vec3(1.58,1.46,1.23)*upper*arch*1.775*(1.-.52*pocket);
    glow+=vec3(.57,.293,.116)*exp(-.44*abs(y-37.)-.84*flute);
    glow+=vec3(.36,.193,.078)*(.16+.84*abs(n.x))*beam;
    float glass=exp(-1.68*abs(y-41.)-1.81*flute);
    glow+=vec3(.031,.95,.84)*glass;
    outgoingLight+=isDark*glow*diffuseColor.rgb;
  `,
  })
}
