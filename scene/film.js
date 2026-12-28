import { compact } from './quality.js'
import * as T from 'three'

const vertexShader = `
  varying vec2 vUv;
  void main(){
    vUv = position.xy * .5 + .5;
    gl_Position = vec4(position.xy,0.,1.);
  }`
const downsample = `
  varying vec2 vUv;
  uniform sampler2D image;
  uniform vec2 texel;
  uniform float threshold;
  void main(){
    if(threshold>0.) {
      vec3 c=min(vec3(12.),texture2D(image,vUv).rgb);
      float bright=max(max(c.r,c.g),c.b);
      gl_FragColor=vec4(c*smoothstep(threshold*.53,threshold,bright),1.);
    } else {
      vec2 a=texel*(2./3.),b=vec2(a.x,-a.y);
      gl_FragColor=.25*(texture2D(image,vUv+a)+texture2D(image,vUv-a)+
                         texture2D(image,vUv+b)+texture2D(image,vUv-b));
    }
  }`

const diffuse = `
  uniform sampler2D image;
  uniform vec2 texel;
  varying vec2 vUv;
  vec3 row(vec2 at,vec2 dx) {
    return .375*texture2D(image,at).rgb+
      .3125*(texture2D(image,at+dx).rgb+texture2D(image,at-dx).rgb);
  }
  void main() {
    vec2 dx=vec2(texel.x*1.2,0.);
    vec2 dy=vec2(0.,texel.y*1.2);
    vec3 c=.375*row(vUv,dx)+.3125*(row(vUv+dy,dx)+row(vUv-dy,dx));
    gl_FragColor=vec4(c,1.);
  }`
const composition = `
  varying vec2 vUv;
  uniform sampler2D image,small,medium,large;
  uniform float night;
  vec3 film(vec3 light) {
    light *= mix(.99,1.30,night);
    float l=dot(light,vec3(.24,.67,.09));
    light=mix(light,vec3(l),.017+.17*smoothstep(.75,4.,l));
    vec3 y=(light*(2.21*light+.192))/(light*(2.17*light+.92)+.32);
    y+=vec3(.0014,.0023,.0034)*(1.-smoothstep(.012,.072,l));
    y=mix(pow(max(vec3(0.),y),vec3(1.085,1.067,1.052)),y,night);
    return clamp(y,0.,1.);
  }
  void main() {
    vec3 c = texture2D(image,vUv).rgb;
    vec2 a=vec2(mix(.43,.39,night))/vec2(textureSize(image,0));
    vec2 b=vec2(a.x,-a.y);
    vec3 blurred=.25*(texture2D(image,vUv+a).rgb+texture2D(image,vUv-a).rgb+
                      texture2D(image,vUv+b).rgb+texture2D(image,vUv-b).rgb);
    float luma=dot(blurred,vec3(.24,.67,.09));
    float day=.34*(1.-.64*smoothstep(.05,.52,luma));
    float hot=.47*smoothstep(.055,.54,max(max(blurred.r,blurred.g),blurred.b));
    c=mix(c,blurred,mix(day,hot,night));
    vec3 glow=.52*texture2D(small,vUv).rgb+.27*texture2D(medium,vUv).rgb+.22*texture2D(large,vUv).rgb;
    c+=mix(.038,.3,night)*glow;
    vec2 screen=2.*vUv-1.;
    c*=max(.74,1.-.125*dot(screen,screen));
    gl_FragColor=vec4(film(max(c,vec3(0.))),1.);
    #include <colorspace_fragment>
    float d=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    gl_FragColor.rgb+=(d-.5)*.0055;
  }`

export function colorTarget(renderer, multisample = !compact) {
  const gl = renderer.getContext()
  const hdr = renderer.extensions.has('EXT_color_buffer_float')
  const supported = format => gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES)
  const depth = multisample && supported(gl.DEPTH_COMPONENT24)
  function samples(format) {
    if (!depth) return 0
    const color = supported(format)
    return [4, 2].find(n => color?.includes(n) && depth.includes(n)) || 0
  }
  if (!hdr) return { type: T.UnsignedByteType, format: T.RGBAFormat, samples: samples(gl.RGBA8) }
  const packed = samples(gl.R11F_G11F_B10F), full = samples(gl.RGBA16F)
  if (packed < full) return { type: T.HalfFloatType, format: T.RGBAFormat, samples: full }
  return { type: T.UnsignedInt101111Type, format: T.RGBFormat, samples: packed }
}

