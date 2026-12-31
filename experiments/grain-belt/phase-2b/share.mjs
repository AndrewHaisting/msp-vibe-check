import { createServer, request } from 'node:http'
import { randomBytes } from 'node:crypto'
import { serve } from '../viewer/server.mjs'
import { reviewOptions, synthesisOptions } from './review.mjs'

const host = process.argv[2]
if (!/^100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d+\.\d+$/.test(host)) throw Error('Expected a Tailscale IPv4 address')
const synthesis = process.argv[3] === 'synthesis'
const port = synthesis ? 4179 : 4178
const origin = 'http://' + host + ':' + port
const token = randomBytes(24).toString('hex')
const cookie = 'grainReview' + port + '=' + token
const local = await serve(synthesis ? synthesisOptions() : reviewOptions())
const relay = createServer((req,res) => {
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Frame-Options','DENY')
  const reject = () => res.writeHead(404).end()
  if ('http://' + req.headers.host !== origin) return reject()
  if (req.method === 'GET' && req.url === '/' + token) {
    return res.writeHead(303,{Location:'/','Set-Cookie':cookie + '; HttpOnly; SameSite=Lax; Path=/; Max-Age=14400'}).end()
  }
  if (!req.headers.cookie?.split('; ').includes(cookie)) return reject()
  const headers = {}
  if (req.method === 'POST') {
    if (req.headers.origin !== origin || req.headers['content-type'] !== 'application/json' || !/^\/feedback\/[1-6]$/.test(req.url)) return reject()
    headers.origin = local.url
    headers['content-type'] = 'application/json'
  } else if (req.method !== 'GET' || !/^\/(?:|main\.js|style\.css|assets\.json|trial\/[1-6]\/[AB]\.glb)(?:\?trial=[1-6])?$/.test(req.url)) return reject()
  const upstream = request(local.url + req.url,{method:req.method,headers},response => {
    res.writeHead(response.statusCode,response.headers)
    response.on('error',() => res.destroy()).pipe(res)
  })
  upstream.on('error',() => res.destroy())
  res.on('close',() => upstream.destroy())
  req.pipe(upstream)
})
relay.listen(port,host,() => console.log(origin + '/' + token))
setTimeout(() => {
  relay.close()
  relay.closeAllConnections()
  local.close()
},14400000)
