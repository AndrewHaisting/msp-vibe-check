import { execFileSync } from 'node:child_process'
import { access, cp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'

async function pack() {
  const site = 'viewer/out/site'
  const target = 'deploy/out/cloudflare'
  try {
    await access(site + '/index.html')
    await access(site + '/tileset.json')
  } catch {
    throw Error('Missing static site. Run ./msp-vibe-check viewer build first.')
  }
  await rm(target, { recursive: true, force: true })
  await cp(site, target, { recursive: true })
  for (const file of await readdir(target, { recursive: true })) {
    let path = target + '/' + file
    if (file.endsWith('.glb')) {
      await writeFile(path + '.gz', gzipSync(await readFile(path)))
      await rm(path)
      path += '.gz'
    }
    if ((await stat(path)).size > 25 * 1024 ** 2) throw Error(path + ' exceeds 25 MiB. Bake smaller tiles.')
  }
  console.log('Packaged', target)
}

export async function run(args) {
  if (!args.length || args.includes('--help') || args.includes('-h')) {
    console.log(`Usage: ./msp-vibe-check deploy cloudflare [--preview|--dry-run|--publish]

  ./msp-vibe-check viewer build
  ./msp-vibe-check deploy cloudflare             Package locally
  ./msp-vibe-check deploy cloudflare --preview   Serve locally with Wrangler
  ./msp-vibe-check deploy cloudflare --dry-run   Check packaging with Wrangler
  ./msp-vibe-check deploy cloudflare --publish   Publish to Cloudflare

  ./msp-vibe-check deploy guide`)
    return
  }
  const [provider, action] = args
  if (provider !== 'cloudflare' || args.length > 2 || ![undefined, '--preview', '--dry-run', '--publish'].includes(action)) {
    throw Error('See ./msp-vibe-check deploy --help')
  }
  await pack()
  if (!action) return
  const flags = [action === '--preview' ? 'dev' : 'deploy', '--config', 'deploy/cloudflare/wrangler.jsonc']
  if (action === '--dry-run') flags.push('--dry-run')
  execFileSync(process.execPath, ['node_modules/wrangler/bin/wrangler.js', ...flags], { stdio: 'inherit' })
}
