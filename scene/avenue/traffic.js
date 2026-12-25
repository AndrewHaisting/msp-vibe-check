import * as T from 'three'
import { compact } from '../quality.js'
import { cloudProjection, toSun } from '../sky.js'
import { hazeGLSL } from '../haze.js'
import cityDepth from '../city-depth.glsl'
import headlights from './headlights.glsl'
import { vehicleGeometry } from './coachwork.js'
import { trafficPlan, follow, fleet } from './flow.js'
import { footprints } from './footprints.js'

const vertexShader = `
  #include <common>
  #include <shadowmap_pars_vertex>
  attribute vec4 finish;
  attribute vec2 axle;
  attribute vec3 spin;
  varying vec3 surfacePoint, face, site, forward;
  varying vec4 coat;
  varying float fade;
  void main() {
    vec3 p=position;
    vec3 n=normal;
    if(axle.x>0.){
      mat2 wheel=mat2(spin.x,spin.y,-spin.y,spin.x);
      p.yz=axle+wheel*(p.yz-axle);
      n.yz=wheel*n.yz;
    }
    vec4 worldPosition=instanceMatrix*vec4(p,1.);
    surfacePoint=p;
    site=worldPosition.xyz;
    forward=instanceMatrix[2].xyz;
    face=mat3(instanceMatrix)*n;
    coat=finish;
    if(finish.a==1.)coat.rgb*=instanceColor;
    fade=spin.z;
    vec4 mvPosition=viewMatrix*worldPosition;
    gl_Position=projectionMatrix*mvPosition;
    vec3 transformedNormal=mat3(viewMatrix)*face;
    #include <shadowmap_vertex>
  }`

const fragmentShader = `
  #include <common>
  #include <packing>
  #include <bsdfs>
  #include <lights_pars_begin>
  #include <shadowmap_pars_fragment>
  #include <shadowmask_pars_fragment>
  ${cityDepth}
  ${headlights.replace('HAZE',hazeGLSL)}
`

function vehicles(parent, material, style, maximum, distant) {
  const geometry = vehicleGeometry(style, distant)
  const spin = new T.InstancedBufferAttribute(new Float32Array(3 * maximum), 3)
  geometry.setAttribute('spin', spin)
  const mesh = new T.InstancedMesh(geometry, material, maximum)
  mesh.name = 'Hennepin · ' + style
  mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(3 * maximum), 3)
  for (const attr of [mesh.instanceColor, mesh.instanceMatrix, spin]) attr.setUsage(T.DynamicDrawUsage)
  mesh.receiveShadow = true
  mesh.frustumCulled = false
  parent.add(mesh)
  return { mesh, spin }
}

export function traffic(parent, maps, shadows, night) {
  const plan = trafficPlan()
  const material = new T.ShaderMaterial({
    defines: cloudProjection,
    vertexShader,
    fragmentShader,
    lights: true,
    side: T.DoubleSide,
    uniforms: {
      ...T.UniformsUtils.clone(T.UniformsLib.lights),
      ...shadows.uniforms, heights: shadows.roofs, cloudField: maps.cloudField,
      toSun: { value: toSun }, night,
    },
  })
  const draws = []
  for (const style in fleet) {
    const cars = plan.filter(car => car.style === style)
    const near = vehicles(parent,material,style,cars.length,false)
    draws.push(near)
    // One coach and two vans can keep the same detail all the way.
    const far = cars.length < 3 ? near : vehicles(parent,material,style,cars.length,true)
    if (near !== far) draws.push(far)
    for (const car of cars) {
      car.near = near
      car.far = far
    }
  }
  const contact = footprints(parent, plan.length, night)
  const pos = new T.Vector3(), forward = new T.Vector3(), left = new T.Vector3(), normal = new T.Vector3()
  const up = new T.Vector3(0,1,0)
  const basis = new T.Matrix4(), tone = new T.Color()
  const clip = new T.Matrix4(), frustum = new T.Frustum(), sphere = new T.Sphere()
  return (camera, time, warming) => {
    const eye = camera.position
    const lens = camera.projectionMatrix.elements[5]
    const fine = (compact ? 39 : 48) * lens
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    for (const row of draws) row.mesh.count = 0
    contact.reset()
    if (warming || Math.abs(eye.x-60)<1610 && Math.abs(eye.z)<1970 && eye.y<1640) {
      for (const car of plan) {
        follow(car, time, pos, forward)
        const distance = eye.distanceTo(pos)
        const fade = car.opacity * (1 - T.MathUtils.smoothstep(distance, 1060, 1510))
        if (fade <= 0 && !warming) continue
        sphere.center.copy(pos)
        sphere.radius = car.shape.length*.6 + (night.value ? 20 : 5)
        if (!warming && !frustum.intersectsSphere(sphere)) {
          sphere.center.y *= -1
          if (!frustum.intersectsSphere(sphere)) continue
        }
        left.crossVectors(up, forward).normalize()
        normal.crossVectors(forward, left)
        basis.makeBasis(left, normal, forward).setPosition(pos)
        const row = distance < fine ? car.near : car.far
        const i = row.mesh.count++
        row.mesh.setMatrixAt(i, basis)
        row.mesh.setColorAt(i, tone.set(car.tint))
        row.spin.setXYZ(i, Math.cos(car.turn), Math.sin(car.turn), fade)
        if (distance < 620 || warming) contact.add(pos, forward, car, fade)
      }
    }
    for (const { mesh, spin } of draws) {
      mesh.visible = mesh.count > 0
      if (!mesh.visible) continue
      spin.needsUpdate = mesh.instanceColor.needsUpdate = mesh.instanceMatrix.needsUpdate = true
    }
    contact.finish()
  }
}
