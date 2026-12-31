import { randomInt, randomUUID } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync, renameSync, mkdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { serve } from '../viewer/server.mjs'

const root = fileURLToPath(new URL('.', import.meta.url))
const shuffle = pair => randomInt(2) ? pair.reverse() : pair
const votes = ['Indistinguishable','A better, both acceptable','B better, both acceptable','Only A acceptable','Only B acceptable','Neither acceptable']

function validNote(note) {
  return note && typeof note.text === 'string' && note.text.trim() && note.text.length <= 2000 &&
    ['A','B'].includes(note.active) && typeof note.night === 'boolean' && typeof note.selected === 'boolean' &&
    [note.eye,note.target].every(v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite)) &&
    Math.hypot(...note.eye.map((x,i) => x - note.target[i])) >= .002
}

export function synthesisOptions() {
  return reviewOptions({
    dir:join(root,'reviews','synthesis'),
    sources:[
      sign => join(root,'c3','inputs',sign + '.glb'),
      (sign,distance) => join(root,'c3','output',sign + '-' + distance + '.glb')
    ]
  })
}

export function reviewOptions({dir = join(root,'reviews','comparison'), sources = ['c1','c2'].map(id => join(root,id,'output')), port = 0} = {}) {
  mkdirSync(dir, {recursive:true})
  const file = join(dir,'private.json')
  const state = existsSync(file) ? JSON.parse(readFileSync(file,'utf8')) : {
    study:randomUUID(),
    trials:[200,50,10].flatMap(distance => shuffle(['A1','A2']).map(sign => ({
      distance, sign, paths:shuffle(sources.map(source => typeof source === 'function' ? source(sign,distance) : join(source,sign + '-' + distance + '.glb'))),
      vote:'', notes:[]
    })))
  }
  const files = new Map()
  state.trials.forEach(({paths},i) => paths.forEach((path,j) => {
    if (!statSync(path).isFile()) throw Error('Missing review file ' + path)
    files.set('/trial/' + (i+1) + '/' + 'AB'[j] + '.glb', path)
  }))
  function persist() {
    writeFileSync(file + '.tmp',JSON.stringify(state,null,2),{mode:0o600})
    renameSync(file + '.tmp',file)
  }
  persist()
  return {port, async review(req,res,assets) {
    const end = (code,data) => {
      res.writeHead(code,{'Content-Type':'application/json'}).end(JSON.stringify(data))
      return true
    }
    const origin = 'http://127.0.0.1:' + req.socket.localPort
    if ('http://' + req.headers.host !== origin) return end(403)
    const url = new URL(req.url,origin)
    const post = req.method === 'POST'
    const match = /^\/feedback\/(\d+)$/.exec(url.pathname)
    if (post && (!match || req.headers.origin !== origin || req.headers['content-type'] !== 'application/json')) return end(403)
    if (!post && req.method !== 'GET') return end(405)
    if (!post && url.pathname !== '/assets.json') {
      if (files.has(url.pathname)) assets.set(url.pathname,files.get(url.pathname))
      return false
    }
    const trial = Number(post ? match[1] : url.searchParams.get('trial') || 1)
    const item = state.trials[trial-1]
    if (!item) return end(404)
    if (post) {
      const chunks = []
      let bytes = 0
      for await (const chunk of req) {
        bytes += chunk.length
        if (bytes > 16384) return end(413)
        chunks.push(chunk)
      }
      let data
      try { data = JSON.parse(Buffer.concat(chunks)) } catch { return end(400) }
      const previous = item.vote, count = item.notes.length
      if (votes.includes(data?.vote)) item.vote = data.vote
      else if (validNote(data?.note)) item.notes.push(data.note)
      else return end(400)
      try { persist() } catch {
        item.vote = previous
        item.notes.length = count
        return end(500)
      }
    }
    return end(200,{study:state.study, trial,total:state.trials.length,distance:item.distance,
      vote:item.vote,notes:item.notes,complete:state.trials.every(t => t.vote)})
  }}
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log((await serve(reviewOptions())).url)
}
