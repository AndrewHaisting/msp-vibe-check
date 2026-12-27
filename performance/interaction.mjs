import { inputIssues } from './targets.mjs'
import { setTimeout as wait } from 'node:timers/promises'
import { distribution, profiles, save, visit, withServer } from './lab.mjs'

function observe() {
  const { world, view, renderer } = window.riverBench
  const canvas = renderer.domElement
  const frames = [], inputs = []
  const pending = []
  let last = view.camera.quaternion.clone()
  let phase = 'arrival', handled
  canvas.addEventListener('pointermove', () => { handled = performance.now() }, true)
  canvas.addEventListener('pointermove', event => {
    if (!event.isTrusted || !event.buttons || last.equals(view.camera.quaternion)) return
    const first = event.getCoalescedEvents()[0] ?? event
    pending.push({ type: event.pointerType, at: event.timeStamp, oldest: first.timeStamp, handled, phase })
    last.copy(view.camera.quaternion)
  })
  const render = world.render
  const start = performance.now()
  let previous, ready
  world.render = function(...args) {
    const dirty = render.apply(this, args)
    const now = performance.now()
    if (!dirty && world.districts.mounted.tyler) ready ??= now - start
    if (previous) frames.push(now - previous)
    previous = now
    if (pending.length) {
      const events = pending.splice(0)
      requestAnimationFrame(() => {
        const next = performance.now()
        for (const e of events) inputs.push({ type: e.type, phase: e.phase, ms: e.at - start,
          oldest: now - e.oldest, queue: e.handled - e.at, render: now - e.handled, submit: now - e.at, next: next - e.at })
      })
    }
    return dirty
  }
  const destination = [...document.querySelectorAll('#places button')].find(item => item.textContent === 'Livefront')
  destination.click()
  window.turns = { frames, inputs, get ready() { return ready }, repeat() { phase = 'settled' } }
}

async function test(page, session, profile) {
  const { viewport, hasTouch } = profile
  const cx = Math.round(viewport.width / 2), y = Math.round(viewport.height / 2)
  const touch = (type, x) => session.send('Input.dispatchTouchEvent', {
    type, touchPoints: x === undefined ? [] : [{ x, y, id: 1 }],
  })
  if (!hasTouch) await page.mouse.move(cx, y)
  await page.evaluate(observe)
  async function turn(steps) {
    if (hasTouch) await touch('touchStart', cx)
    else await page.mouse.down()
    const start = performance.now()
    const moves = []
    for (let i = 1; i <= steps; i++) {
      await wait(Math.max(0, start + i * 1000 / 60 - performance.now()))
      const x = cx + Math.round(150 * Math.sin(Math.PI * i / 30))
      moves.push(hasTouch ? touch('touchMove', x) :
        session.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, buttons: 1, button: 'left' }))
    }
    await Promise.all(moves)
    if (hasTouch) await touch('touchEnd')
    else await page.mouse.up()
  }
  await turn(180)
  await page.waitForFunction(() => window.turns.ready, null, { timeout: 15000 })
  await page.evaluate(() => window.turns.repeat())
  await turn(120)
  const { ready, frames, inputs } = await page.evaluate(async () => {
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    const { ready, frames, inputs } = window.turns
    return { ready, frames, inputs }
  })
  const results = ['arrival', 'settled'].map(phase => {
    const rows = inputs.filter(row => row.phase === phase)
    if (rows.length < 60 || rows.some(row => row.type !== (hasTouch ? 'touch' : 'mouse') || row.queue < -1 ||
      row.queue > row.submit || row.submit > row.next)) throw Error('Invalid pointer samples for ' + phase)
    const stats = key => distribution(rows.map(row => row[key]))
    return { phase, render: stats('render'), oldest: stats('oldest'), queue: stats('queue'), submit: stats('submit'), next: stats('next') }
  })
  return { ready, results, intervals: distribution(frames), inputs }
}

const [file, root] = process.argv.slice(2)
if (!file?.endsWith('.json')) throw Error('Supply a fresh report.json [path to baseline checkout]')
const report = {}
await withServer(async server => {
  for (const [name, profile] of Object.entries(profiles)) {
    const data = await visit(server, name, (page, session) => test(page, session, profile))
    data.issues = inputIssues(name, data)
    report[name] = data
    console.log(name, data.ready, data.intervals)
    console.table(data.results.map(({ phase, queue, render, submit, next }) =>
      ({ phase, n: queue.count, render: render.p95, queue: queue.p95, submit: submit.p95, next: next.p95, max: next.max })))
  }
}, { root })
await save(file, report)
for (const [profile, { issues }] of Object.entries(report)) {
  if (issues.length) {
    console.error(profile, issues)
    process.exitCode = 1
  }
}
