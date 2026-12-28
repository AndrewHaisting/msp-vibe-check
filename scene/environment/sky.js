import { environment } from './calendar.js'
import * as T from 'three'
import { earthShader } from './earth.js'
import { globeView, globeEdge, range } from '../globe.js'
import { V } from '../model.js'

export const toSun = environment.light
const sunU = Math.atan2(toSun.x, -toSun.z) / (2 * Math.PI)
const offsets = [0.607 - sunU, 0.566 - sunU]
const altitude = T.MathUtils.radToDeg(Math.asin(toSun.y))
const shift = (altitude / 13 - 1) / (1 - altitude / 90)
export const cloudProjection = {
  CLOUD_OFFSET: offsets[0].toFixed(7),
  CLOUD_STRETCH: shift.toFixed(7),
}

const w = 512,
  h = 256,
  half = h / 2

function cloudRow(x, y) {
  const theta = ((x + 0.5) / w - 0.5) * 2 * Math.PI
  const facing =
    (toSun.x * Math.cos(theta) + toSun.z * Math.sin(theta)) / Math.hypot(toSun.x, toSun.z)
  const v = (y - half + 0.5) / half
  const k = shift * T.MathUtils.smoothstep(facing, 0, 1)
  return half - 1 - Math.floor((half * v) / (1 + k * (1 - v)))
}

function probesFor(image) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = half
  const ctx = canvas.getContext('2d')
  ctx.drawImage(image, 0, 0, w, half)
  const encoded = ctx.getImageData(0, 0, w, half).data
  return [skyProbe(encoded, 0), skyProbe(encoded, 1)]
}

function skyProbe(encoded, index) {
  const probe = new Uint16Array(w * h * 4)
  const ground = [0.153, 0.137, 0.109]
  const tint = index ? [0.44, 0.6, 0.98] : [1, 0.985, 0.96]
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const dst = (y * w + x) * 4
      const u = (x + Math.floor(w * (0.75 + offsets[index]))) % w
      const row = index || y < half ? h - 1 - y : cloudRow(x, y)
      const src = (row * w + u) * 4
      const lum =
        y < half
          ? 0
          : (0.2126 * encoded[src] + 0.7152 * encoded[src + 1] + 0.0722 * encoded[src + 2]) / 255
      for (let k = 0; k < 3; k++) {
        const v =
          y < half ? 0 : Math.min(1, (lum - 0.158) * 1.25 + (encoded[src + k] / 255 - lum) / 3)
        const radiance =
          y < half
            ? ground[k] * (0.55 + (0.45 * y) / half)
            : Math.min(5, (2 * v * v) / (1.001 - v * v))
        probe[dst + k] = T.DataUtils.toHalfFloat(tint[k] * radiance)
      }
      probe[dst + 3] = T.DataUtils.toHalfFloat(1)
    }
  const map = new T.DataTexture(probe, w, h, T.RGBAFormat, T.HalfFloatType)
  map.mapping = T.EquirectangularReflectionMapping
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

function environmentMaps(renderer, image) {
  if (!renderer.extensions.has('EXT_color_buffer_float')) return [null, null]
  const filter = new T.PMREMGenerator(renderer)
  const maps = probesFor(image).map(source => {
    const target = filter.fromEquirectangular(source)
    source.dispose()
    return target.texture
  })
  filter.dispose()
  return maps
}

