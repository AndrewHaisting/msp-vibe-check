// Optional asset preparation. The checked-in textures are sufficient to build.
// Input: Poly Haven Evening Road 01 (Pure Sky), 8K Radiance HDR. Write files
// to a new directory for comparison before updating the assets in the scene.
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { FloatType } from 'three'

const [input, out] = process.argv.slice(2)
if (!input || !out) throw new Error('Expected the 8K HDR path and an output directory')
const file = readFileSync(input)
const { width, height, data } = new HDRLoader()
  .setDataType(FloatType)
  .parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength))
if (width !== 8192 || height !== 4096) throw new Error('Expected an 8192 × 4096 panorama')
mkdirSync(out, { recursive: true })

// Only the upper half is visible. Keep 16 bits through resampling, compress
// radiance and expand chroma before subsampling. The inverse is in sky.js.
const header = Buffer.from('P6\n' + width + ' ' + height / 2 + '\n65535\n')
const hemisphere = Buffer.allocUnsafe(header.length + width * (height / 2) * 6)
header.copy(hemisphere)
const c = new Float64Array(3)
for (let i = 0; i < (width * height) / 2; i++) {
  for (let k = 0; k < 3; k++) {
    const radiance = data[4 * i + k] / 1.093
    c[k] = Math.sqrt(radiance / (2 + radiance))
  }
  const y = c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722
  for (let k = 0; k < 3; k++) {
    const s = 0.8 * y + 0.158 + 3 * (c[k] - y)
    hemisphere.writeUInt16BE(
      Math.max(0, Math.min(65535, Math.round(s * 65535))),
      header.length + 6 * i + 2 * k,
    )
  }
}

function encode(name, settings) {
  const cmd = [
    '-n',
    '-nostdin',
    '-hide_banner',
    '-v',
    'error',
    '-f',
    'image2pipe',
    '-c:v',
    'ppm',
    '-i',
    'pipe:0',
    ...settings,
    '-frames:v',
    '1',
    join(out, name),
  ]
  const { status, error } = spawnSync('ffmpeg', cmd, {
    stdio: ['pipe', 'inherit', 'inherit'],
    input: hemisphere,
  })
  if (error) throw error
  if (status !== 0) throw new Error('Could not encode ' + name)
}
encode('sky.avif', [
  '-vf',
  'scale=6144:1536:flags=lanczos+accurate_rnd:out_range=full:out_color_matrix=bt709,format=yuv420p10le',
  '-color_range',
  'pc',
  '-colorspace',
  'bt709',
  '-color_trc',
  'iec61966_2_1',
  '-color_primaries',
  'bt709',
  '-c:v',
  'libsvtav1',
  '-preset',
  '5',
  '-svtav1-params',
  'lp=4:tune=0',
  '-crf',
  '8',
])
encode('sky.jpg', ['-vf', 'scale=1536:384:flags=lanczos,format=yuvj444p', '-c:v', 'mjpeg', '-q:v', '3'])
