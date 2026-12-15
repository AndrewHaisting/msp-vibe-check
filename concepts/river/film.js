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
  vec3 readGlow(vec2 at) {
    vec3 c = min(vec3(12.), texture2D(image,at).rgb);
    float bright = max(max(c.r,c.g),c.b);
    return c * smoothstep(threshold*.53, threshold+.001, bright);
  }
  void main(){
    vec2 r=texel*.94;
    vec3 c=readGlow(vUv+r)+readGlow(vUv-r);
    c+=readGlow(vUv+vec2(r.x,-r.y))+readGlow(vUv+vec2(-r.x,r.y));
    gl_FragColor=vec4(.25*c,1.);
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
    vec3 glow=.38*texture2D(small,vUv).rgb+.38*texture2D(medium,vUv).rgb+.38*texture2D(large,vUv).rgb;
    c+=mix(.038,.166,night)*glow;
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
  const levels = [4, 12, 36].map((divisor) => ({
    divisor,
    buffer: new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false }),
  }))
  const filter = pass(downsample, {
    image: { value: null },
    texel: { value: new T.Vector2() },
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
    for (const { divisor, buffer } of levels) {
      buffer.setSize(Math.ceil(size.x / divisor), Math.ceil(size.y / divisor))
      const u = filter.material.uniforms
      u.image.value = input.texture
      u.texel.value.set(1 / input.width, 1 / input.height)
      u.threshold.value = input === target ? (isNight ? 0.42 : 1.1) : 0
      renderer.setRenderTarget(buffer)
      renderer.render(filter, lens)
      input = buffer
    }
    renderer.setRenderTarget(null)
    renderer.render(merge, lens)
  }
}
