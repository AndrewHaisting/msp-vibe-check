import { sunGLSL } from '../trails/sun.js'
import { refine } from './refine.js'
import { grades } from '../trails/grades.js'
import { poolsGLSL } from '../trails/light.js'
import { mapShader } from '../earth.js'
import { streetsUV } from '../streets.js'
import cityDepth from '../city-depth.glsl'
import upland from './upland.glsl'
import { toSun } from '../sky.js'
import { subgrade } from '../parkway/grade.js'
import { tylerFloor } from '../tyler/ground.js'
import { ringFloor } from '../tyler/ring.js'
import { avenueCut, avenueFloor } from '../avenue/road.js'
import { trackBed } from './rail-bed.js'
import { rockGLSL } from './strata.js'
import { shadeGLSL } from './shade.js'
import { indexGround, overlays } from './ground.js'
import * as T from 'three'
import data from './terrain.json' with { type: 'json' }
import { level } from './course.js'
import { waveMap } from '../current.js'
import { shore } from '../bank.js'

import { unpack } from './encoding.js'

function district(maps, shadows, night) {
  return {
    ...shadows.uniforms, toSun: { value: toSun }, night,
    meridian: maps.meridian, lamps: maps.lamps, streetMap: maps.streetMap,
  }
}

const projection = `
  uniform sampler2D streetMap;
  uniform float night;
  uniform vec3 toSun;
  ${streetsUV}
  ${mapShader}
  ${cityDepth}
  ${upland}
`

