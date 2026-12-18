// Sort only opaque repeated parts. At grazing distance most of the bolts,
// spindles and pickets are narrower than one sample. Use the middle dimension
// with a small allowance for long members. Keep light emitters at every range.
export function sortParts(mesh) {
  const g = mesh.geometry,
    mat = mesh.material,
    coat = g.attributes.finish
  if (
    !mesh.isInstancedMesh ||
    mesh.count < 12 ||
    g.attributes.cell ||
    mat.transparent ||
    !mesh.instanceColor ||
    g.userData.twigs ||
    g.userData.inspectionRange ||
    mat.userData.keepLights
  )
    return
  if (!g.boundingBox) g.computeBoundingBox()
  const min = g.boundingBox.min,
    max = g.boundingBox.max
  const dx = max.x - min.x,
    dy = max.y - min.y,
    dz = max.z - min.z
  const m = mesh.instanceMatrix.array
  const widths = new Float32Array(mesh.count)
  const order = new Uint32Array(mesh.count)
  for (let i = 0; i < mesh.count; i++) {
    const j = i * 16
    const a = dx * Math.sqrt(m[j] ** 2 + m[j + 1] ** 2 + m[j + 2] ** 2)
    const b = dy * Math.sqrt(m[j + 4] ** 2 + m[j + 5] ** 2 + m[j + 6] ** 2)
    const c = dz * Math.sqrt(m[j + 8] ** 2 + m[j + 9] ** 2 + m[j + 10] ** 2)
    const longest = Math.max(a, b, c)
    const span = a + b + c - longest - Math.min(a, b, c)
    // Stagger equal-size pieces so an entire run never vanishes at once.
    const fraction = (i * 0.618033989) % 1
    widths[i] =
      coat && coat.getX(i) !== 0
        ? Infinity
        : (span + Math.min(0.16, 0.027 * longest)) * (0.75 + 0.5 * fraction)
    order[i] = i
  }
  order.sort((i, j) => widths[j] - widths[i])
  function permute(attribute) {
    const { array, itemSize } = attribute
    const copy = array.slice()
    for (let i = 0; i < order.length; i++)
      for (let j = 0; j < itemSize; j++) array[i * itemSize + j] = copy[order[i] * itemSize + j]
    attribute.needsUpdate = true
  }
  permute(mesh.instanceMatrix)
  permute(mesh.instanceColor)
  if (coat) permute(coat)
  const sorted = new Float32Array(mesh.count)
  for (let i = 0; i < order.length; i++) sorted[i] = widths[order[i]]
  return sorted
}

export function partCount(widths, threshold) {
  let lo = 0,
    hi = widths.length
  while (lo < hi) {
    const k = (lo + hi) >>> 1
    if (widths[k] < threshold) hi = k
    else lo = k + 1
  }
  return lo
}