export function skyDome(scene, renderer, night, time, maps, illumination) {
  const sky = maps.cloudField.value
  let probes = environmentMaps(renderer, illumination)
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    probes = environmentMaps(renderer, illumination)
    light(night.value)
  })
  const uniforms = {
    ...maps,
    geographyFrame: { value: new T.Matrix4() },
    tangent: { value: 1 },
    metres: { value: 0 },
    sky: { value: sky },
    offset: { value: offsets[0] },
    night,
    time,
    toSun: { value: toSun },
  }
  const dome = new T.Mesh(
    new T.SphereGeometry(1200, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `
      varying vec3 ray;
      void main() {
        ray=position;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position.z=gl_Position.w;
      }`,
      fragmentShader: `
      uniform sampler2D sky;
      uniform float time, night, offset, metres;
      uniform vec3 toSun;
      varying vec3 ray;
      ${earthShader}
      vec3 lowSky(vec3 d) {
        float h=max(0.,d.y);
        vec3 dir=normalize(d-vec3(.8,0.,-.56)*(.003*sin(.065*time)+.0045*sin(.021*time))*h);
        vec2 uv=vec2(atan(dir.x,-dir.z)/6.283185+offset,asin(max(0.,dir.y))*.63662);
        float facing=dot(normalize(dir.xz+vec2(1e-6)),normalize(toSun.xz));
        uv.y/=1.+${shift.toFixed(6)}*(1.-uv.y)*smoothstep(0.,1.,facing)*(1.-night);
        uv.y=1.-uv.y;
        vec2 dx=dFdx(uv),dy=dFdy(uv);
        dx.x-=round(dx.x);dy.x-=round(dy.x);
        vec3 raw=textureGrad(sky,uv,dx,dy).rgb;
        float l=dot(raw,vec3(.2126,.7152,.0722));
        vec3 enc=clamp((l-.158)*1.25+(raw-l)/3.,0.,1.);
        vec3 light=min(vec3(22.),2.*enc*enc/(1.001-enc*enc));
        float glare=pow(max(0.,dot(d,toSun)),9.);
        float horizon=exp(-h*11.);
        float blue=smoothstep(.1,.58,light.b-light.r);
        vec3 day=pow(light,vec3(1.31))*mix(vec3(1.18,.88,.69),vec3(.493,.694,1.016),blue)*.557;
        day=mix(day,vec3(1.8,1.17,.75),.31*horizon);
        day+=vec3(1.,.54,.19)*glare*.32;
        float cloud=dot(light,vec3(.24,.66,.10));
        vec3 dusk=mix(vec3(.064,.095,.155),vec3(.004,.014,.046),1.-exp(-h*6.3));
        dusk+=vec3(.097,.038,.019)*exp(-h*13.);
        dusk*=clamp(.32+.69*pow(cloud,1.65),.46,2.);
        dusk+=vec3(.028,.009,.006)*pow(max(.0,cloud-.98),1.3)*exp(-h*3.5);
        dusk+=vec3(.09,.042,.018)*glare;
        return mix(day,dusk,night);
      }
      void main() {
        vec3 d=normalize(ray);
        vec3 skyColor=cameraPosition.y<12300. ? lowSky(d) : vec3(0.);
        float area=metres/clamp(-d.y,.42,1.);
        float weight=smoothstep(1.85,11.,area);
        gl_FragColor=vec4(earthView(d, skyColor),weight);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  )
  dome.renderOrder = 2
  dome.frustumCulled = false
  const filter = new T.Mesh(
    dome.geometry,
    new T.ShaderMaterial({
      vertexShader: dome.material.vertexShader,
      fragmentShader: dome.material.fragmentShader,
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      transparent: true,
      depthFunc: T.GreaterDepth,
    }),
  )
  filter.layers.set(1)
  filter.frustumCulled = false
  filter.renderOrder = 30
  scene.add(dome, filter)
  function focus(eye) {
    uniforms.tangent.value = globeView(eye, uniforms.geographyFrame.value)
    const metres =
      (2 * eye.position.y) / (eye.projectionMatrix.elements[5] * renderer.domElement.height)
    uniforms.metres.value = metres
    const nearby = range(eye.position) < globeEdge && metres < 11
    filter.visible = metres > 0.77 && nearby
    return nearby
  }
  function light(isNight) {
    const k = Number(isNight)
    uniforms.offset.value = offsets[k]
    scene.environment = probes[k]
    scene.environmentIntensity = isNight ? 0.084 : 0.256
  }
  return { focus, light }
}
