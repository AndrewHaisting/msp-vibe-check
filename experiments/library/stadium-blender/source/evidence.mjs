import { inspect } from '../../../us-bank-stadium/viewer/capture.mjs'
import { readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const [glb, names, folder = 'evidence'] = process.argv.slice(2)
const poses = JSON.parse(await readFile('poses.json', 'utf8'))
await inspect({ a1: glb }, async page => {
  for (const name of names.split(',')) for (const night of [false, true]) {
    const { data, stats } = await page.evaluate(([pose, dark]) => {
      inspector.restore(pose)
      inspector.light(dark)
      const data = inspector.screenshot()
      return { data, stats: document.querySelector('#stats').textContent }
    }, [poses[name], night])
    const file = `${folder}/${name}-${night ? 'night' : 'day'}.jpg`
    await writeFile(file, await sharp(Buffer.from(data.split(',')[1], 'base64')).jpeg({ quality: 86 }).toBuffer())
    if (!night) console.log(name, stats)
  }
})
