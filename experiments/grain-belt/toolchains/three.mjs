import { writeFile } from 'node:fs/promises'
import { BoxGeometry, Color, Mesh, MeshStandardMaterial, Scene } from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import palette from './fixture.json' with { type: 'json' }

globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}

const scene = new Scene()
for (const [i, [name, rgb]] of palette.entries()) {
  const material = new MeshStandardMaterial({ name, color: 0x454545, emissive: new Color(...rgb) })
  const geometry = new BoxGeometry(2, 2, 0.5)
  for (const y of [-2, 2]) {
    const mesh = new Mesh(geometry, material)
    mesh.position.set(3 * (i - 2), y, 0)
    scene.add(mesh)
  }
}
const glb = await new GLTFExporter().parseAsync(scene, { binary: true })
await writeFile(process.argv[2], new Uint8Array(glb))
