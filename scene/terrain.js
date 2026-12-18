import * as T from 'three'
import meshBytes from './assets/flight/terrain.bin'
import { islandGrade } from './east-approach.js'
import { shore, bed } from './bank.js'
import { decodeTerrain } from './terrain-mesh.js'
import cityDepth from './city-depth.glsl'
import { mapShader } from './earth.js'
import { streetsUV } from './streets.js'
import { toSun } from './sky.js'

function geometry(position, indices) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', position)
  geo.setIndex(new T.BufferAttribute(indices, 1))
  geo.computeVertexNormals()
  return geo
}

// Stitch the irregular survey under the half-metre riprap profile. Only
// move the land vertices. The upper reflecting pool has its own vertices.
function inlet(positions, indices) {
  for (const i of new Set(indices)) {
    const x = positions[i * 3], z = positions[i * 3 + 2]
    if (x <= -345 || x >= 231) continue
    const d = shore(x) - z
    if (d < -5 || positions[i * 3 + 1] <= 0) continue
    const grade = islandGrade(x, z, positions[i * 3 + 1])
    const join = T.MathUtils.smoothstep(d, 14, 24)
    positions[i * 3 + 1] = T.MathUtils.lerp(bed(x, d) - .27, grade, join)
  }
}

export function terrain(parent, maps, night, shadows) {
  const { positions, land, pool, falls } = decodeTerrain(meshBytes)
  inlet(positions, land)
  const position = new T.BufferAttribute(positions, 3)
  const water = new Uint16Array(pool.length + falls.length)
  water.set(pool)
  water.set(falls, pool.length)

  const soil = new T.ShaderMaterial({
    side: T.DoubleSide,
    lights: true,
    uniforms: {
      ...T.UniformsUtils.clone(T.UniformsLib.lights),
      ...shadows.uniforms,
      night,
      toSun: { value: toSun },
      streetMap: maps.streetMap,
      meridian: maps.meridian,
      lamps: maps.lamps,
    },
    vertexShader: `
      varying vec3 p, slope;
      #include <common>
      #include <shadowmap_pars_vertex>
      void main() {
        p=position;
        slope=normal;
        vec4 worldPosition=vec4(position, 1.);
        vec4 mvPosition=viewMatrix*worldPosition;
        gl_Position=projectionMatrix*mvPosition;
        #include <beginnormal_vertex>
        #include <defaultnormal_vertex>
        #include <shadowmap_vertex>
      }`,
    fragmentShader: `
      uniform float night;
      uniform vec3 toSun;
      varying vec3 p, slope;
      #include <common>
      #include <packing>
      #include <bsdfs>
      #include <lights_pars_begin>
      #include <shadowmap_pars_fragment>
      #include <shadowmask_pars_fragment>
      uniform sampler2D streetMap;
      ${streetsUV}
      ${mapShader}
      ${cityDepth}
      void main() {
        vec3 n=normalize(slope);
        vec2 en=eastNorth(p.xz-column);
        vec2 uv=surveyUV(en,length(en));
        vec3 base=surfaceColor(periodic(meridian,uv));
        float lamp=night>.5?periodic(lamps,uv).r:0.;
        vec4 lines=texture2D(streetMap,streetPosition(p.xz)*.5+.5);
        float range=length(p.xz-column);
        float detail=1.-smoothstep(1520.,2980.,range);
        float area=clamp(lines.a,0.,1.);
        float value=lines.r/max(.00001,area);
        float grain=clamp(.84+.62*base.g,.79,1.14);
        vec3 asphalt=vec3(1.,.968,.942)*value*value*grain;
        base=mix(base,asphalt,area*.82*detail);
        base=mix(base,vec3(.85,.441,.057),lines.g*detail);
        float spill=lamp*(.17+.04*area)+.205*lines.b;
        float strength=mix(lamp,spill,detail);
        vec3 color=groundLight(base,strength,mix(toSun.y,-.285,night));
        float light=clamp(.43+1.34*dot(n,toSun),.32,1.4);
        float shadow=.33+.67*min(cityLight(p),getShadowMask());
        float rim=1.-smoothstep(2250.,3650.,length(p.xz));
        float cliff=1.-smoothstep(.22,.78,abs(n.y));
        color=mix(color,vec3(.118,.088,.073)*(1.-.94*night),cliff*.87);
        color*=mix(1.,light*shadow,(1.-night)*rim);
        vec3 d=p-cameraPosition;
        gl_FragColor=vec4(aerialPerspective(color,d),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const ground = new T.Mesh(geometry(position, land), soil)
  ground.name = 'River valley'
  ground.receiveShadow = true
  parent.add(ground)
  return geometry(position, water)
}
