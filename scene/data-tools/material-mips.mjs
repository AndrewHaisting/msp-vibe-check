import { chromium } from 'playwright-core'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

const folder = new URL('../assets/', import.meta.url)
const output = new URL('opening/', folder)
const levels = {
  sprays: 3, concrete_wall_007_diff: 3, rusty_metal_02_diff: 3,
  gravel: 3, concrete_floor_03: 3, leafy_grass: 3, wood_chip_path: 3, red_brick_03_diff: 2,
}
await mkdir(output, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
try {
  const page = await browser.newPage()
  for (const [name, level] of Object.entries(levels)) {
    const id = name + '.webp'
    const data = await readFile(new URL(id, folder))
    const { width, height, rgba } = await page.evaluate(async ({ image, level, linear }) => {
      const gl = document.createElement('canvas').getContext('webgl2')
      const source = new Image()
      source.src = image
      await source.decode()
      const texture = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texImage2D(gl.TEXTURE_2D, 0, linear ? gl.RGBA8 : gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, source)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer())
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, level)
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw Error('Missing mip level')
      const width = source.width >> level, height = source.height >> level
      const pixels = new Uint8Array(width * height * 4)
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      if (gl.getError()) throw Error('Could not read image')
      const blocks = []
      for (let i = 0; i < pixels.length; i += 16384)
        blocks.push(String.fromCharCode(...pixels.subarray(i, i + 16384)))
      return { width, height, rgba: btoa(blocks.join('')) }
    }, { level, linear: name === 'sprays', image: 'data:image/webp;base64,' + data.toString('base64') })
    const header = Buffer.from(`P7\nWIDTH ${width}\nHEIGHT ${height}\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n`)
    const input = Buffer.concat([header, Buffer.from(rgba, 'base64')])
    const mip = execFileSync('cwebp', ['-quiet', '-z', '9', '-exact', '-o', '-', '--', '-'], { input })
    const hash = createHash('sha256').update(data).digest('hex').slice(0, 16)
    await writeFile(new URL(hash + '-' + id, output), mip)
    console.log(name, width, height, data.length, mip.length)
  }
} finally {
  await browser.close()
}
