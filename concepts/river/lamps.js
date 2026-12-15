import * as T from 'three'
import { batch, V } from './model.js'
import { directions, grade, outer, station } from './alignment.js'

// Small high-intensity lenses drop below pixel size in a broad river view.
// Give the glass a faint scatter lobe that stays anchored to its fitting and
// can be occluded by a flange. Bloom of the bright core happens in film.js.
export function lamps(parent) {
  const details = batch(parent)
  const lens = new T.MeshStandardMaterial({ color: 0xbfc3c2, roughness: 0.2, metalness: 0.16 })
  const glow = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
   varying vec3 tint;
   varying vec2 offset;
   void main(){

     offset=position.xy*2.;
     vec4 eye=modelViewMatrix*instanceMatrix[3];
     float w=length(instanceMatrix[0].xyz);
     tint=instanceColor*mix(.29,1.,smoothstep(1.,17.,-eye.z));
     eye.xy+=position.xy*max(w,-.006*eye.z);
     eye.z+=min(.165,.1*w);
     gl_Position=projectionMatrix*eye;
   }`,
    fragmentShader: `
   varying vec3 tint;
   varying vec2 offset;
   void main(){
    float r=length(offset);
    float air=pow(max(.0,1.-r),3.);
    float glow=.22*air+1.21*exp(-12.*r);
    // Very small diffraction tails, with the lens itself as their origin.
    float axis=min(abs(offset.x),abs(offset.y));
    glow+=.079*exp(-.12*axis*axis/(.00006+fwidth(r)*.004)-4.*r)*air;
    gl_FragColor=vec4(tint*glow,1.);
   }`,
  })
  const plane = new T.PlaneGeometry()
  function flare(x, y, z, w, color, intensity = 1) {
    details.place(
      plane,
      glow,
      V(x, y, z),
      V(w, w, w),
      undefined,
      new T.Color(color).multiplyScalar(intensity),
    )
  }
  function finish() {
    details.finish()
    const auras = parent.children.filter((o) => o.material === glow)
    for (const obj of auras) obj.castShadow = obj.receiveShadow = false
    return (dark) => {
      for (const obj of auras) obj.visible = dark
      // The lens colour comes from the instance tint.
      lens.emissive.setScalar(dark ? 19 : 0)
    }
  }
  lens.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
       totalEmissiveRadiance*=vColor.rgb;`,
    )
  }
  return { details, lens, flare, finish }
}

export function channelLights(lights, m) {
  const {
    details: { box, beam, place },
    lens,
    flare,
  } = lights
  const rim = new T.CylinderGeometry(0.146, 0.156, 0.041, 12)
  const fresnel = new T.CylinderGeometry(0.116, 0.116, 0.172, 16)
  const cap = V(1, 1, 1)
  for (const side of directions) {
    const x = side * (outer + 0.32)
    for (const i of [4, 12.5, 21]) {
      const z = station(i),
        y = grade(z) - 2.958
      const color = i === 12.5 ? 0x18ffc3 : 0xff1b0d
      box(m.dark, x, y + 0.351, z, 0.391, 0.075, 0.398)
      box(m.girder, x, y + 0.236, z, 0.172, 0.222, 0.178, 0x4c5458)
      for (const d of directions) {
        place(rim, m.dark, V(x, y + d * 0.109, z), cap)
        for (const u of directions) {
          const a = x + 0.104 * d,
            b = z + 0.104 * u
          beam(m.girder, [a, y - 0.129, b], [a, y + 0.123, b], 0.017, true)
        }
      }
      place(fresnel, lens, V(x, y, z), cap, undefined, color)
      flare(x, y, z, 1.45, color, 1.96)
    }
  }
}
