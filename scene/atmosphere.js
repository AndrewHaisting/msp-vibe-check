import * as T from 'three'
import { Water } from 'three/addons/objects/Water.js'
import { V, canvasMap, rand } from './model.js'
import skyURL from './assets/sky.webp'

export async function atmosphere(scene, renderer, m, fixtures) {
  const sun = new T.DirectionalLight(0xffe2b4, 3.8)
  const ambient = new T.HemisphereLight(0xcfe5ff, 0x9b8e7a, 1.7)
  sun.target.position.set(25, 5, 12)
  sun.position.copy(sun.target.position).add(V(-60, 78, 102))
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -112, right: 112, bottom: -94, top: 94, near: 4, far: 330 })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.00025
  sun.shadow.normalBias = 0.065
  sun.shadow.radius = 2
  scene.add(sun, sun.target, ambient)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const sky = await new T.TextureLoader().loadAsync(skyURL)
  sky.colorSpace = T.SRGBColorSpace
  sky.wrapS = T.RepeatWrapping
  const night = { value: 0 },
    time = { value: 0 }
  const dome = new T.Mesh(
    new T.SphereGeometry(1200, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { sky: { value: sky }, night, time },
      vertexShader: `
    varying vec3 ray;
    void main(){
      ray=position;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
      gl_Position.z=gl_Position.w;
    }`,
      fragmentShader: `
    varying vec3 ray;
    uniform sampler2D sky;
    uniform float night,time;
    void main(){
      vec3 d=normalize(ray);
      float h=max(0.,d.y);
      vec2 uv=vec2(.18+atan(d.x,-d.z)/6.283185+time*.00009,.505+asin(h)/3.14159);
      vec3 col=texture2D(sky,uv).rgb;
      vec3 afternoon=mix(vec3(.76,.787,.82),col*vec3(1.05,1.13,1.18),smoothstep(-.028,.07,h));
      float l=dot(col,vec3(.35,.52,.13));
      vec3 evening=vec3(.001,.004,.015)+vec3(.027,.037,.062)*pow(l,2.)+vec3(.03,.023,.02)*exp(-h*14.);
      gl_FragColor=vec4(mix(afternoon,evening,night),1.);
      #include <colorspace_fragment>
    }`,
    }),
  )
  dome.renderOrder = -1
  dome.frustumCulled = false
  scene.add(dome)

  // The reflected image comes from the same camera mirrored in the water.
  // Cache the planar pass while the viewer is stationary. Ripples move every frame.
  const water = new Water(new T.PlaneGeometry(1950, 1950), {
    textureWidth: 1024,
    textureHeight: 576,
    clipBias: 0.002,
  })
  water.rotation.x = -Math.PI / 2
  const shader = water.material
  const noise = new T.DataTexture(
    Uint8Array.from({ length: 256 * 256 }, () => rand() * 255),
    256,
    256,
    T.RedFormat,
  )
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.minFilter = noise.magFilter = T.LinearFilter
  noise.needsUpdate = true
  Object.assign(shader.uniforms, { time, night, ripple: { value: noise } })
  shader.fragmentShader = `
    uniform sampler2D mirrorSampler,ripple;
    uniform float time,night;
    varying vec4 mirrorCoord,worldPosition;
    float waves(vec2 p) {
      vec2 q=p*vec2(.72,1.25);
      return texture2D(ripple,(q*2.3+vec2(-time*.7,time*.24))/256.).r*.47
        +texture2D(ripple,(q*5.4+vec2(-time*1.64,-time*.34))/256.).r*.27
        +texture2D(ripple,(q*12.5+vec2(-time*3.8,time*.8))/256.).r*.15
        +texture2D(ripple,(p*.42-time*.07)/256.).r*.11;
    }
    void main(){
      vec3 view=cameraPosition-worldPosition.xyz;
      float dist=length(view);
      vec2 p=worldPosition.xz;
      vec2 uv=mirrorCoord.xy/mirrorCoord.w;
      float w=waves(p)-.5;
      vec2 slope=vec2(waves(p+15.)-.5,w);
      float scale=.066+.128*exp(-dist*.038);
      uv+=slope*vec2(.46,1.)*scale;
      float smear=.0015+.0025*abs(w);
      vec3 mirror=texture2D(mirrorSampler,uv).rgb*.56
        +texture2D(mirrorSampler,uv+vec2(0.,smear)).rgb*.22
        +texture2D(mirrorSampler,uv-vec2(0.,smear)).rgb*.22;
      float fresnel=pow(1.-clamp(normalize(view).y-w*.15,0.,1.),3.);
      float shade=smoothstep(38.,41.,p.x)*(1.-smoothstep(78.,82.,p.x));
      vec3 river=mix(vec3(.027,.044,.039),vec3(.0008,.002,.004),night)*(1.-.88*shade);
      vec3 reflected=mirror*vec3(.74,.84,.85);
      gl_FragColor=vec4(mix(river,reflected,.27+.47*fresnel)*(1.+w*.38),1.);
      #include <colorspace_fragment>
    }`
  const reflect = water.onBeforeRender
  let last = '',
    stamp = -100,
    lighting
  water.onBeforeRender = function (r, s, c) {
    const key = c.matrixWorld.elements.join() + c.projectionMatrix.elements.join() + night.value
    if (key === last && time.value - stamp < 0.5) return
    last = key
    stamp = time.value
    reflect.call(this, r, s, c)
  }
  scene.add(water)
  const glow = canvasMap(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.1, '#ffedb67a')
    g.addColorStop(0.37, '#ffcb6938')
    g.addColorStop(1, '#ffbc6600')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  const lamps = new T.Group()
  const aura = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color: 0xff7022,
      opacity: 0.34,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  )
  aura.position.set(0.58, 20.6, 1.8)
  aura.scale.set(26, 22, 1)
  lamps.add(aura)
  const glowMat = new T.SpriteMaterial({
    map: glow,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
  for (const xyz of fixtures) {
    const s = new T.Sprite(glowMat)
    s.position.set(...xyz)
    s.scale.setScalar(2.05)
    lamps.add(s)
  }
  const accent = new T.PointLight(0xff943c, 96, 23)
  accent.position.set(2, 15, 4)
  lamps.add(accent)
  for (const x of [39, 60, 81]) {
    const flood = new T.PointLight(0xffaf53, 154, 24)
    flood.position.set(x, 15, -16)
    lamps.add(flood)
  }
  scene.add(lamps)
  return (t, n) => {
    time.value = t
    if (n === lighting) return
    lighting = n
    night.value = Number(n)
    lamps.visible = n
    m.light.color.setScalar(n ? 4 : 1)
    sun.intensity = n ? 0.19 : 4.45
    sun.color.set(n ? 0xa1beff : 0xffe1b0)
    ambient.intensity = n ? 0.28 : 1.45
    ambient.color.set(n ? 0x90c7ff : 0xd9eaff)
    scene.fog = new T.FogExp2(n ? 0x172337 : 0xd3d8df, n ? 0.00158 : 0.00099)
  }
}
