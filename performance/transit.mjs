import { mkdir } from 'node:fs/promises'
import { profiles, save, withServer } from './lab.mjs'
import { flight } from './motion.mjs'
import { transitRoute } from './transit-route.mjs'

const [folder, root] = process.argv.slice(2)
if (!folder) throw Error('Supply a new output directory [path to baseline checkout]')
await mkdir(folder)
const poses = transitRoute()
await save(folder + '/poses.json', poses)
await withServer(async server => {
  for (const name of Object.keys(profiles)) {
    const report = await flight(server, name, poses, { fenceEvery: 8, retry: !root })
    await save(folder + '/' + name + '.json', report)
    console.log(name, report.summary, report.events, report.gpuPoll)
    if (report.issues.length) {
      console.error(report.issues)
      process.exitCode = 1
    }
  }
}, { root })
