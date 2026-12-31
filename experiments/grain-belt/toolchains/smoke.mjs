import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, rename, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { Box3, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import palette from './fixture.json' with { type: 'json' }
import { validate } from './validate.mjs'

const work = await mkdtemp(join(import.meta.dirname, 'build-'))
const blender = process.env.BLENDER || '/Applications/Blender.app/Contents/MacOS/Blender'
const settings = { env: { ...process.env, BLENDER_USER_RESOURCES: join(work, 'blender') } }

async function check(name) {
  const bytes = await validate(join(work, name))
  const { scene } = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '')
  const size = new Box3().setFromObject(scene).getSize(new Vector3())
  assert.ok(size.distanceTo(new Vector3(14, 6, 0.5)) < 0.0001, size.toArray().join(','))
  const meshes = []
  scene.traverse(child => { if (child.isMesh) meshes.push(child) })
  assert.equal(meshes.length, 10)
  for (const [id, rgb] of palette) {
    const pair = meshes.filter(mesh => mesh.material.name === id)
    assert.equal(pair.length, 2, id)
    assert.equal(pair[0].geometry, pair[1].geometry)
    pair[0].material.emissive.toArray().forEach((v, i) => assert.ok(Math.abs(v - rgb[i]) < 0.0001))
  }
}

try {
  const version = execFileSync(blender, ['--version'], settings).toString().split('\n')[0]
  assert.equal(version, 'Blender 5.3.1')
  execFileSync(process.execPath, ['three.mjs', join(work, 'A1.glb')], { stdio: 'inherit' })
  execFileSync(blender, ['--background', '--factory-startup', '--python-exit-code', '1', '--python', 'blender.py', '--', join(work, 'A2.glb')], { ...settings, stdio: 'inherit' })
  const files = ['A1.glb', 'A2.glb']
  for (const name of files) await check(name)
  await mkdir('out', { recursive: true })
  for (const name of files) await rename(join(work, name), join('out', name))
  console.log('Both GLBs passed validation, size, mesh sharing and emission checks.')
} finally {
  await rm(work, { recursive: true, force: true })
}
