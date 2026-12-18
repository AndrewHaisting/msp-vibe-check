import * as T from 'three'
import { V } from '../model.js'

// Ground small fittings whose feet are entirely inside a single sun
// shadow texel. Each entry follows the grade of the surface it touches.
export function contacts(parent) {
  const spots = []
  function at(x, y, z, w, l, yaw = 0, slope = 0) {
    const tilt = Math.atan(slope)
    const rotation = new T.Quaternion().setFromEuler(new T.Euler(0, 0, tilt))
      .multiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw))
    spots.push(new T.Matrix4().compose(V(x, y + 0.0015, z), rotation, V(w, 1, l)))
  }
  function finish() {
    if (!spots.length) return
    const geometry = new T.PlaneGeometry().rotateX(-Math.PI / 2)
    const material = new T.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
      vertexShader: `
        varying vec2 corner;
        void main(){
          corner=position.xz*2.;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec2 corner;
        void main(){
          vec2 p=abs(corner);
          float r=mix(length(p),max(p.x,p.y),.57);
          float alpha=.23*(1.-smoothstep(.13,.99,r))+.53*(1.-smoothstep(.18,.4,r));
          gl_FragColor=vec4(.002,.002,.003,alpha);
        }`,
    })
    const shade = new T.InstancedMesh(geometry, material, spots.length)
    spots.forEach((matrix, i) => shade.setMatrixAt(i, matrix))
    shade.userData.skipReflection = true
    parent.add(shade)
  }
  return { at, finish }
}
