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
