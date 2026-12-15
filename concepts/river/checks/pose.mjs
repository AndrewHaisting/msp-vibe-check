import { Matrix4, Quaternion, Vector3 } from 'three'
// Read back the actual camera sent to WebGL, without a test API in the site.
// Ignore the off-axis water reflection and the orthographic shadow cameras.
export function recordPose() {
  const gl = WebGL2RenderingContext.prototype
  const matrix = gl.uniformMatrix4fv,
    locate = gl.getUniformLocation
  const names = new WeakMap(),
    uniforms = new WeakMap()
  gl.getUniformLocation = function (program, name) {
    const loc = locate.call(this, program, name)
    if (loc && (name === 'projectionMatrix' || name === 'viewMatrix')) names.set(loc, { program, name })
    return loc
  }
  gl.uniformMatrix4fv = function (loc, transpose, data) {
    const info = names.get(loc)
    if (info) {
      const row = uniforms.get(info.program) || {}
      row[info.name] = Array.from(data)
      uniforms.set(info.program, row)
      const p = row.projectionMatrix
      if (p && p[11] === -1 && p[6] === 0 && p[9] === 0 && row.viewMatrix) {
        window.actualPose = { projection: p, view: row.viewMatrix }
      }
    }
    return matrix.apply(this, arguments)
  }
}
export const settle = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      }),
  )

export async function pose(page) {
  await settle(page)
  const { projection, view } = await page.evaluate(() => window.actualPose)
  const matrix = new Matrix4().fromArray(view)
  const inverse = matrix.clone().invert()
  return {
    eye: new Vector3().setFromMatrixPosition(inverse),
    orientation: new Quaternion().setFromRotationMatrix(inverse).normalize(),
    scale: projection[5],
    rays: new Matrix4().fromArray(projection).multiply(matrix),
  }
}
