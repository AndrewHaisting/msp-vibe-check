import { randomInt } from 'node:crypto'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'

const keyPath = 'out/key.json'
const key = existsSync(keyPath) ? JSON.parse(readFileSync(keyPath)) : [200,50,10].flatMap(distance =>
  (randomInt(2) ? ['A1','A2'] : ['A2','A1']).map(id => ({id,distance,first:randomInt(2)?'A1':'A2'})))
if (!existsSync(keyPath)) writeFileSync(keyPath, JSON.stringify(key))
const tests = key.map(({id,distance,first}) => ({
  distance,
  images: ['day','night'].map(time => [first,first==='A1'?'A2':'A1'].map(slot => {
    const file = 'out/'+[id,distance,time,slot].join('-')+'.png'
    return 'data:image/png;base64,'+readFileSync(file).toString('base64')
  }))
}))
const html = readFileSync('review.html','utf8').replace('TRIALS',JSON.stringify(tests))
writeFileSync('out/review.html',html)
