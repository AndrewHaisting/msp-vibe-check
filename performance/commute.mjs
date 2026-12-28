import { mkdir } from 'node:fs/promises'
import { analyze, fly } from './motion.mjs'
import { save, visit, withServer } from './lab.mjs'
import { route } from './route.mjs'
import crossing from './crossing.json' with { type: 'json' }
import coffee from './miller.json' with { type: 'json' }
import tyler from './tyler-street.json' with { type: 'json' }

const [folder, profile = 'compact'] = process.argv.slice(2)
await mkdir(folder)
const summit = [988, 83, -749, -.83, -.58]
const park = [976.45, 2.72, -592.7, -.49, .014]
const arrival = [980.49, 2.849, -533.07, .323, -.09]
const stops = [
  ...crossing.slice(0, 5),
  { from: park, to: park, night: false },
  ...crossing.slice(5, 8),
  { from: crossing[7].to, to: summit, night: false },
  { from: summit, to: [360, 83, -1034, -.89, -.55], night: false },
  { from: [360, 83, -1034, -.89, -.55], to: coffee[0].from, night: false },
  ...coffee.slice(0, 4),
  { from: coffee[3].to, to: coffee[0].from, night: false },
  { from: coffee[0].from, to: tyler[0].from, night: false },
  ...tyler.slice(0, 4),
  { from: tyler[3].to, to: [-332, 92, -1549, 2.27, -.51], night: true },
  { from: [-332, 92, -1549, 2.27, -.51], to: coffee[0].from, night: true },
  { from: coffee[0].from, to: coffee[5].from, night: true },
  ...coffee.slice(5),
  { from: coffee.at(-1).to, to: [461, 92, -970, 2.03, -.51], night: true },
  { from: [461, 92, -970, 2.03, -.51], to: summit, night: true },
  { from: summit, to: park, night: true },
  { from: park, to: arrival, night: true },
  { from: arrival, to: [699, 8, -13, -2, -.13], night: true },
]
const poses = route(stops).filter(p => p.name.startsWith('focus'))
await withServer(async server => {
  const result = await visit(server, profile, async page => {
    const ride = await page.evaluate(fly, { poses, fenceEvery: 10 })
    const snapshot = await page.evaluate(() => window.riverInspect.snapshot())
    return { ...ride, ...analyze(ride, poses), snapshot, stops }
  })
  await save(folder + '/' + profile + '.json', result)
  console.table(result.events)
  console.log(result.summary, result.gpuPoll, result.issues)
  for (const id of ['stone-arch', 'bluff-park', 'miller', 'tyler']) {
    const visits = result.events.filter(event => event.site === id).map(event => event.value)
    if (!visits.includes(false) || !visits.includes(true)) throw Error('Missing visit or release of ' + id)
    if (id !== 'tyler' && !visits[2]) throw Error('Missing return to ' + id)
  }
  if (result.snapshot.peak > result.snapshot.capacity || result.issues.length) process.exitCode = 1
})
