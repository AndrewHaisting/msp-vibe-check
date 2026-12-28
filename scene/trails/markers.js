import * as T from 'three'
import { toSun } from '../environment/sky.js'
import { nearDetail } from '../detail.js'
import { poolsGLSL } from '../environment/path-light.js'
import { sunGLSL } from '../environment/sun.js'
import { hazeGLSL } from '../environment/haze.js'

export function lettering(ctx, text, x, y, width, height, tint, weight = 700) {
  ctx.save()
  ctx.font = weight + ' 100px Arial, sans-serif'
  ctx.fillStyle = tint
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.translate(x, y + height * 0.5)
  ctx.scale(width / ctx.measureText(text).width, height / 71)
  ctx.fillText(text, 0, 0)
  ctx.restore()
}

export function signFrame(x = 0, z = 0, dx = 0, dz = 1) {
  const len = Math.hypot(dx, dz)
  dx /= len
  dz /= len
  const rotate = ([u, y, t]) => [u * dz + t * dx, y, t * dz - u * dx]
  return (tile, position, width, height, nx, nz, glow = 0, roll = 0) => {
    const ca = Math.cos(roll),
      sa = Math.sin(roll)
    const [u, y, v] = rotate(position)
    tile(
      [x + u, y, z + v],
      rotate([nz * ca * width, sa * width, -nx * ca * width]),
      rotate([-nz * sa * height, ca * height, nx * sa * height]),
      glow,
    )
  }
}

const vertexShader = `
  attribute float emission;
  varying vec3 site;
  varying vec3 sheet;
  void main() {
    site=position;
    sheet=vec3(uv,emission);
    gl_Position=projectionMatrix*(modelViewMatrix*vec4(site,1.));
  }`
const fragmentShader =
  sunGLSL +
  poolsGLSL +
  `
  uniform sampler2D ink;
  uniform vec3 sun;
  uniform float night;
  varying vec3 site;
  varying vec3 sheet;
  void main(){
    vec4 coat=texture2D(ink,sheet.xy);
    vec3 normal=normalize(cross(dFdx(site),dFdy(site)));
    if(coat.a<.39) discard;
    vec3 light=vec3(.45,.51,.6)+vec3(1.45,1.12,.86)*max(0.,dot(normal,sun))*pathSun(site,normal);
    vec3 lamp=vec3(.076,.119,.2)+sheet.z+vec3(.91,.52,.28)*pathExposure(site.xz).y;
    vec3 color=coat.rgb*mix(light,lamp,night);
    float d=distance(site,cameraPosition)*` +
  hazeGLSL +
  `;
    color=mix(mix(vec3(.476,.621,.712),vec3(.012,.026,.066),night),color,exp(-d*d));
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

export function markers(scene, night) {
  const images = new Map()
  function stamp(key, width, height, draw) {
    if (images.has(key)) return images.get(key).place
    const panels = []
    const place = (center, right, up, glow = 0) => panels.push({ center, right, up, glow })
    images.set(key, { width, height, draw, panels, place })
    return place
  }
  function print(blocks, w, h) {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    const vertices = [],
      faces = []
    for (const { x, y, width, height, draw, panels } of blocks) {
      ctx.save()
      ctx.translate(x, y)
      ctx.beginPath()
      ctx.rect(0, 0, width, height)
      ctx.clip()
      draw(ctx, width, height)
      ctx.restore()
      for (const { center, right, up, glow } of panels) {
        const start = vertices.length / 6
        for (const [u, v] of [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ]) {
          for (let j = 0; j < 3; j++) vertices.push(center[j] + (u - 0.5) * right[j] + (v - 0.5) * up[j])
          vertices.push((x + 0.5 + u * (width - 1)) / w, 1 - (y + 0.5 + (1 - v) * (height - 1)) / h, glow)
        }
        faces.push(start, start + 1, start + 2, start, start + 2, start + 3)
      }
    }
    const texture = new T.CanvasTexture(canvas)
    texture.colorSpace = T.SRGBColorSpace
    texture.anisotropy = 4
    const geo = new T.BufferGeometry()
    const data = new T.InterleavedBuffer(new Float32Array(vertices), 6)
    geo.setAttribute('position', new T.InterleavedBufferAttribute(data, 3, 0))
    geo.setAttribute('uv', new T.InterleavedBufferAttribute(data, 2, 3))
    geo.setAttribute('emission', new T.InterleavedBufferAttribute(data, 1, 5))
    geo.setIndex(faces)
    const stock = new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        ...scene.userData.sun,
        night,
        ink: { value: texture },
        sun: { value: toSun },
        pathLight: { value: scene.userData.pathLight },
      },
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -3,
    })
    const mesh = new T.Mesh(nearDetail(geo, 450), stock)
    mesh.name = 'River trail · signs and markings'
    scene.add(mesh)
  }
  function finish() {
    const gap = 6
    const queue = [...images.values()].filter((e) => e.panels.length).sort((a, b) => b.height - a.height)
    let x = gap,
      y = gap,
      w = 0,
      h = 0,
      page = []
    for (const e of queue) {
      if (x + e.width + gap > 2048) {
        x = gap
        y = h
        if (y + e.height + gap > 2048) {
          print(page, w, h)
          page = []
          y = gap
          w = h = 0
        }
      }
      page.push({ ...e, x, y })
      x += e.width + 2 * gap
      w = Math.max(w, x - gap)
      h = Math.max(h, y + e.height + 2 * gap)
    }
    if (page.length) print(page, w, h)
  }
  return { stamp, finish }
}
