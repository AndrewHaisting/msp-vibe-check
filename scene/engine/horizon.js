import * as T from 'three'
import { hazeGLSL } from '../environment/haze.js'
import { advanceReveal, screenSample } from './reveal.js'
import { exposeRanges, rangeLimit } from './range.js'
import { visibility } from './sight.js'
import { sunGLSL } from '../environment/sun.js'

function skyline(survey) {
  return new T.ShaderMaterial({
    uniforms: { ...survey, ranges: { value: new Float32Array(2 * rangeLimit) } },
    side: T.DoubleSide,
    vertexShader: `
      attribute vec4 pigment;
      attribute float groupIndex;
      uniform vec2 ranges[${rangeLimit}];
      varying vec3 p;
      flat varying vec4 paint;
      flat varying vec2 reveal;
      varying float depth;
      void main(){
        p=position;
        paint=pigment;
        reveal=ranges[int(groupIndex)];
        vec4 mvPosition=modelViewMatrix*vec4(p,1.);
        gl_Position=reveal.y>reveal.x?projectionMatrix*mvPosition:vec4(2.,2.,2.,1.);
        depth=-mvPosition.z;
      }`,
    fragmentShader: `
      uniform float night;
      uniform vec3 toSun;
      varying vec3 p;
      flat varying vec4 paint;
      flat varying vec2 reveal;
      varying float depth;
      ${sunGLSL}
      void main(){
        if(reveal.x>0.||reveal.y<1.){
          float level=${screenSample};
          if(level<reveal.x||level>=reveal.y)discard;
        }
        vec3 n=normalize(cross(dFdx(p),dFdy(p)));
        float direct=max(0.,dot(n,toSun));
        float sky=.66+.34*n.y;
        float light=pathSun(p,n);
        vec3 daylight=vec3(.31,.402,.53)*sky*(.77+.23*light)+vec3(1.97,1.43,.935)*direct*light;
        daylight+=vec3(.077,.069,.043)*(1.-abs(n.y));
        vec3 dusk=vec3(.034,.058,.122)*sky+vec3(.03,.041,.069)*direct;
        vec3 tint=paint.rgb*paint.rgb;
        vec3 rgb=tint*mix(daylight,dusk,night);
        float glow=floor(paint.a*255.+.5);
        if(glow==1.)rgb+=vec3(.47,.27,.108)*night;
        vec3 air=mix(vec3(.386,.44,.497),vec3(.053,.067,.13),night);
        if(glow>=200.)rgb+=tint*vec3(1.,.673,.313)*(glow-200.)*.00882*night;
        else if(glow>=198.){
          float level=smoothstep(1.6,28.,p.y);
          vec3 ambient=mix(vec3(.225,.203,.183),vec3(.49,.58,.682),level*.9+.1)+.18*n.y;
          vec3 stone=ambient+vec3(1.48,.88,.51)*direct;
          rgb=tint*mix(stone,vec3(.032,.044,.083)*(.67+.63*level),night);
          if(glow==199.)rgb*=1.-.49*smoothstep(.92,.99,n.y);
          air=mix(vec3(.49,.54,.63),vec3(.037,.046,.082),night);
        }else if(glow>=174.){
          float grazing=mix(1.,.082,abs(n.y));
          rgb+=vec3(.022,.152,1.)*tint*(glow-173.5)*.1*night*grazing;
        }else if(glow>1.)rgb+=tint*(glow+max(0.,glow-149.)-2.)*.12*night;
        float fog=depth*${hazeGLSL};
        gl_FragColor=vec4(mix(air,rgb,exp(-fog*fog)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
}

export function horizon(parent, { renderer, survey, sun }, pages) {
  const sight = visibility(parent, renderer)
  const material = skyline({ ...survey, ...sun.uniforms })
  material.onBeforeRender = (renderer, scene, camera, geometry) => {
    if (!geometry.userData.exposure) return
    material.uniforms.ranges.value = geometry.userData.exposure
    material.uniformsNeedUpdate = true
  }
  const view = new T.Frustum(), clip = new T.Matrix4()
  const primer = new T.Mesh(new T.BufferGeometry(), material)
  primer.geometry.setAttribute('position', new T.Float32BufferAttribute([], 3))
  primer.visible = false
  parent.add(primer)
  let regions = []

  function detach(region) {
    region.mesh?.removeFromParent()
    region.mesh = region.entry = null
    region.step = 0
  }

  function retire(region) {
    sight.stop(region)
    detach(region)
  }

  function replace(pages) {
    const previous = new Map(regions.map(region => [region.page.url, region]))
    regions = pages.map(page => {
      const existing = previous.get(page.url)
      if (existing) {
        previous.delete(page.url)
        return existing
      }
      const box = new T.Box3(new T.Vector3().fromArray(page.bounds), new T.Vector3().fromArray(page.bounds, 3))
      return { page, box, approach: box.clone().expandByScalar(125), release: box.clone().expandByScalar(300) }
    })
    for (const region of previous.values()) retire(region)
  }
  replace(pages)

  function select(cache, position, camera, limits, preparing, coverage) {
    if (camera) view.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    sight.begin(4)
    let memory = 0, draws = 0, shadows = 0
    const visible = []
    for (const region of regions) {
      if (region.page.survey?.every(id => coverage.get(id) === 0) ||
          camera && !view.intersectsBox(region.entry ? region.release : region.approach)) {
        retire(region)
        continue
      }
      region.distance = region.box.distanceToPoint(position)
      visible.push(region)
    }
    visible.sort((a, b) => a.distance - b.distance)
    for (const region of visible) {
      const { page } = region
      const cost = sun.distantCost(page)
      if ((!preparing && region.distance >= 520 && !sight.check(region, camera)) ||
          shadows + cost > limits.shadows * .25 ||
          memory + page.memory > limits.memory * .25 || draws + 1 > limits.draws * .15) {
        detach(region)
        continue
      }
      region.entry = cache.want(page, -1)
      memory += page.memory
      shadows += cost
      draws++
    }
    return { memory, draws, shadows, queries: sight.waiting }
  }

  function update(active, covered, preparing, coverage) {
    let draws = 0, vertices = 0, triangles = 0, fading = 0, writes = 0
    for (const region of regions) {
      const shape = region.entry?.value
      if (!shape) continue
      if (!region.mesh) {
        const mesh = region.mesh = new T.Mesh(shape, material)
        mesh.layers.enable(1)
        parent.add(mesh)
      }
      if (region.page.shadows && sun.horizon(region.page, region.mesh)) writes++
      if (advanceReveal(region, preparing)) fading++
      const visible = exposeRanges(shape, active, covered, coverage, region.opacity)
      region.mesh.visible = visible
      if (visible) {
        draws++
        vertices += region.page.vertices
        triangles += region.page.triangles
      }
    }
    return { draws, vertices, triangles, fading, writes }
  }

  function inspect(ray, hits) {
    for (const { mesh, page } of regions) {
      if (!mesh?.visible) continue
      const candidates = []
      mesh.raycast(ray, candidates)
      for (const hit of candidates) {
        const row = mesh.geometry.userData.ranges.find(r => hit.faceIndex < r.first + r.count / 3)
        if (!row?.exposure) continue
        const source = row.sources[row.ends.findIndex(end => hit.faceIndex - row.first < end)]
        const cost = { tier: 'distant', role: 'merged', triangles: page.triangles, meshBytes: page.memory, url: page.url }
        hit.distant = { site: row.site, tile: row.key, source, surface: 'distant', finish: row.explicit ? 'authored' : 'simplified',
          point: hit.point.toArray(), shader: 'scene/engine/horizon.js', texture: 'scene/engine/distance.mjs', cost }
        hits.push(hit)
      }
    }
  }

  return { replace, select, update, inspect, reset() { for (const region of regions) retire(region) } }
}