export function film(renderer) {
  let warm = false, compiled = false
  renderer.domElement.addEventListener('webglcontextrestored', () => { warm = compiled = false })
  function prepare(draw, target = null) {
    draw.target = target
    draw.compile = (root, lens, scene) => {
      if (renderer.getContext().isContextLost()) return
      renderer.setRenderTarget(target)
      renderer.compile(root, lens, scene)
      renderer.setRenderTarget(null)
      renderer.getContext().flush()
      if (!scene) compiled = true
    }
    return draw
  }
  function paint(scene, camera) {
    if (warm) return renderer.render(scene, camera)
    if (!compiled) renderer.compile(scene, camera)
    for (const program of renderer.info.programs) program.getUniforms()
    const forced = []
    const seen = [new Set(), new Set()]
    scene.traverseVisible((obj) => {
      if (!obj.isMesh || !obj.frustumCulled || !obj.layers.test(camera.layers)) return
      const materials = seen[obj.isInstancedMesh ? 1 : 0]
      if (materials.has(obj.material)) return
      materials.add(obj.material)
      forced.push(obj)
      obj.frustumCulled = false
    })
    try {
      renderer.render(scene, camera)
      warm = true
    } finally {
      for (const obj of forced) obj.frustumCulled = true
    }
  }
  const capable = renderer.extensions.has('EXT_color_buffer_float')
  if (!capable) {
    renderer.toneMapping = T.ACESFilmicToneMapping
    return prepare(paint)
  }
  const quad = new T.BufferGeometry()
  quad.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  const lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const pass = (fragmentShader, uniforms) => {
    const mat = new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      depthTest: false,
      depthWrite: false,
    })
    const draw = new T.Mesh(quad, mat)
    draw.frustumCulled = false
    return draw
  }
  const { type, format, samples } = colorTarget(renderer)
  const target = new T.WebGLRenderTarget(1, 1, { type, format, samples, resolveDepthBuffer: false })
  const scratch = () => new T.WebGLRenderTarget(1, 1, { type, format, depthBuffer: false })
  const levels = (compact ? [3, 9, 21] : [2, 6, 18]).map((divisor) => ({
    divisor,
    raw: scratch(),
    buffer: scratch(),
  }))
  const source = { value: null },
    texel = { value: new T.Vector2() }
  const blur = pass(diffuse, { image: source, texel })
  const filter = pass(downsample, {
    image: source,
    texel,
    threshold: { value: 0 },
  })
  const night = { value: 0 }
  const merge = pass(composition, {
    image: { value: target.texture },
    small: { value: levels[0].buffer.texture },
    medium: { value: levels[1].buffer.texture },
    large: { value: levels[2].buffer.texture },
    night,
  })
  const size = new T.Vector2()
  function draw(scene, camera, isNight) {
    renderer.getDrawingBufferSize(size)
    target.setSize(size.x, size.y)
    night.value = Number(isNight)
    renderer.setRenderTarget(target)
    paint(scene, camera)
    let input = target
    for (const { divisor, raw, buffer } of levels) {
      buffer.setSize(Math.ceil(size.x / divisor), Math.ceil(size.y / divisor))
      source.value = input.texture
      raw.setSize(buffer.width, buffer.height)
      texel.value.set(1 / input.width, 1 / input.height)
      filter.material.uniforms.threshold.value = input === target ? (isNight ? 0.42 : 1.1) : 0
      renderer.setRenderTarget(raw)
      renderer.render(filter, lens)
      source.value = raw.texture
      texel.value.set(1 / raw.width, 1 / raw.height)
      renderer.setRenderTarget(buffer)
      renderer.render(blur, lens)
      input = buffer
    }
    renderer.setRenderTarget(null)
    renderer.render(merge, lens)
  }
  return prepare(draw, target)
}
