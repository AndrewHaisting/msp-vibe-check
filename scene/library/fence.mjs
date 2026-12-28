import { Color } from 'three'

const layout = {
  surface: 'netting', range: 255, reflect: false, cast: false, attributes: { position: 3, uv: 2, twine: 4 },
  shader: 'scene/library/netting.js', texture: 'Wire spacing and thickness',
}

export function fencePanels(make, local) {
  const color = new Color()
  function panel(
    points,
    width,
    height,
    spacing = 0.074,
    thick = 0.004,
    tint = 0x434440,
    angle = Math.PI / 4,
  ) {
    const vertices = []
    const c = Math.cos(angle) / spacing,
      s = Math.sin(angle) / spacing
    color.set(tint)
    for (let i = 0; i < 4; i++) {
      const u = i === 0 || i === 3 ? 0 : width,
        v = i >= 2 ? height : 0
      vertices.push(...local(points[i]), u * c - v * s, u * s + v * c, color.r, color.g, color.b, thick / spacing)
    }
    make.geometry(layout, new Float32Array(vertices), [0, 1, 2, 0, 2, 3])
  }
  return { panel }
}
