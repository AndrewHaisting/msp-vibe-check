import * as T from 'three'
import { canvasMap } from '../../model.js'

export function pleatPaint() {
  const map = canvasMap(384, 512, (ctx) => {
    ctx.scale(384, 512)
    const dark = '#2f3034',
      gray = '#585960',
      silver = '#92979a',
      pearl = '#bdc0be',
      white = '#e5e6db'
    const fill = (color, d) => {
      ctx.fillStyle = color
      ctx.fill(new Path2D(d))
    }
    ctx.fillStyle = dark
    ctx.fillRect(0, 0, 1, 1)
    for (let side = 0; side < 2; side++) {
      ctx.save()
      if (side) {
        ctx.translate(1, 0)
        ctx.scale(-1, 1)
      }
      fill(silver, 'M-.01 0 H.34 Q.125 .49 .116 1 H-.01Z')
      fill(pearl, 'M-.01 0 H.17 C.228 .28 .079 .53 .074 1 H-.01Z')
      fill(white, 'M.08 .19 C.095 .23 .08 .61 .01 .93 Q.09 .88 .126 .42Z')
      fill(gray, 'M.14 .96 Q.15 .28 .367 .166 Q.266 .66 .242 1Z')
      fill(white, 'M.148 .95 Q.133 .45 .304 .225 C.247 .416 .244 .787 .217 .94Z')
      fill(gray, 'M.24 .5 Q.3 .63 .518 .608 L.51 .686 Q.345 .66 .24 .574Z')
      ctx.restore()
    }
    fill(silver, 'M.266 .401 C.258 .08 .742 .08 .734 .401 Q.723 .602 .5 .597 Q.27 .59 .266 .401Z')
    fill(pearl, 'M.312 .363 C.32 .108 .644 .121 .68 .348 Q.697 .537 .496 .531 Q.297 .545 .312 .363Z')
    fill(gray, 'M.226 1 Q.245 .639 .50 .643 Q.755 .639 .774 1Z')
    fill(silver, 'M.27 1 Q.294 .708 .50 .705 Q.72 .708 .73 1Z')
    fill(pearl, 'M.29 1 Q.325 .799 .50 .796 Q.683 .788 .71 1Z')
    fill(dark, 'M0 0 H1 V.128 H0 Z M0 .974 H1 V1 H0 Z')
  })
  map.wrapS = T.RepeatWrapping
  return map
}
