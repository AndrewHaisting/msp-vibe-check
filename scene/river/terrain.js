import { mapShader } from '../earth.js'
import { streetsUV } from '../streets.js'
import cityDepth from '../city-depth.glsl'
import upland from './upland.glsl'
import { toSun } from '../sky.js'
import { subgrade } from '../parkway/grade.js'
import { trackBed } from './rail-bed.js'
import { rockGLSL } from './strata.js'
import { shadeGLSL } from './shade.js'
import { bins, cell, xyz, overlays } from './ground.js'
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

// The island cut, sloping riprap and parkway have their own much finer
// terrain. Lay the same street survey over those exact faces as the
// camera climbs. No extra draws or samples at pedestrian height.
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
  const geo = new T.BufferGeometry(),
    strata = [],
    index = []
  xyz.length = 0
  bins.clear()
  overlays.length = 0
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i] / 4,
      z = zs[i] / 4,
      d = dist[i]
    const water = level(x, z)
    let y = d === 0 ? water - 0.38 : ys[i] / 5
    if (d && d < 670) y = Math.max(water + 0.28, y)
    // Keep the downstream ends of coarse bank triangles from cutting
    // beneath the steeper curves of the water sheet at the crests.
    if (d && d < 670 && ((x > 220 && x < 1550) || (x > 9060 && x < 9500))) {
      const reach = Math.min(35, 3 + d * 1.5)
      y = Math.max(y, level(x - reach, z - reach) + 0.32, level(x - reach, z + reach) + 0.32)
    }
    // Leave the hand-fitted Nicollet shore and riverwalk in front.
    if (x >= -348 && x <= 236 && z > shore(x) - 52 && z < 80) y = Math.min(y, 1.25, (shore(x) - z - 1) * 0.28)
    if (x > -405 && x < 430 && z > 82 && z < 230) y = Math.min(y, 3)
    y = subgrade(x, z, y)
    xyz.push(x, trackBed(x, z, y), z)
    const kind = surface[i]
    strata.push(y - water, d, kind === 1 ? 1 : kind === 3 ? 1.35 : 0, kind === 2 ? 1 : 0)
  }
  for (let i = 0; i < a.length; i++) {
    const p = a[i],
      q = p + c[i],
      r = p + b[i]
    index.push(p, q, r)
    const x0 = Math.floor(Math.min(xs[p], xs[q], xs[r]) / 192),
      x1 = Math.floor(Math.max(xs[p], xs[q], xs[r]) / 192)
    const z0 = Math.floor(Math.min(zs[p], zs[q], zs[r]) / 192),
      z1 = Math.floor(Math.max(zs[p], zs[q], zs[r]) / 192)
    for (let j = x0; j <= x1; j++)
      for (let k = z0; k <= z1; k++) {
        const key = cell(j, k)
        if (!bins.has(key)) bins.set(key, [])
        bins.get(key).push(3 * p, 3 * q, 3 * r)
      }
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('strata', new T.Float32BufferAttribute(strata, 4))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const mat = new T.MeshLambertMaterial()
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, district(maps, shadows, night))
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
      shadeGLSL +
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
  land.receiveShadow = true
  scene.add(land)
  return { geo, xyz, surface, dist }
}

const panorama = `
  #include <fog_fragment>
  float inland=smoothstep(28.,118.,soil.y);
  float high=smoothstep(86.,260.,cameraPosition.y);
  float approach=max(inland,high);
  if(approach>0.){
    vec3 district=plateau(site,n,getShadowMask());
    gl_FragColor.rgb=mix(gl_FragColor.rgb,district,approach);
  }
`

// Heights above each reach's pool, inland distance, sand and mapped cliff.
// Project the fine grit from three sides so it survives a vertical cut.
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
