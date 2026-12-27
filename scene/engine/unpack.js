import { MeshoptDecoder } from 'meshoptimizer/decoder'

export async function unpack(compressed) {
  await MeshoptDecoder.ready
  const stream = new Response(compressed).body.pipeThrough(new DecompressionStream('gzip'))
  const file = new Uint8Array(await new Response(stream).arrayBuffer())
  const length = new DataView(file.buffer).getUint32(0, true)
  const head = JSON.parse(new TextDecoder().decode(file.subarray(4, 4 + length)))
  let at = 4 + length
  const parts = head.sizes.map(size => {
    const part = file.subarray(at, at + size)
    at += size + (4 - size % 4) % 4
    return part
  })
  const vertices = new Uint32Array(head.vertices * 4)
  const wide = head.vertices > 65535
  const indices = wide ? new Uint32Array(head.corners) : new Uint16Array(head.corners)
  if (head.vertices) {
    MeshoptDecoder.decodeVertexBuffer(new Uint8Array(vertices.buffer), head.vertices, 16, parts[0])
    MeshoptDecoder.decodeIndexBuffer(new Uint8Array(indices.buffer), head.corners, wide ? 4 : 2, parts[1])
  }
  const plants = parts[2] ? new Uint16Array(parts[2].slice().buffer) : new Uint16Array()
  const lamps = parts[3] ? new Float32Array(parts[3].slice().buffer) : new Float32Array()
  const sparks = parts[4] ? new Float32Array(parts[4].slice().buffer) : new Float32Array()
  return { sparks, origin: head.origin, step: head.step, groups: head.groups, instances: head.instances, vertices, indices, plants, lamps }
}
