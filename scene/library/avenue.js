import * as T from 'three'
import { fadeMaterial } from '../engine/reveal.js'
import { surface } from '../model.js'
import { worldMaterial } from './building.js'

function asphalt(m, night) {
  const road = surface(0xffffff, {
    map: m.stone.map,
    side: T.DoubleSide,
    vertexColors: true,
    roughness: 0.83,
  })
  const centers = { value: new Float32Array(32) }
  const count = { value: 0 }
  road.defines = { AVENUE_LIGHTS: centers.value.length / 2 }
  road.project = (row, data) => {
    if (data.length > centers.value.length) {
      centers.value = new Float32Array(data.length)
      road.defines.AVENUE_LIGHTS = data.length / 2
      road.needsUpdate = true
    }
    centers.value.set(data)
    count.value = data.length / 2
  }
  road.onBeforeCompile = (s) => {
    s.uniforms.isDark = night
    s.uniforms.avenueLamps = centers
    s.uniforms.avenueCount = count
    s.vertexShader =
      'attribute float lateral; varying float lane; varying vec2 where;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
   #include <begin_vertex>
   where=position.xz;
   lane=lateral;
  `,
      )
    s.fragmentShader =
      `
    varying vec2 where;
    varying float lane;
    uniform float isDark;
    uniform vec2 avenueLamps[AVENUE_LIGHTS];
    uniform int avenueCount;
    float pool(vec2 lamp){
     vec2 p=(where-lamp)*vec2(.067,.059);
     return exp(-dot(p,p));
    }
  ` +
      s.fragmentShader.replace('#include <map_fragment>', `
    vec3 rock=texture2D(map,vMapUv).rgb;
    vec3 grit=texture2D(map,vMapUv.yx*5.3+.2).rgb;
    float shift=lane+.6+.081*sin(where.y*.078);
    float track=abs(abs(shift-3.7*round(shift/3.7))-.79);
    float wheel=(1.-smoothstep(.03,.57,track))*step(abs(lane),5.7);
    float edge=1.-smoothstep(.01,.4,abs(abs(lane)-6.9));
    diffuseColor.rgb*=(.487+.59*rock+.42*grit)*(.98-.127*wheel-.27*edge);
   `).replace(
        '#include <opaque_fragment>',
        `
    float area;
    if(where.y<0.) {
      area=0.;
      for(int i=0;i<avenueCount;i++)area+=pool(avenueLamps[i]);
    } else {
      float v=mod(where.y-2.32+24.,48.)-24.;
      float u=abs(where.x-(69.54+.248*(where.y-260.94)))-6.;
      area=.27+1.27*exp(-v*v*.00405-u*u*.0062);
    }
    outgoingLight+=isDark*diffuseColor.rgb*vec3(1.,.51,.201)*(.057+.316*area);
    #include <opaque_fragment>
  `,
      )
  }
  return road
}

export function avenueMaterials(m, night) {
  const panels = {
    avenue: asphalt(m, night),
    roadPole: surface(0x777c79, { roughness: .57, metalness: .34 }),
    paintedRail: worldMaterial(m.rail),
    girderSteel: worldMaterial(m.girder),
    busGlass: m.glass.clone(),
  }
  for (const material of Object.values(panels)) fadeMaterial(material)
  return panels
}
