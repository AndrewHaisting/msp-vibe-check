import * as T from 'three'
import { shadowTarget } from '../library/depth.js'
import { compact } from '../quality.js'

export const sunGLSL = `
  uniform highp sampler2DShadow riverDepth;
  uniform mat4 riverProjection;
  uniform float sunStep;
  float pathSun(vec3 p, vec3 n) {
    vec3 q=(riverProjection*vec4(p+n*(sunStep*.54),1.)).xyz;
    float edge=max(abs(q.x),abs(q.y));
    if(edge>1.)return 1.;
    q=q*.5+.5;
    q.z-=.000026;
    return mix(texture(riverDepth,q),1.,smoothstep(.968,1.,edge));
  }
`

export function solarView(toSun) {
  const up = new T.Vector3(0, 1, 0)
  const side = new T.Vector3().crossVectors(up, toSun).normalize().applyAxisAngle(toSun, 0.486)
  up.crossVectors(toSun, side)
  const center = side.clone().multiplyScalar(376).addScaledVector(up, 172)
  const view = new T.OrthographicCamera(-1440, 1440, 480, -480, 1, 4021)
  view.up.copy(up)
  view.position.copy(center).addScaledVector(toSun, 1360)
  view.lookAt(center)
  view.updateMatrixWorld()
  return view
}

export function riverSun(renderer, toSun, directional) {
  const width = Math.min(renderer.capabilities.maxTextureSize, compact ? 3584 : 6144)
  const height = Math.ceil(width / 3)
  const buffer = shadowTarget(width, height)
  const map = buffer.depthTexture
  const lens = solarView(toSun)
  const projection = new T.Matrix4().multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse)
  const world = new T.Scene()
  const solid = new T.MeshBasicMaterial({ colorWrite: false, side: T.BackSide })
  const grade = new T.MeshBasicMaterial({
    colorWrite: false,
    side: T.FrontSide,
    polygonOffset: true,
    polygonOffsetFactor: 1.45,
    polygonOffsetUnits: 2,
  })
  const uniforms = {
    riverDepth: { value: map },
    riverProjection: { value: projection },
    sunStep: { value: 2880 / width },
  }
  const layer = new T.Scene(), written = new Set()
  layer.matrixWorldAutoUpdate = false
  layer.overrideMaterial = solid
  lens.layers.enable(1)
  let dirty = true, pending = false, epoch = 0
  function reset() {
    epoch++
    pending = true
    if (directional) renderer.shadowMap.needsUpdate = true
    written.clear()
    dirty = true
  }
  renderer.domElement.addEventListener('webglcontextrestored', reset)
  function gather(root) {
    root.updateMatrixWorld()
    root.traverseVisible((obj) => {
      if (!obj.isMesh || obj.userData.moving) return
      if (!obj.userData.sunCaster && !obj.material.userData?.sunCaster) return
      const material = obj.userData.sunCaster === 'terrain' ? grade : solid
      const caster = obj.isInstancedMesh
        ? new T.InstancedMesh(obj.geometry, material, 0)
        : new T.Mesh(obj.geometry, material)
      if (obj.isInstancedMesh) {
        caster.instanceMatrix = obj.instanceMatrix
        caster.count = obj.count
      }
      caster.matrixAutoUpdate = false
      caster.matrix.copy(obj.matrixWorld)
      world.add(caster)
    })
  }
  function bake() {
    if (!dirty) return
    const previous = renderer.getRenderTarget()
    const refresh = renderer.shadowMap.needsUpdate
    try {
      renderer.shadowMap.needsUpdate = false
      renderer.setRenderTarget(buffer)
      renderer.render(world, lens)
      dirty = false
    } finally {
      renderer.setRenderTarget(previous)
      renderer.shadowMap.needsUpdate = refresh
    }
  }
  const town = [], sheets = [], river = []
  const double = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide })
  function expose(active) {
    pending = false
    for (const job of active.values()) for (const { block } of job.pieces ?? []) {
      if (!block?.mounted) continue
      for (const mesh of block.group.children) {
        const page = mesh.userData.source?.page
        if (!page?.cast || mesh.userData.sunEpoch === epoch) continue
        const focused = page.cast === 'directional' || page.cast === 'both'
        if (focused && renderer.shadowMap.needsUpdate) {
          pending = true
          continue
        }
        const key = mesh.userData.source.site + ':' + page.url
        mesh.userData.sunEpoch = epoch
        if (written.has(key)) continue
        written.add(key)
        if (focused) {
          const side = mesh.material.shadowSide ?? mesh.material.side
          if (side === T.DoubleSide) sheets.push(mesh)
          else town.push(mesh)
        }
        if (page.cast !== 'directional') river.push(mesh)
      }
    }
    if (river.length) {
      bake()
      add(river, buffer, lens)
    }
    if (town.length) add(town, directional.map, directional.camera)
    if (sheets.length) add(sheets, directional.map, directional.camera, double)
  }

  function distantCost(page) {
    return written.has(page.url) ? 0 : page.shadows ?? 0
  }

  function horizon(page, mesh) {
    if (mesh.userData.sunEpoch === epoch) return
    if (written.has(page.url)) {
      mesh.userData.sunEpoch = epoch
      return
    }
    bake()
    const { start, count } = mesh.geometry.drawRange
    mesh.geometry.setDrawRange(0, page.shadows * 3)
    try {
      add([mesh], buffer, lens)
      mesh.userData.sunEpoch = epoch
      written.add(page.url)
      return true
    } finally {
      mesh.geometry.setDrawRange(start, count)
    }
  }

  function add(meshes, target, eye, material = solid) {
    layer.overrideMaterial = material
    layer.children = meshes
    const previous = renderer.getRenderTarget()
    const previousState = layer.children.map(mesh => [mesh.instanceColor, mesh.visible, mesh.count])
    const refresh = renderer.shadowMap.needsUpdate, original = renderer.autoClear
    try {
      for (const mesh of layer.children) {
        if (mesh.isInstancedMesh) {
          mesh.instanceColor = null
          if (mesh.userData.filterReflection) mesh.count = mesh.userData.source.page.count
        }
        mesh.visible = true
      }
      renderer.shadowMap.needsUpdate = renderer.autoClear = false
      renderer.setRenderTarget(target)
      renderer.render(layer, eye)
    } finally {
      for (let i = 0; i < previousState.length; i++) {
        const mesh = layer.children[i]
        const [color, visible, count] = previousState[i]
        if (mesh.isInstancedMesh) {
          mesh.instanceColor = color
          mesh.count = count
        }
        mesh.visible = visible
      }
      layer.children.length = 0
      renderer.setRenderTarget(previous)
      renderer.autoClear = original
      renderer.shadowMap.needsUpdate = refresh
    }
  }
  return { uniforms, gather, bake, expose, horizon, distantCost, reset, get pending() { return pending } }
}
