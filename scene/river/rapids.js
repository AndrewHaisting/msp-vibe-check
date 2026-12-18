import * as T from 'three'
import { waveMap } from '../current.js'
import { seedRandom } from '../model.js'
import { compact } from '../quality.js'

// The sheets, hydraulic jumps and downstream foam travel at different
// velocities. Work in metres from the lip so the texture follows each weir.
export const whitewater = `
  vec3 rapids(vec3 water, vec2 p, float footprint, float sun) {
    if (p.x<540. || (p.x>1510. && p.x<9170.) || p.x>9460.) return water;
    bool ford=p.x>9000.;
    bool lower=p.x>1100. && !ford;
    vec2 center=ford?vec2(9263.,-126.):lower?vec2(1300.,-666.6):vec2(611.4,-153.7);
    vec2 u=ford?vec2(.915,.404):lower?vec2(.625,-.781):vec2(.849,-.529);
    vec2 q=(p-center)*mat2(u,vec2(-u.y,u.x));
    if(lower)q.y-=8.9;
    float w=ford?85.:lower?42.:65.;
    float run=ford?13.:lower?15.:36.;
    float sill=ford?18.:lower?16.:44.5;
    float d=q.x-sill;
    if(q.x< -8. || d>130. || abs(q.y)>w+22.)return water;
    float lod=clamp(log2(footprint*9.4),.5,3.5);
    vec2 eddy=textureLod(ripple,(q-vec2(time*1.65,.0))/124.,lod).ba*8.-4.;
    vec2 boil=textureLod(ripple,(q-vec2(time*2.33,.0)+eddy*.69)/31.,lod).ba*8.-4.;
    vec2 spray=textureLod(ripple,(q-vec2(time*3.05,.0)+eddy*.18)/9.,lod).rg*8.-4.;
    float climb=clamp(q.x/run,0.,1.);
    vec2 flow=vec2(q.x*(2.-.75*climb)-time*10.,q.y+.08*boil.y);
    vec2 streams=textureLod(ripple,flow/vec2(154.,18.),lod).ba*8.-4.;
    float grain=textureLod(ripple,flow/vec2(25.,5.8),lod).b*8.-4.;
    float edge=abs(q.y)-w-smoothstep(0.,85.,d)*(7.+4.*eddy.x);
    float fan=1.-smoothstep(-.6,1.,edge);
    float up=smoothstep(-4.,1.,q.x);
    float wash=smoothstep(.05,.95,climb+.085*streams.x+.065*grain+.025*boil.x);
    float noise=eddy.x*.37+boil.y*.42+spray.x*.25;
    float trail=smoothstep(.66,1.32,noise)*(1.-smoothstep(9.,124.,d));
    float jump=1.-smoothstep(1.,7.,abs(d+noise*1.65));
    float riffles=(1.-smoothstep(3.,43.,d))*(.55+.31*noise);
    if(ford) {
      wash=smoothstep(.03,.65,climb+.098*streams.x+.062*grain);
      jump=max(jump,1.-smoothstep(.7,4.8,abs(d-18.+noise*1.5)));
      riffles*=.19;
    }
    float tail=max(jump,max(riffles,trail));
    vec3 milk=mix(vec3(.843,.865,.803)*(.63+.37*sun),vec3(.073,.108,.178),night);
    vec3 deep=mix(vec3(.075,.093,.094),vec3(.004,.009,.017),night);
    vec3 sheet=mix(deep,milk,clamp(wash*.93+.024*grain+.021*streams.y,0.,1.));
    vec3 froth=milk*(1.+.12*noise+.135*jump);
    vec3 river=mix(water,froth,clamp(tail,0.,1.));
    float breakline=smoothstep(-4.,1.,d+noise);
    return mix(water,mix(sheet,river,breakline),up*fan);
  }
`

const vertexShader = `
  uniform float time;
  attribute vec4 launch;
  attribute vec3 velocity;
  varying vec3 cloud;
  void main(){
    float life=2.*velocity.y/9.81;
    float t=fract(launch.w+time/life);
    float age=t*life;
    vec3 p=launch.xyz+age*(velocity-vec3(0.,4.905*age,0.));
    float size=(.42+t*.92)*(.31+.135*velocity.y);
    vec4 eye=modelViewMatrix*vec4(p,1.);
    eye.xy+=position.xy*size;
    cloud=vec3(position.xy,sin(t*3.14159));
    gl_Position=projectionMatrix*eye;
  }`
const fragmentShader = `
  uniform float night,time;
  uniform sampler2D mist;
  varying vec3 cloud;
  void main(){
    float f=max(0.,1.-dot(cloud.xy,cloud.xy));
    float billow=texture2D(mist,cloud.xy*.16-time*vec2(.014,.074)).a;
    vec3 tint=mix(vec3(.97,.964,.886),vec3(.091,.124,.207),night);
    gl_FragColor=vec4(tint,clamp(.59*cloud.z*f*f*billow,0.,1.));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

export function spray(scene, night, time) {
  const random = seedRandom(405)
  const material = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { night, time, mist: { value: waveMap } },
    transparent: true,
    depthWrite: false,
  })
  for (const [x, z, dx, dz, tail, w, sill, h] of [
    [611.4, -153.7, 0.849, -0.529, -15.93, 64, 44.5, 7.5],
    [1306.95, -661.04, 0.625, -0.781, -21.03, 41, 16, 6.5],
    [9263, -126, 0.915, 0.404, -30.53, 84, 18, 5.1],
    [9263, -126, 0.915, 0.404, -30.53, 84, 36, 3.7],
  ]) {
    const base = new T.PlaneGeometry(2, 2)
    const geo = new T.InstancedBufferGeometry()
    geo.index = base.index
    geo.setAttribute('position', base.attributes.position)
    const launch = [],
      velocity = []
    for (let i = 0; i < w * (compact ? 9 : 18); i++) {
      const u = sill + (random() - 0.5) * 2,
        t = (random() * 2 - 1) * w
      launch.push(u * dx - t * dz, tail - 0.1, u * dz + t * dx, random())
      const s = (random() - 0.5) * 3,
        f = random() * 4.6
      velocity.push(f * dx - s * dz, h * (0.42 + 0.58 * random() ** 2), f * dz + s * dx)
    }
    geo.setAttribute('launch', new T.InstancedBufferAttribute(new Float32Array(launch), 4))
    geo.setAttribute('velocity', new T.InstancedBufferAttribute(new Float32Array(velocity), 3))
    geo.boundingSphere = new T.Sphere(new T.Vector3(dx * sill, tail, dz * sill), w + 12)
    const cloud = new T.Mesh(geo, material)
    cloud.position.set(x, 0, z)
    cloud.name = 'Windblown spray'
    scene.add(cloud)
  }
}