export function surveyPatches(scene, maps, shadows, night) {
  const amount = { value: 0 }
  const material = new T.ShaderMaterial({
    uniforms: {
      ...T.UniformsUtils.clone(T.UniformsLib.lights),
      ...district(maps, shadows, night), amount,
    },
    lights: true, depthWrite: false, transparent: true,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    vertexShader: `
      varying vec3 site, slope;
      #include <common>
      #include <shadowmap_pars_vertex>
      void main() {
        vec4 worldPosition=modelMatrix*vec4(position,1.);
        site=worldPosition.xyz;
        slope=mat3(modelMatrix)*normal;
        vec4 mvPosition=viewMatrix*worldPosition;
        gl_Position=projectionMatrix*mvPosition;
        #include <beginnormal_vertex>
        #include <defaultnormal_vertex>
        #include <shadowmap_vertex>
      }`,
    fragmentShader: `
      varying vec3 site, slope;
      uniform float amount;
      #include <common>
      #include <packing>
      #include <bsdfs>
      #include <lights_pars_begin>
      #include <shadowmap_pars_fragment>
      #include <shadowmask_pars_fragment>
      ${projection}
      void main(){
        vec3 c=plateau(site,normalize(slope),getShadowMask());
        gl_FragColor=vec4(c,amount);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const patches = []
  scene.traverse(obj => {
    if (obj.material?.userData.survey) patches.push(obj)
  })
  const copies = patches.map(source => {
    const drape = new T.Mesh(source.geometry, material)
    drape.renderOrder = 20
    drape.receiveShadow = true
    drape.layers.set(1)
    source.add(drape)
    return drape
  })
  return height => {
    amount.value = T.MathUtils.smoothstep(height, 86, 260)
    for (const obj of copies) obj.visible = amount.value > 0
  }
}

export function terrain(scene, maps, shadows, night) {
  const [xs, zs, ys, dist, surface] = data.vertices.map((t) => unpack(t))
  const [a, b, c] = data.faces.map((t, i) => unpack(t, i === 0))
  const Index = xs.length > 65535 ? Uint32Array : Uint16Array
  const geo = new T.BufferGeometry(),
    original = new Float64Array(xs.length * 3),
    soil = new Float32Array(xs.length * 4),
    triangles = new Index(a.length * 3)
  overlays.length = 0
  overlays.push(avenueFloor, tylerFloor, ringFloor)
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i] / 4,
      z = zs[i] / 4,
      d = dist[i]
    const water = level(x, z)
    let y = d === 0 ? water - 0.38 : ys[i] / 5
    if (d && d < 670) y = Math.max(water + 0.28, y)
    if (d && d < 670 && ((x > 220 && x < 1550) || (x > 9060 && x < 9500))) {
      const reach = Math.min(35, 3 + d * 1.5)
      y = Math.max(y, level(x - reach, z - reach) + 0.32, level(x - reach, z + reach) + 0.32)
    }
    if (x >= -348 && x <= 236 && z > shore(x) - 13 && z < 80) y = Math.min(y, 1.25, (shore(x) - z - 1) * 0.28)
    if (x > -405 && x < 430 && z > 82 && z < 230 && (x >= -75.8 || z < 159))
      y = Math.min(y, 3)
    y = avenueCut(x, z, subgrade(x, z, y))
    original[i * 3] = x
    original[i * 3 + 1] = trackBed(x, z, y)
    original[i * 3 + 2] = z
    const kind = surface[i]
    soil[i * 4] = y - water
    soil[i * 4 + 1] = d
    soil[i * 4 + 2] = kind === 1 ? 1 : kind === 3 ? 1.35 : 0
    soil[i * 4 + 3] = kind === 2 ? 1 : 0
  }
  for (let i = 0; i < a.length; i++) {
    triangles[i * 3] = a[i]
    triangles[i * 3 + 1] = a[i] + c[i]
    triangles[i * 3 + 2] = a[i] + b[i]
  }
  const { xyz, strata, index } = refine(original, soil, triangles, grades())
  indexGround(xyz, index)
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('strata', new T.BufferAttribute(strata, 4))
  geo.setIndex(new T.BufferAttribute(index, 1))
  geo.computeVertexNormals()
  const mat = new T.MeshLambertMaterial()
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, district(maps, shadows, night))
    Object.assign(s.uniforms,scene.userData.sun)
    s.uniforms.pathLight = { value: scene.userData.pathLight }
    s.uniforms.woodlandShade = { value: scene.userData.woodlandShade }
    s.uniforms.grit = { value: waveMap }
    s.uniforms.cut = { value: scene.userData.cut }
    s.uniforms.scree = { value: scene.userData.gravel }
    const vary = 'varying vec3 site, slope; varying vec4 soil;\n'
    s.vertexShader =
      vary +
      'attribute vec4 strata;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nsite=position;slope=normal;soil=strata;',
      )
    s.fragmentShader =
      sunGLSL + poolsGLSL + shadeGLSL +
      rockGLSL +
      vary +
      `
      uniform sampler2D grit, scree;
      ${projection}
      vec2 grainAt(vec3 p,vec3 w){
        vec2 sampleA=texture2D(grit,p.yz).ba;
        vec2 sampleB=texture2D(grit,p.xz).ba;
        vec2 sampleC=texture2D(grit,p.xy).ba;
        return (sampleA*w.x+sampleB*w.y+sampleC*w.z)*8.-4.;
      }
      ` +
      s.fragmentShader
        .replace('#include <shadowmap_pars_fragment>',
          '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')
        .replace('#include <fog_fragment>', panorama)
        .replace('#include <color_fragment>', sediment).replace(
        '#include <normal_fragment_begin>',
        `
          #include <normal_fragment_begin>
          vec3 faceRock = mat3(viewMatrix)*battered(normalize(mix(n,facet,.41)),rock);
          normal=normalize(mix(normal,faceRock,cliff*(1.-dune)));
        `,
      )
  }
  const land = new T.Mesh(geo, mat)
  land.userData.sectioned = true
  land.userData.sunCaster = 'terrain'
  land.receiveShadow = true
  scene.add(land)
  return { geo, xyz, surface, dist }
}

const panorama = `
  #include <fog_fragment>
  vec2 fieldLight=pathExposure(site.xz);
  float inland=smoothstep(28.,118.,soil.y);
  float high=smoothstep(86.,260.,cameraPosition.y);
  float approach=max(inland,high);
  if(approach>0.){
    vec3 district=plateau(site,n,getShadowMask());
    float verge=(1.-smoothstep(28.,98.,distance(cameraPosition,site)))*smoothstep(.66,.95,n.y);
    vec3 turf=mix(vec3(.039,.063,.018),vec3(.157,.195,.056),smoothstep(-.8,.7,broad.x+.43*rough.y));
    turf*=shadow*clamp(.91+.22*grain+.22*rough.x,.46,1.36);
    turf*=mix(vec3(1.23,1.11,.82),vec3(.053,.084,.154),night);
    float green=smoothstep(-.016,.021,district.g-district.b)*smoothstep(-.034,.011,district.g-district.r);
    district=mix(district,turf,verge*mix(.34+.54*green,.32,night));
    gl_FragColor.rgb=mix(gl_FragColor.rgb,district,approach);
  }
  vec2 lawn=site.xz-vec2(1206.4,-201.05);
  if(dot(lawn,lawn)<2381.) {
    float r=length(lawn);
    float plume=smoothstep(0.,.8,dot(n,normalize(vec3(-.63,.32,.72))));
    float bands=.047*cos(3.42*r+.19*broad.x);
    float tufts=texture2D(grit,site.xz*.17).b-.5;
    vec3 growth=mix(vec3(.044,.084,.012),vec3(.168,.24,.054),.52+.071*rough.x+.119*broad.x);
    vec3 stripe=growth*(.81+plume*.39+bands+tufts*.49)*mix(vec3(1.42,1.16,.94),vec3(.034,.065,.136),night);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,stripe*shadow,.75*(1.-smoothstep(36.,48.,r)));
  }
  float rangeFade=1.-smoothstep(175.,520.,distance(cameraPosition,site));
  float sunlight=pathSun(site,n);
  gl_FragColor.rgb*=mix(vec3(.39,.49,.62),vec3(1.),max(sunlight,night));
  gl_FragColor.rgb+=night*rangeFade*vec3(.133,.085,.033)*fieldLight.y;
  gl_FragColor.rgb*=1.-.62*fieldLight.x*rangeFade;
`

const sediment = `
  vec3 n=normalize(slope);
  vec3 facet=normalize(cross(dFdx(site),dFdy(site)));
  vec3 blend=abs(n)+abs(facet);
  blend*=blend;
  blend*=blend;
  blend/=dot(blend,vec3(1.));
  vec3 uvw=site*.172;
  float pebbles=dot(blend,vec3(texture2D(scree,uvw.zy).r,texture2D(scree,uvw.xz).r,texture2D(scree,uvw.xy).r));
  vec2 broad=grainAt(site/149.,blend);
  vec2 rough=grainAt((site+.19*broad.yxx)/25.,blend);
  float grain=clamp(pebbles*5.-.65,-.64,1.65);
  float rise=soil.x+.074*rough.y+.068*grain;
  vec2 sight=visibility(site.xz+1.53*rough+.77*broad);
  vec2 strataUV=vec2(site.x+.29*site.z,site.y);
  vec2 pits=texture2D(grit,(strataUV+rough*.16)/vec2(63.,18.)).ba*8.-4.;
  float steep=1.-clamp(.62*n.y+.38*abs(facet.y),0.,1.);
  float crag=smoothstep(.057,.32,steep+.04*broad.x);
  sight=mix(sight,vec2(.69,.79),crag*.73);
  float cliff=smoothstep(.067,.31,steep+soil.w*.26+.065*rough.x+.04*broad.x+.023*pits.y);
  cliff*=smoothstep(.03,.68,sight.x+.31*soil.w);
  vec3 rock=strataAt(site);
  float bleach=clamp(.52+.11*broad.y+.085*rough.x+.053*grain,.03,.95);
  vec3 layer=mix(vec3(.133,.111,.087),vec3(.381,.331,.253),bleach);
  layer*=rock.r*clamp(.96+.101*pits.y-.065*pits.x,.51,1.37);
  float sunlit=smoothstep(.05,.78,sight.x);
  float meadow=smoothstep(.35,6.9,soil.y+rough.x*1.26+broad.x*2.75);
  vec3 field=mix(vec3(.057,.061,.021),vec3(.124,.153,.044),sunlit);
  field*=clamp(.79+.13*broad.x+.12*rough.y,.42,1.36);
  float dune=smoothstep(.12,.94,soil.z+.17*rough.y+.08*broad.x);
  vec3 floorTint=mix(vec3(.137,.098,.068),field,meadow);
  floorTint=mix(floorTint,layer,cliff);
  vec3 sand=mix(vec3(.317,.239,.16),vec3(.542,.431,.294),bleach);
  floorTint=mix(floorTint,sand,dune);
  float dry=smoothstep(.085,.85,rise);
  float wet=1.-smoothstep(.03,.23,rise);
  float tide=(1.-smoothstep(.018,.12,abs(rise-.29)));
  vec3 silt=mix(vec3(.47,.408,.373),vec3(1.),dry)*(1.-wet*.53-.34*tide);
  vec3 shadow=vec3(.264,.314,.376)+vec3(.736,.686,.624)*pow(max(0.,sight.r*sight.g),.62);
  diffuseColor.rgb=floorTint*shadow*silt*clamp(1.+.08*broad.x+.09*rough.y+.39*grain,.37,1.74);
`
