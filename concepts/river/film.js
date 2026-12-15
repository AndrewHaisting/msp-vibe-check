import * as T from 'three'

// Keep physical materials, the dome, reflected light and signage in one linear
// radiance space until the final pass. All targets are shared across viewpoints.
const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main(){
    vUv = position.xy * .5 + .5;
    gl_Position = vec4(position.xy,0.,1.);
  }`
const downsample = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D image;
  uniform vec2 texel;
  uniform float threshold;
  void main(){
    if(threshold>0.) {
      // The half-resolution pixel center covers a 2x2 block.
      vec3 c=min(vec3(12.),texture2D(image,vUv).rgb);
      float bright=max(max(c.r,c.g),c.b);
      gl_FragColor=vec4(c*smoothstep(threshold*.53,threshold,bright),1.);
    } else {
      // Four bilinear reads at ±2/3 give equal weight to each texel
      // of the next 3x3 block before the next diffusion pass.
      vec2 a=texel*(2./3.),b=vec2(a.x,-a.y);
      gl_FragColor=.25*(texture2D(image,vUv+a)+texture2D(image,vUv-a)+
                         texture2D(image,vUv+b)+texture2D(image,vUv-b));
    }
  }`

// A separable five-tap kernel in nine bilinear reads. Blur each level
// before shrinking it again, so narrow sources leave a continuous halo.
const diffuse = /* glsl */ `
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
const composition = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D image,small,medium,large;
  uniform float night;
  // Soft shoulder with channel crosstalk for the highlights. Retain
  // separation between a hot filament, nearby painted enamel and its halo.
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
    // Diffuse subpixel edges before tone mapping. In daylight, favor
    // fine detail on bright paint and soften the high contrast in foliage.
    // At night, constrain diffusion to bright tubes and lamps.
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
    // Static interleaved noise keeps slow sky gradients from banding.
    float d=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    gl_FragColor.rgb+=(d-.5)*.0055;
  }`

// A device may support floating-point color without multisampling that
// format. Choose a sample count supported by both renderbuffers.
export function samples(renderer, hdr) {
  const gl = renderer.getContext()
  const supported = (format) => gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES)
  const color = supported(hdr ? gl.RGBA16F : gl.RGBA8)
  const depth = supported(gl.DEPTH_COMPONENT24)
  return [4, 2].find((n) => color?.includes(n) && depth?.includes(n)) || 0
}

export function film(renderer) {
  const capable = renderer.extensions.has('EXT_color_buffer_float')
  if (!capable) {
    renderer.toneMapping = T.ACESFilmicToneMapping
    return (scene, camera) => renderer.render(scene, camera)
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
  const target = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    samples: samples(renderer, capable),
    resolveDepthBuffer: false,
  })
  const scratch = () => new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false })
  const levels = [2, 6, 18].map((divisor) => ({ divisor, raw: scratch(), buffer: scratch() }))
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
  return (scene, camera, isNight) => {
    renderer.getDrawingBufferSize(size)
    target.setSize(size.x, size.y)
    night.value = Number(isNight)
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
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
}
