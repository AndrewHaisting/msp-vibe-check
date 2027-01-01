import { assetIds, buildMasters, placedIds } from './masters.mjs'

export async function run(args) {
  if (!args.length || args.includes('-h') || args.includes('--help')) {
    console.log(`Usage: ./msp-vibe-check library <command>

  list [--json]       Show asset IDs
  build               Build originals for the models placed in the city
  build <id> [...]    Build specific models, placed or not
  build --all         Build every model
  guide               Read the authoring workflow

  Builds run from source into library/out/originals/ and skip unchanged models.

  ./msp-vibe-check library build grain-belt-three
  ./msp-vibe-check viewer asset grain-belt-three`)
    return
  }
  const [command, ...rest] = args
  const ids = await assetIds()
  if (command === 'list' && (!rest.length || (rest.length === 1 && rest[0] === '--json'))) {
    console.log(rest.length ? JSON.stringify(ids) : ids.join('\n'))
    return
  }
  if (command !== 'build') throw Error('See ./msp-vibe-check library --help')
  const everything = rest.length === 1 && rest[0] === '--all'
  const wanted = everything ? ids : rest.length ? [...new Set(rest)] : await placedIds()
  const unknown = wanted.filter(id => !ids.includes(id))
  if (unknown.length) throw Error('Unknown asset ' + unknown.join(', ') + '. See ./msp-vibe-check library list')
  await buildMasters(wanted)
}
