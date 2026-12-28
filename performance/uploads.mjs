import { save, visit, withServer } from './lab.mjs'
import { replay, route } from './route.mjs'

function monitor() {
  const { renderer, world } = window.riverBench
  renderer.setAnimationLoop(null)
  const gl = renderer.getContext()
  const render = world.render, upload = gl.texSubImage2D
  const uploads = window.riverUploads = []
  let frame = -61
  world.render = function(...args) {
    frame++
    return render.apply(world, args)
  }
  gl.texSubImage2D = function(...args) {
    const start = performance.now()
    const result = upload.apply(gl, args)
    const ms = performance.now() - start
    const image = args.at(-1)
    const [width, height] = args.length === 7 ? [image.width, image.height] : args.slice(4, 6)
    if (width * height >= 262144 || ms > 1)
      uploads.push({ frame, ms, width, height, y: args[3], source: image.constructor.name })
    return result
  }
}

const [file, root, profile = 'compact'] = process.argv.slice(2)
await withServer(async server => {
  const report = await visit(server, profile, async page => {
    await page.evaluate(monitor)
    const { frames } = await page.evaluate(replay, route())
    const uploads = await page.evaluate(() => window.riverUploads)
    const late = frames.flatMap(({ interval, submit }, i) => interval > 25 ? [{ i, interval, submit }] : [])
    return { uploads, late }
  }, { cold: false })
  await save(file, report)
  console.table(report.uploads)
  console.table(report.late)
}, { root })
