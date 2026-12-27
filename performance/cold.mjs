export async function uniqueShaders(page) {
  const nonce = Math.floor(Math.random() * 10000000) + 1
  await page.addInitScript(value => {
    const gl = WebGL2RenderingContext.prototype
    const source = gl.shaderSource
    window.districtShaders = 0
    gl.shaderSource = function(shader, code) {
      if (code.includes('vTrait') && code.includes('gl_FragColor')) {
        window.districtShaders++
        code = code.replace(/void main\s*\(\s*\)\s*\{/, match => match + 'if(gl_FragCoord.x < -' + value + '.) discard;')
      }
      source.call(this, shader, code)
    }
  }, nonce)
  return nonce
}
