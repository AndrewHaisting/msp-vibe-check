import { mkdir, writeFile } from 'node:fs/promises'
import { profiles, visit, withServer, save } from './lab.mjs'
import { fly, analyze, replayIssues } from './motion.mjs'
import { targets } from './targets.mjs'
import { frameStats } from './score.mjs'
import { block } from './block.mjs'
import { blockRoute, adjacentRoute } from './block-route.mjs'

async function examine({ pose, capture }) {
  const { renderer, world, view, aim } = window.riverBench
  const { camera } = view
  const { x, y, z, yaw, pitch, night, name } = pose
  camera.position.set(x, y, z)
  aim.yaw = yaw
  view.look(yaw, pitch, Math.min(78, 56 / Math.min(1, camera.aspect)))
  world.update(0, night)
  const pixels = renderer.domElement.height * camera.projectionMatrix.elements[5] / 2
  await Promise.all([world.districts.prepare(camera.position, pixels, undefined, camera), world.prepareMaps(camera.position)])
  const render = renderer.renderBufferDirect
  const draws = {}
  renderer.renderBufferDirect = function(eye, scene, shape, material, mesh, group) {
    const source = mesh.userData.source
    if (source?.site && eye === camera) {
      const stage = source.role === 'proxy' ? 'proxy-' + source.layer : source.role ?? source.layer ?? source.error
      const key = [source.site, source.model ?? 'static', stage ?? ''].join('/')
      const item = draws[key] ??= { calls: 0, instances: 0, triangles: 0, samples: 0, selfShadow: false }
      const count = mesh.userData.item ? mesh.count : 1
      item.calls++
      item.instances += count
      item.triangles += count * (shape.index?.count ?? shape.attributes.position.count) / 3
      item.selfShadow ||= Boolean(source.shadow?.value)
      if (mesh.userData.item) for (let i = 0; i < count; i++)
        if (mesh.userData.item(i).source.startsWith('performance/')) item.samples++
    }
    return render.apply(this, arguments)
  }
  try {
    renderer.info.reset()
    world.render(camera, true)
    const image = capture ? renderer.domElement.toDataURL('image/webp', .92) : undefined
    return { name, draws, stats: world.districts.stats, ...renderer.info.render, image }
  } finally {
    renderer.renderBufferDirect = render
  }
}

async function replay(server, profile, poses, { capture, audit }) {
  const path = Array(900).fill({ ...poses[0], name: 'arrival', districts: undefined })
  return visit(server, profile, async page => {
    const cold = await page.evaluate(fly, { poses: path, untilReady: 'tyler', fenceEvery: 10 })
    const arrival = { total: cold.total, count: cold.frames.length, ...frameStats(cold.frames),
      ready: !cold.frames.at(-1).pending && cold.frames.at(-1).districts.tyler,
      transferred: cold.frames.at(-1).received, peakPages: Math.max(...cold.frames.map(frame => frame.memory)) }
    if (!arrival.ready) throw Error('Could not admit test block. Required memory exceeds page budget or visit timed out')
    const route = await page.evaluate(fly, { poses, fenceEvery: 10 })
    const data = { ...route, ...analyze(route, poses), arrival, cold: cold.frames }
    if (!arrival.ready || arrival.total > targets.arrivalMs) data.issues.push('arrival ' + Math.round(arrival.total) + ' ms')
    if (arrival.frameTimeMax > targets.frameTimeMax || arrival.submitP95 > targets.submitP95 || arrival.frameTimeP99 > targets.frameTimeP99)
      data.issues.push('arrival timing')
    const samples = []
    if (audit) for (const pose of poses.filter(p => p.sample)) {
      const { image, ...sample } = await page.evaluate(examine, { pose, capture: Boolean(capture) })
      if (image) await writeFile(capture + '-' + pose.name.replaceAll(' ', '-') + '.webp', Buffer.from(image.split(',')[1], 'base64'))
      if (pose.name.endsWith('Livefront 25 cm') && Object.values(sample.draws).some(draw => draw.samples))
        data.issues.push('test objects behind the eye at ' + pose.name)
      if (pose.name.endsWith('400 m')) {
        for (const id of Object.keys(pose.districts)) {
          if (!Object.keys(sample.draws).some(key => key.startsWith(id + '/')))
            data.issues.push('missing draws for ' + id + ' at ' + pose.name)
        }
      }
      samples.push(sample)
    }
    return { ...data, samples }
  })
}

function summarize(report) {
  console.log('arrival', Math.round(report.arrival.total), 'ms', report.arrival.transferred, 'bytes', report.arrival.lateFrames,
    'late, motion', report.summary.peakTriangles, 'tris', report.summary.lateFrames,
    'late', report.summary.frameTimeMax.toFixed(1), 'worst', report.summary.submitP95.toFixed(1), 'submit',
    report.gpuPoll?.p95, 'callbacks', report.issues)
}

const [folder, ...args] = process.argv.slice(2)
if (!folder) throw Error('Supply a new output directory and optional lamp counts per bay')
const planting = args.includes('--garden')
const adjacent = args.includes('--adjacent')
const poses = (adjacent ? adjacentRoute : blockRoute)(args.includes('--fast'))
const levels = args.filter(arg => !arg.startsWith('--')).map(Number)
const selected = Object.keys(profiles).filter(name => args.includes('--' + name))
await mkdir(folder)
await save(folder + '/poses.json', poses)
for (const steps of levels.length ? levels : [0, 1, 4, 15, 30, 60, 120]) {
  const { catalog, workload } = block(steps, { adjacent, planting })
  console.log(steps, workload.fullTriangles, 'source triangles,', workload.compressed, 'bytes')
  await withServer(async server => {
    for (const name of selected.length ? selected : Object.keys(profiles)) {
      const target = folder + '/' + steps + '-' + name
      console.log(name)
      const capture = args.includes('--capture') && target
      const data = await replay(server, name, poses, { capture, audit: !args.includes('--fast') || capture })
      summarize(data)
      const issues = [...data.issues]
      if (!args.includes('--once') && (issues.length || data.summary.lateFrames || data.arrival.lateFrames)) {
        const retry = data.retry = await replay(server, name, poses, {})
        summarize(retry)
        issues.splice(0, issues.length, ...[
          ...replayIssues(data, retry, poses),
          ...[...data.issues, ...retry.issues].filter(issue => /arrival|missing draws|behind the eye/.test(issue)),
        ].filter(Boolean))
      }
      await save(target + '.json', { ...data, workload, verdict: [...new Set(issues)] })
    }
  }, { catalog })
}
