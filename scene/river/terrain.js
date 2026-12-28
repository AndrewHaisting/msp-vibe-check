import { revealTest, bindReveal } from '../engine/reveal.js'
import { relief } from './relief.js'
import { embankment } from '../geography/floors.js'
import { parkFloor } from '../geography/parkway-grade.js'
import { avenueFloor } from '../geography/hennepin-approaches.js'
import { cutUniforms, districtGround, replaceSurface } from '../engine/grade.js'
import { sunGLSL } from '../environment/sun.js'
import { poolsGLSL } from '../environment/path-light.js'
import { district, surface } from './survey.js'
import { rockGLSL } from './strata.js'
import { shadeGLSL } from '../environment/woodland-shade.js'
import { ground, indexGround, overlays } from '../geography/ground.js'
import * as T from 'three'
import { waveMap } from '../current.js'

const projection = 'uniform float night;\n' + surface

export function surveyPatches(scene, maps, shadows, night) {
  const amount = { value: 0 }
  const material = new T.ShaderMaterial({
    uniforms: {
      ...T.UniformsUtils.clone(T.UniformsLib.lights),
      ...district(maps, shadows, night), amount, presence: { value: 1 },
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
      uniform float amount, presence;
      #include <common>
      #include <packing>
      #include <bsdfs>
      #include <lights_pars_begin>
      #include <shadowmap_pars_fragment>
      #include <shadowmask_pars_fragment>
      ${projection}
      void main(){
        ${revealTest}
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
  material.onBeforeRender = (renderer, scene, camera, geometry, mesh) => bindReveal(material, mesh.parent)
  function project(source) {
    const drape = new T.Mesh(source.geometry, material)
    drape.renderOrder = 20
    drape.receiveShadow = true
    drape.layers.set(1)
    source.add(drape)
    return drape
  }
  const copies = patches.map(project)
  function cover(height) {
    amount.value = T.MathUtils.smoothstep(height, 86, 260)
    for (const obj of copies) obj.visible = amount.value > 0
  }
  cover.project = project
  return cover
}

export function terrain(scene, maps, shadows, night) {
  const { xyz, strata, index, surface, dist } = relief()
  const geo = new T.BufferGeometry()
  overlays.length = 0
  overlays.push(avenueFloor, parkFloor, embankment)
  const mat = new T.MeshLambertMaterial()
  const replacement = scene.userData.ground = districtGround((x, z) => ground(x, z), mat)
  indexGround(xyz, index, replacement.height)
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('strata', new T.BufferAttribute(strata, 4))
  geo.setIndex(new T.BufferAttribute(index, 1))
  geo.computeVertexNormals()
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, district(maps, shadows, night), replacement.uniforms)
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
      cutUniforms + rockGLSL +
      vary +
      `
      uniform sampler2D grit, scree, vergeGrain;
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
        .replace('#include <color_fragment>', replaceSurface + sediment).replace(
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
    vec3 paving=district;
    district=mix(district,turf,verge*mix(.34+.54*green,.32,night));
    if(soil.z<0.)district=mix(district,vergeColor(paving,site,vergeGrain),-soil.z);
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
