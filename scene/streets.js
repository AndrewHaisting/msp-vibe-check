import * as T from 'three'
import streetData from './assets/flight/streets.bin'
import { strokes } from './street-plan.js'
import { compact } from './quality.js'

// Concentrate texels around the bridge. The centre uses roughly .46 m
// per texel on desktop. The same texture reaches 3.3 km in each direction.
export const streetsUV = `
  vec2 streetPosition(vec2 p) {
    return asinh((p-vec2(13.2,141.))/310.)/asinh(3330./310.);
  }
`

// Draw the network once in survey space. Mips integrate footways, lamp
// pools and painted lines as they recede. The ground shader projects the
// result onto the terrain so streets can't clip or hover over hillsides.
export function streets(renderer) {
  const size = Math.min(renderer.capabilities.maxTextureSize, compact ? 2048 : 4096)
  const plan = new T.WebGLRenderTarget(size, size, {
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
    anisotropy: 4,
  })
  const { position, section, indices } = strokes(streetData)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('section', new T.Float32BufferAttribute(section, 4))
  geometry.setIndex(indices)
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    forceSinglePass: true,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      ${streetsUV}
      attribute vec4 section;
      varying vec4 strip;
      varying float station;
      void main(){
        station=position.z;
        strip=section;
        gl_Position=vec4(streetPosition(position.xy),0.,1.);
      }`,
    fragmentShader: `
      varying vec4 strip;
      varying float station;

      float bar(float d, float width, float pixel) {
        return max(0.,min(.5*(width+pixel)-abs(d),min(width,pixel)))/pixel;
      }

      void main(){
        float w=abs(strip.x);
        float kind=strip.y;
        float edge=strip.z-w;
        float lanes=strip.w;
        vec2 pixel=max(vec2(.001),fwidth(vec2(strip.x,station)));
        float across=pixel.x, along=pixel.y;
        float shade, amber=0., beam=0.;
        float mask=clamp(.5+edge/across,0.,1.);
        if (kind>7.5) {
          // Crosswalks over the paved network.
          shade=.78;
          mask*=mix(bar(mod(station,1.45)-.725,.56,along),.38,smoothstep(.5,1.4,along));
        } else if (kind<2.5) {
          shade=kind>1.5?.32:.586;
          if (kind>1.5) amber=.77*bar(w,.114,across);
        } else {
          float verge=kind>4.5&&kind<5.5?.44:(kind<3.5?.36:1.3);
          float outer=clamp(.5+(edge+verge)/across,0.,1.);
          float rim=bar(edge,.255,across);
          float wear=1.-.055*cos(strip.x*3.5)*(1.-smoothstep(.22,1.72,across));
          shade=mix(.53,kind>4.5?.36:.398,mask)*wear+.13*rim;
          mask=outer;
          if (kind>4.5) {
            float n=max(1.,abs(lanes));
            float lane=(2.*strip.z-1.13)/n;
            float d=mod(edge-.565+lane*.5,lane)-.5*lane;
            float dash=mix(bar(mod(station,11.)-5.5,3.25,along),.295,smoothstep(4.,9.,along));
            float line=bar(edge-.53,.16,across);
            line+=bar(d,.16,across)*dash*smoothstep(.6,1.,edge);
            shade=mix(shade,.89,min(1.,line));
            if (lanes>1.) amber=bar(w,kind<5.5?.176:.285,across);
          }
          vec2 delta=vec2(edge-1.3,mod(station,27.)-13.5);
          beam=exp(-dot(delta,delta)*.025)*(kind>5.5?.74:.59);
        }
        gl_FragColor=vec4(shade,amber,beam,mask);
      }`,
  })
  const scene = new T.Scene()
  const mesh = new T.Mesh(geometry, material)
  mesh.frustumCulled = false
  scene.add(mesh)
  const camera = new T.Camera()
  let dirty = true
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    dirty = true
  })
  return {
    map: { value: plan.texture },
    bake() {
      if (!dirty) return
      dirty = false
      const target = renderer.getRenderTarget()
      const refresh = renderer.shadowMap.needsUpdate
      renderer.shadowMap.needsUpdate = false
      const color = renderer.getClearColor(new T.Color())
      const alpha = renderer.getClearAlpha()
      renderer.setRenderTarget(plan)
      renderer.setClearColor(0, 0)
      renderer.render(scene, camera)
      renderer.setClearColor(color, alpha)
      renderer.setRenderTarget(target)
      renderer.shadowMap.needsUpdate = refresh
    },
  }
}
