import { randomBytes,randomInt } from 'node:crypto'
import { existsSync,readFileSync,writeFileSync } from 'node:fs'
import { serve } from '../../viewer/server.mjs'

const host = process.argv[2]
if (!/^100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d+\.\d+$/.test(host)) throw Error('Expected Tailscale IPv4')
const file = new URL('./.order.json',import.meta.url)
if (!existsSync(file)) writeFileSync(file,JSON.stringify(randomInt(2) ? ['s1','s2'] : ['s2','s1']),{mode:0o600,flag:'wx'})
const masters = {s1:'stadium-three',s2:'stadium-blender'}
const [a1,a2] = JSON.parse(readFileSync(file)).map(id=>new URL('../../out/'+masters[id]+'/master.glb',import.meta.url).pathname)
const token = randomBytes(24).toString('hex')
const server = await serve({a1,a2,port:4180,share:{host,token}})
console.log(server.url+'/'+token)
setTimeout(()=>server.close(),14400000)
