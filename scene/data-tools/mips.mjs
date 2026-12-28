import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const folder = new URL('../assets/flight/', import.meta.url)
for (const [name, size] of [['meridian', 1024], ['lamps', 512]]) {
  execFileSync('ffmpeg', [
    '-nostdin', '-v', 'error', '-y', '-i', name + '.avif',
    '-vf', 'scale=' + size + ':' + size + ':flags=lanczos:out_range=full',
    '-color_range', 'pc', '-colorspace', 'smpte170m', '-color_trc', 'iec61966-2-1',
    '-color_primaries', 'bt709', '-pix_fmt', 'yuv420p', '-frames:v', '1',
    '-c:v', 'libsvtav1', '-preset', '6', '-crf', '34', '-svtav1-params', 'lp=4',
    name + '-overview.avif',
  ], { cwd: fileURLToPath(folder) })
}

execFileSync('ffmpeg', [
  '-nostdin', '-v', 'error', '-y', '-i', '../sky.avif',
  '-vf', 'scale=512:128:flags=area:in_color_matrix=bt709:out_color_matrix=bt709:out_range=full',
  '-color_range', 'pc', '-colorspace', 'bt709', '-color_trc', 'iec61966-2-1',
  '-color_primaries', 'bt709', '-pix_fmt', 'yuv420p10le', '-frames:v', '1',
  '-c:v', 'libsvtav1', '-preset', '6', '-crf', '19', '-svtav1-params', 'lp=4',
  '../skylight.avif',
], { cwd: fileURLToPath(folder) })
