import * as T from 'three'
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
    return mix(texture(riverDepth,q),1.,smoothstep(.922,1.,edge));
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

export function riverSun(renderer, toSun) {
  const width = Math.min(renderer.capabilities.maxTextureSize, compact ? 3584 : 6144)
  const height = Math.ceil(width / 3)
  const map = new T.DepthTexture(width, height, T.UnsignedShortType)
  map.minFilter = map.magFilter = T.LinearFilter
  map.compareFunction = T.LessEqualCompare
  const buffer = new T.WebGLRenderTarget(width, height, { format: T.RedFormat, depthTexture: map })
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
  let dirty = true
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    dirty = true
  })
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
  return { uniforms, gather, bake }
}
