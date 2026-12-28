import * as T from 'three'
import { toSun } from '../environment/sky.js'
import { bindReveal, revealTest } from '../engine/reveal.js'
import { methods, styles, lettering, fitText } from './ink.js'
import { poolsGLSL } from '../environment/path-light.js'
import { sunGLSL } from '../environment/sun.js'
import { hazeGLSL } from '../environment/haze.js'

const vertexShader = `
  attribute float emission;
  attribute vec3 surveyAt;
  varying vec3 site;
  varying vec3 sheet;
  void main() {
    site=surveyAt;
    sheet=vec3(uv,emission);
    gl_Position=projectionMatrix*(viewMatrix*vec4(site,1.));
  }`
const fragmentShader =
  sunGLSL +
  poolsGLSL +
  `
  uniform sampler2D ink;
  uniform vec3 sun;
  uniform float night,presence;
  varying vec3 site;
  varying vec3 sheet;
  void main(){
    ${revealTest}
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

function paint(ctx, style) {
  if (typeof style !== 'object') return style
  const { type, points, stops } = style
  if (type !== 'createRadialGradient' && type !== 'createLinearGradient') throw Error('Invalid print style')
  const gradient = ctx[type](...points)
  for (const stop of stops) gradient.addColorStop(...stop)
  return gradient
}

export function paintBook({ width, height, blocks }) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  for (const block of blocks) {
    ctx.save()
    ctx.translate(block.x, block.y)
    ctx.beginPath()
    ctx.rect(0, 0, block.width, block.height)
    ctx.clip()
    for (const [name, ...args] of block.commands) {
      if (styles.has(name)) ctx[name] = paint(ctx, args[0])
      else if (methods.has(name)) ctx[name](...args)
      else if (name === 'lettering') lettering(ctx, ...args)
      else if (name === 'fitText') fitText(ctx, ...args)
      else throw Error('Unknown drawing command ' + name)
    }
    ctx.restore()
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

export function printMaterial(scene, night) {
  const stock = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      ...scene.userData.sun,
      night,
      presence: { value: 1 },
      ink: { value: null },
      sun: { value: toSun },
      pathLight: { value: scene.userData.pathLight },
    },
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -3,
  })
  stock.paint = paintBook
  stock.onBeforeRender = (renderer, scene, camera, geometry, mesh) => {
    bindReveal(stock, mesh)
    stock.uniforms.ink.value = mesh.userData.ink
    stock.uniformsNeedUpdate = true
  }
  return stock
}
