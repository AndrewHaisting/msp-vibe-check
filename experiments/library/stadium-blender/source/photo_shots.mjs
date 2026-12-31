import { inspect } from '../../../us-bank-stadium/viewer/capture.mjs'
import { readFile, writeFile } from 'node:fs/promises'
const [glb, prefix, posefile, names, w = '4800', h = '2700'] = process.argv.slice(2)
const poses = JSON.parse(await readFile(posefile, 'utf8'))
await inspect({ a1: glb }, async page => {
  await page.setViewportSize({ width: +w, height: +h })
  await page.waitForTimeout(500)
  for (const name of names.split(',')) {
    const data = await page.evaluate(p => { inspector.restore(p); return inspector.screenshot() }, poses[name])
    await writeFile(`${prefix}${name}.png`, Buffer.from(data.split(',')[1], 'base64'))
  }
})
