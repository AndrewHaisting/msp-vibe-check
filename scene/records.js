// Geometry often arrives one member at a time, without an initial count.
// Write directly into fixed-size blocks and pack a single GPU buffer at
// the end. No resize copies and no double-precision array for each batch.
export class FloatRows {
  constructor(width, capacity = 1024) {
    this.width = width
    this.capacity = capacity
    this.blocks = []
    this.count = 0
  }

  next() {
    const slot = this.count++ % this.capacity
    if (!slot) {
      this.block = new Float32Array(this.width * this.capacity)
      this.blocks.push(this.block)
    }
    return slot * this.width
  }

  pack(output = new Float32Array(this.count * this.width)) {
    let start = 0
    for (const block of this.blocks) {
      output.set(block.length <= output.length - start ? block : block.subarray(0, output.length - start), start)
      start += block.length
    }
    return output
  }
}
