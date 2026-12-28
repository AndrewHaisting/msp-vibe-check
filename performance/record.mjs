async function setUp(pose) {
  const { renderer, world, compact, view } = window.riverBench
  renderer.setAnimationLoop(null)
  const { x, y, z, yaw, pitch } = pose
  const { camera } = view
  camera.position.set(x, y, z)
  view.look(yaw, pitch, compact ? 78 : 56)
  await world.districts.prepare(camera.position, renderer.domElement.height * camera.projectionMatrix.elements[5] / 2, undefined, camera)
  await world.prepareMaps(camera.position)
  const width = compact ? 180 : 480, height = compact ? 358 : 300
  const canvas = document.createElement('canvas')
  const pen = canvas.getContext('2d', { alpha: false })
  window.recordFrame = (pose, tick, slot, count) => {
    if (!slot) {
      canvas.width = width * 4
      canvas.height = height * Math.ceil(count / 4)
    }
    camera.position.set(pose.x, pose.y, pose.z)
    view.look(pose.yaw, pose.pitch, compact ? 78 : 56)
    world.update(tick / 60, pose.night)
    const busy = world.render(camera)
    pen.drawImage(renderer.domElement, slot % 4 * width, Math.floor(slot / 4) * height, width, height)
    if (renderer.getContext().isContextLost()) throw Error('Lost graphics during recording')
    return { textures: renderer.info.memory.textures, near: camera.near, busy }
  }
  window.recordSheet = () => ({ image: canvas.toDataURL('image/png'), width, height })
}

export async function recorder(page, path, realTime = false) {
  await page.evaluate(setUp, path[0])
  if (!realTime) {
    const start = Date.now()
    await page.clock.install({ time: start })
    await page.clock.pauseAt(start + 1000)
  }
  const states = []
  let elapsed = 0
  async function sheet(first, steps) {
    if (realTime) {
      const rows = await page.evaluate(async ({ steps, first }) => {
        const rows = []
        for (const [i, pose] of steps.entries()) {
          rows.push(window.recordFrame(pose, first + i, i, steps.length))
          await new Promise(requestAnimationFrame)
        }
        return rows
      }, { steps, first })
      states.push(...rows)
    } else {
      for (const [i, pose] of steps.entries()) {
        const ms = Math.round((first + i) * 1000 / 60)
        if (ms > elapsed) await page.clock.runFor(ms - elapsed)
        elapsed = ms
        states.push(await page.evaluate(args => window.recordFrame(...args), [pose, first + i, i, steps.length]))
      }
    }
    return page.evaluate(() => window.recordSheet())
  }
  return { states, sheet }
}
