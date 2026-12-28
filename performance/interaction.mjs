import { inputIssues } from './targets.mjs'
import { pointer } from './pointer.mjs'
import { profiles, save, visit, withServer } from './lab.mjs'

const [file, root] = process.argv.slice(2)
if (!file?.endsWith('.json')) throw Error('Supply a fresh report.json [path to baseline checkout]')
const report = {}
await withServer(async server => {
  for (const [name, profile] of Object.entries(profiles)) {
    const data = await visit(server, name, (page, session) => pointer(page, session, profile))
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
