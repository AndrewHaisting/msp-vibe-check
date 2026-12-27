import test from 'node:test'
import assert from 'node:assert/strict'
import { monitorStorage } from '../performance/storage.mjs'

test('the allocation probe accounts for indexed buffers, render target mips, depth, MSAA and disposal', t => {
  class Context {}
  const constants = {
    RGBA8: 1, DEPTH_COMPONENT24: 2, DEPTH_COMPONENT16: 3,
    TEXTURE0: 4, TEXTURE_2D: 5, ELEMENT_ARRAY_BUFFER: 6, RENDERBUFFER: 7,
    TEXTURE_CUBE_MAP: 8, TEXTURE_3D: 9, TEXTURE_CUBE_MAP_POSITIVE_X: 10, TEXTURE_CUBE_MAP_NEGATIVE_Z: 15,
  }
  Object.assign(Context.prototype, constants)
  for (const name of ['activeTexture', 'bindTexture', 'bindRenderbuffer', 'bindVertexArray', 'bindBuffer',
    'deleteVertexArray', 'deleteBuffer', 'deleteTexture', 'deleteRenderbuffer', 'bufferData', 'renderbufferStorage',
    'renderbufferStorageMultisample', 'texStorage2D', 'texStorage3D', 'texImage2D', 'texImage3D', 'generateMipmap']) {
    Context.prototype[name] = () => {}
  }
  globalThis.WebGL2RenderingContext = Context
  globalThis.window = {}
  t.after(() => {
    delete globalThis.WebGL2RenderingContext
    delete globalThis.window
  })
  monitorStorage()
  const gl = new Context()
  const target = gl.TEXTURE_2D
  const sample = window.storageSample
  const view = {}, index = {}, rgba = {}, depth = {}, msaa = {}
  gl.bindVertexArray(view)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index)
  gl.bindVertexArray(null)
  gl.bindVertexArray(view)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(40), 0, 12, 8)
  assert.equal(sample().buffer, 16)
  gl.bindTexture(target, rgba)
  gl.texImage2D(target, 0, gl.RGBA8, 8, 4, 0)
  gl.activeTexture(gl.TEXTURE0 + 1)
  gl.bindTexture(target, depth)
  gl.texStorage2D(target, 1, gl.DEPTH_COMPONENT16, 8, 4)
  gl.activeTexture(gl.TEXTURE0)
  gl.generateMipmap(target)
  gl.generateMipmap(target)
  gl.bindRenderbuffer(gl.RENDERBUFFER, msaa)
  gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, gl.DEPTH_COMPONENT24, 8, 4)
  const peak = (32 + 8 + 2 + 1) * 4 + 64 + 512 + 16
  assert.equal(sample().total, peak)
  assert.deepEqual(sample().unknown, [])
  gl.deleteVertexArray(view)
  gl.deleteBuffer(index)
  gl.deleteBuffer(index)
  gl.deleteTexture(depth)
  gl.deleteTexture(rgba)
  gl.deleteRenderbuffer(msaa)
  assert.equal(sample().high, peak)
  assert.equal(sample().total, 0)
  assert.deepEqual(sample().count, { buffer: 0, texture: 0, renderbuffer: 0 })
})
