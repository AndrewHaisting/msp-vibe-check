import { trailCrossing } from './trail-crossing.mjs'
import { walkSurvey, walkMargins, walkCrowns } from '../geography/walks.mjs'
import { drape } from '../geography/ribbon.js'
import { prepareTerrain } from '../geography/heights.mjs'

const layout = {
  surface: 'paving', drape: true, range: 785, cast: false, reflect: false, attributes: { position: 3, layoutData: 4 },
  shader: 'scene/library/paving.glsl', texture: 'scene/library/pitch.glsl · grit and aggregate',
}

function heightOffset(kind) {
  if (kind === 23) return .018
  if (kind === 22) return .015
  if (kind >= 20) return .0248
  if (kind === 10 || kind === 14) return .007
  return .013 + kind * .0026
}

export function plantWalk({ landscape }, path) {
  for (const crown of walkCrowns(path)) landscape.crown(...crown)
  for (const margin of walkMargins(path)) landscape.margin(...margin)
}

export function pave(context, path, { buildBridge = trailCrossing, paintOrder } = {}) {
  const { make, local } = context
  prepareTerrain()
  plantWalk(context, path)
  let run, vertices, indices
  const draw = drape((p, n) => {
    const { origin, dx, dz, kind, radius, taper } = run
    const lift = heightOffset(kind)
    if (run.bridge) {
      const edge = i => [p[i], p[i + 1] + lift, p[i + 2]]
      make.deck([[edge(0), edge(3)], [edge(9), edge(6)]], { walkOnly: true })
    }
    const start = vertices.length / 7
    for (let i = 0; i < n; i += 3) {
      const u = p[i] - origin.x, v = p[i + 2] - origin.z
      const station = u * dx + v * dz
      const point = local([Math.fround(p[i]), p[i + 1] + lift, Math.fround(p[i + 2])])
      vertices.push(...point, v * dx - u * dz, origin.station + u * dx + v * dz, radius + taper * station, kind)
      if (i >= 6) indices.push(start, start + i / 3 - 1, start + i / 3)
    }
  })
  const strips = walkSurvey(path)
  const ordered = paintOrder ? strips.toSorted((a, b) => paintOrder(a) - paintOrder(b)) : strips
  for (run of ordered) {
    const projection = run.bridge && !run.start.station && buildBridge(context, run.bridge)
    const surface = projection ? { ...layout, projection } : layout
    vertices = []
    indices = []
    draw(run.start, run.end, run.area ? 0 : run.dx, run.area ? 0 : run.dz)
    if (indices.length) make.geometry(surface, new Float32Array(vertices), indices)
  }
}
