import { context } from 'esbuild'
import { copyFile } from 'node:fs/promises'

await copyFile(new URL('index.html', import.meta.url), 'out/stadium-tiles/index.html')
const app = await context({
  entryPoints: ['experiments/stadium-tiles/main.js'],
  outfile: 'out/stadium-tiles/main.js',
  bundle: true, format: 'esm'
})
const { port } = await app.serve({ servedir: 'out', host: '127.0.0.1', port: 0 })
console.log('http://127.0.0.1:' + port + '/stadium-tiles/')
