import * as T from 'three'
import { advanceReveal, screenSample } from './reveal.js'
import { visibility } from './sight.js'
import cityDepth from '../environment/city-depth.glsl'

function skyline(survey) {
  return new T.ShaderMaterial({
    uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), ...survey },
    fog: true, side: T.DoubleSide,
    vertexShader: `
      attribute vec4 pigment;
      attribute float exposure;
      varying vec3 p;
      flat varying vec4 paint;
      flat varying float reveal;
      #include <fog_pars_vertex>
      void main(){
        p=position;
        paint=pigment;
        reveal=exposure;
        vec4 mvPosition=modelViewMatrix*vec4(p,1.);
        gl_Position=reveal>0.?projectionMatrix*mvPosition:vec4(2.,2.,2.,1.);
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform float night;
      uniform vec3 toSun;
      varying vec3 p;
      flat varying vec4 paint;
      flat varying float reveal;
      #include <fog_pars_fragment>
      ${cityDepth}
      void main(){
        if(reveal<1.&&${screenSample}<1.-reveal)discard;
        vec3 n=normalize(cross(dFdx(p),dFdy(p)));
        float sun=max(0.,dot(n,toSun))*cityLight(p+n*.3);
        vec3 daylight=vec3(.47,.51,.61)+vec3(1.96,1.44,.9)*sun;
        vec3 tint=paint.rgb*paint.rgb;
        vec3 rgb=tint*mix(daylight,vec3(.055,.078,.139),night);
        float glow=floor(paint.a*255.+.5);
        if(glow==1.)rgb+=vec3(.47,.27,.108)*night;
        if(glow>1.)rgb+=tint*mix(.2,(glow-2.)*.12,night);
        gl_FragColor=vec4(rgb,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  })
}

export function horizon(parent, { renderer, survey }, pages) {
  const sight = visibility(parent, renderer)
  const material = skyline(survey)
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

  function select(cache, position, camera, limits, preparing) {
    if (camera) view.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    sight.begin(4)
    let memory = 0, draws = 0
    const visible = []
    for (const region of regions) {
      if (camera && !view.intersectsBox(region.entry ? region.release : region.approach)) {
        retire(region)
        continue
      }
      region.distance = region.box.distanceToPoint(position)
      visible.push(region)
    }
    visible.sort((a, b) => a.distance - b.distance)
    for (const region of visible) {
      const { page } = region
      if ((!preparing && region.distance >= 520 && !sight.check(region, camera)) ||
          memory + page.memory > limits.memory * .25 || draws + 1 > limits.draws * .15) {
        detach(region)
        continue
      }
      region.entry = cache.want(page, -1)
      memory += page.memory
      draws++
    }
    return { memory, draws, queries: sight.waiting }
  }

  function update(active, covered, preparing) {
    let draws = 0, vertices = 0, triangles = 0, fading = 0
    for (const region of regions) {
      const shape = region.entry?.value
      if (!shape) continue
      if (!region.mesh) {
        const mesh = region.mesh = new T.Mesh(shape, material)
        mesh.layers.enable(1)
        parent.add(mesh)
      }
      if (advanceReveal(region, preparing)) fading++
      const exposure = shape.attributes.exposure
      let first = exposure.count, end = 0, visible = false
      for (const row of shape.userData.ranges) {
        if (region.opacity === 1) covered.add(row.site)
        const piece = active.get(row.key)?.pieces?.find(p => p.part.id === row.site)
        const value = Math.round(255 * Math.min(region.opacity, 1 - (piece?.block?.opacity ?? 0)))
        if (value) visible = true
        if (value === row.exposure) continue
        row.exposure = value
        exposure.array.fill(value, row.start, row.start + row.size)
        first = Math.min(first, row.start)
        end = Math.max(end, row.start + row.size)
      }
      if (end) {
        for (const { start, count } of exposure.updateRanges) {
          first = Math.min(first, start)
          end = Math.max(end, start + count)
        }
        exposure.clearUpdateRanges()
        exposure.addUpdateRange(first, end - first)
        exposure.needsUpdate = true
      }
      region.mesh.visible = visible
      if (visible) {
        draws++
        vertices += region.page.vertices
        triangles += region.page.triangles
      }
    }
    return { draws, vertices, triangles, fading }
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
