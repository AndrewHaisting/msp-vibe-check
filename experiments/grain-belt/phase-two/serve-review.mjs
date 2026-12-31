import {createServer} from 'node:http'
import {randomBytes} from 'node:crypto'
import {readFileSync,writeFileSync,renameSync} from 'node:fs'
import {gzipSync} from 'node:zlib'

const host=process.argv[2] || '127.0.0.1'
const port=Number(process.env.REVIEW_PORT || 4177)
const origin='http://'+host+':'+port
const token=randomBytes(24).toString('hex')
const path='out/votes.json'
const votes=JSON.parse(readFileSync(path))
const html=gzipSync(readFileSync('out/review.html'))
const server=createServer((req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'self'; frame-ancestors 'none'")
  const reject=()=>res.writeHead(404).end()
  if(req.headers.host!==host+':'+port)return reject()
  if(req.url==='/'+token && req.method==='GET'){
    return res.writeHead(303,{Location:'/','Set-Cookie':'review='+token+'; HttpOnly; SameSite=Lax; Path=/; Max-Age=14400'}).end()
  }
  if(!req.headers.cookie?.split('; ').includes('review='+token))return reject()
  if(req.method==='GET' && req.url==='/')return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Encoding':'gzip'}).end(html)
  if(req.method==='GET' && req.url==='/votes')return res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(votes))
  const match=/^\/vote\/([3-6])\/(A|B|same|neither)$/.exec(req.url)
  if(req.method!=='POST'||req.headers.origin!==origin||!match)return reject()
  const i=Number(match[1])-1
  if(votes.slice(0,i).includes(null))return res.writeHead(409).end()
  const next=votes.with(i,match[2])
  try{
    writeFileSync(path+'.tmp',JSON.stringify(next)+'\n')
    renameSync(path+'.tmp',path)
    votes[i]=match[2]
    res.writeHead(204).end()
  }catch{res.writeHead(500).end()}
})
server.listen(port,host,()=>console.log(origin+'/'+token))
setTimeout(()=>server.close(),Math.min(14400000,Number(process.env.REVIEW_MS || 14400000)))
