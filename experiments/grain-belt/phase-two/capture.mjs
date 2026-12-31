import { inspect } from '../viewer/capture.mjs'
import { writeFile } from 'node:fs/promises'

for (const id of ['A1','A2']) {
  await inspect({ a1: '../phase-one/' + id + '.glb', a2: 'out/' + id + '.glb' }, async page => {
    for (const distance of [200,50,10]) {
      for (const night of [false,true]) {
        for (const key of ['A1','A2']) {
          const data = await page.evaluate(({distance,night,key}) => {
            inspector.show(key)
            inspector.restore({ eye:[0,0,distance], target:[0,0,0], selected:false })
            inspector.light(night)
            inspector.draw()
            const canvas = document.createElement('canvas')
            canvas.width = 704
            canvas.height = 408
            canvas.getContext('2d').drawImage(document.querySelector('canvas'),-448,-246)
            return canvas.toDataURL()
          }, {distance,night,key})
          await writeFile('out/'+[id,distance,night?'night':'day',key].join('-')+'.png', Buffer.from(data.split(',')[1],'base64'))
        }
      }
    }
  })
}
