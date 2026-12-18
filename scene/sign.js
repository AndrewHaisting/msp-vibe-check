import * as T from 'three'
import { batch, mesh, surface, canvasMap, rand } from './model.js'

// The original sign is painted sheet metal. Keep the lit and unlit artwork
// registered to the same thin panel, separate from its steel support.
function artwork(lit) {
  return canvasMap(1536, 1344, (c) => {
    c.scale(1.5, 1.5)
    c.translate(512, 439)
    const gold = lit ? '#ffbc50' : '#b09056'
    function path(fill, stroke, width = 1) {
      if (fill) {
        c.fillStyle = fill
        c.fill()
      }
      if (stroke) {
        c.lineWidth = width
        c.strokeStyle = stroke
        c.stroke()
      }
    }
    function gradient(y, end, ...colors) {
      const g = c.createLinearGradient(0, y, 0, end)
      colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col))
      return g
    }
    function glow(color, blur) {
      c.shadowColor = color
      c.shadowBlur = lit ? blur : 0
    }
    function disc(x, y, r, fill, border, line) {
      c.beginPath()
      c.arc(x, y, r, 0, 2 * Math.PI)
      path(fill, border, line)
    }
    c.lineJoin = 'round'
    c.beginPath()
    c.roundRect(-492, -411, 984, 830, 112)
    glow('#06ff7a', 23)
    path(null, lit ? '#31fd7b' : '#164732', 13)
    path(null, lit ? '#afffca' : '#65945c', 4)
    glow('transparent', 0)
    // Pressed flutes around the bottom lip of the bottle cap.
    for (let i = 0; i < 13; i++) {
      const a = (i - 6) * 0.215
      c.save()
      c.translate(0, -39)
      c.rotate(a)
      c.scale(0.96, 1)
      c.beginPath()
      c.moveTo(-42, 330)
      c.lineTo(-49, 415)
      c.bezierCurveTo(-33, 466, 31, 466, 49, 415)
      c.lineTo(42, 330)
      c.closePath()
      path(gradient(327, 456, '#1d1510', '#99764d', '#483721', '#d1ba80', '#51432c'), '#473625', 4)
      c.beginPath()
      c.moveTo(-30, 445)
      c.quadraticCurveTo(0, 290, 30, 445)
      path(gradient(373, 440, '#e2d9ba', '#958566', '#534635', '#f5dfa0'), gold, 4)
      c.beginPath()
      c.moveTo(-40, 381)
      c.lineTo(-43, 411)
      c.lineTo(-29, 426)
      path(null, '#faeac2', 4)
      c.restore()
    }
    disc(0, -46, 363, gradient(-411, 318, '#7b633d', '#f4e5ad', '#5e5244', '#e6ce93'), gold, 5)
    disc(0, -46, 335, gradient(-384, 303, '#252321', '#171619', '#3b3127'), '#655749', 5)
    disc(0, -46, 325, null, '#080909', 7)
    c.beginPath()
    c.moveTo(-485, -46)
    c.lineTo(0, -335)
    c.lineTo(485, -46)
    c.lineTo(0, 254)
    c.closePath()
    glow('#ff2801', 28)
    path(
      gradient(-333, 251, lit ? '#89130e' : '#9b1c14', lit ? '#af1007' : '#b42118', '#86120e'),
      gold,
      13,
    )
    path(null, lit ? '#ff5332' : '#481b0e', 6)
    glow('transparent', 0)
    c.save()
    c.clip()
    for (let x = -390; x < 480; x += 97) {
      c.fillStyle = '#340b0740'
      c.fillRect(x, -344, 2, 620)
      c.fillStyle = '#ffdab029'
      c.fillRect(x + 2, -344, 1.3, 620)
    }
    for (let i = 0; i < 3800; i++) {
      c.fillStyle = i % 2 ? '#340f0c24' : '#ffeac320'
      c.fillRect(rand() * 960 - 480, rand() * 600 - 350, rand() * 4, rand() * 3)
    }
    c.restore()
    disc(0, -232, 43, '#30211a', gold, 6)
    c.textAlign = 'center'
    c.fillStyle = gold
    c.font = 'bold 69px Georgia'
    c.fillText('M', 0, -210)
    function text(str, y, width) {
      c.save()
      c.font = '900 128px "Arial Black", Arial, sans-serif'
      const dx = width / str.length
      glow('#ff8500', 26)
      for (let i = 0; i < str.length; i++) {
        const x = (i - (str.length - 1) / 2) * dx
        c.lineWidth = 6
        c.strokeStyle = '#52160b'
        c.strokeText(str[i], x, y, dx * 0.81)
        c.fillStyle = lit ? '#ffa747' : '#e6d3a6'
        c.fillText(str[i], x, y, dx * 0.81)
      }
      c.shadowBlur = 0
      const w = document.createElement('canvas')
      w.width = 1024
      w.height = 160
      const g = w.getContext('2d')
      g.textAlign = 'center'
      g.font = c.font
      for (let i = 0; i < str.length; i++)
        g.fillText(str[i], 512 + (i - (str.length - 1) / 2) * dx, 130, dx * 0.81)
      const pixels = g.getImageData(0, 0, 1024, 160).data
      for (let x = 60; x < 965; x += 10)
        for (let row = 25; row <= 130; row += 10)
          if (pixels[(x + row * 1024) * 4 + 3] > 200)
            disc(x - 512, y + row - 130, lit ? 3.3 : 2.1, lit ? '#fffff7' : '#957e5b')
      c.restore()
    }
    text('GRAIN BELT', -23, 774)
    text('BEER', 109, 370)
    if (lit) {
      glow('#ff9b17', 15)
      for (let i = 0; i < 108; i++) {
        const a = (i * Math.PI) / 54,
          x = 355 * Math.sin(a),
          y = -46 + 355 * Math.cos(a)
        if (Math.abs(y + 46) > 300 - Math.abs(x) * 0.59) disc(x, y, 4.3, '#ffeab3')
      }
    }
  })
}
export function landmark(scene, m) {
  const group = new T.Group()
  group.position.set(0, 20.6, 0)
  group.rotation.y = 0.31
  scene.add(group)
  const { box, beam, finish } = batch(group)
  const iron = surface(0x46392e)
  for (const x of [-3.7, 3.7])
    for (const z of [-2.5, 0]) {
      box(iron, x, -8, z, 0.18, 23.6, 0.18)
      for (let y = -17; y < 3; y += 3.5) {
        box(iron, 0, y, z, 7.55, 0.115, 0.13)
        beam(iron, [x, y, z], [-x, y + 3.5, z], 0.095)
        if (!z) beam(iron, [x, y, 0], [x, y + 3.5, -2.5], 0.09)
      }
    }
  for (let x = -7.5; x <= 7.5; x += 1.5) box(iron, x, 0, 0.1, 0.064, 13.48, 0.12)
  for (let y = -6; y <= 6.6; y += 1.25) box(iron, 0, y, 0.14, 15.17, 0.055, 0.11)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++)
      beam(iron, [side * 7.4, -6 + i * 3, 0], [side * 3.7, -3 + i * 3, -0.01], 0.07)
    box(iron, 0, 6.78, side * 0.1, 15.95, 0.09, 0.09)
  }
  finish()
  const day = artwork(false),
    night = artwork(true)
  const material = new T.MeshBasicMaterial({ map: day, alphaTest: 0.38, side: T.DoubleSide })
  const face = mesh(group, new T.PlaneGeometry(15.7, 13.74), material, 0, 0, 0.38)
  face.receiveShadow = false
  return (n) => {
    material.map = n ? night : day
    material.color.setScalar(n ? 1.18 : 0.93)
  }
}
