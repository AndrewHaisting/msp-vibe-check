export async function uniqueShaders(page) {
  const nonce = Math.floor(Math.random() * 10000000) + 1
  await page.addInitScript(value => {
    const gl = WebGL2RenderingContext.prototype
    const source = gl.shaderSource
    window.districtShaders = 0
    gl.shaderSource = function(shader, code) {
      if (code.includes('vTrait') && code.includes('gl_FragColor')) {
        const marked = code.replace(/}\s*$/, 'if(gl_FragCoord.x < -' + value + '.) gl_FragColor = vec4(0.); }')
        if (marked === code) throw Error('Could not mark district fragment program')
        window.districtShaders++
        code = marked
      }
      source.call(this, shader, code)
    }
  }, nonce)
  return nonce
}
