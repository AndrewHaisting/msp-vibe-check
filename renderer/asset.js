import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { roomLighting } from './lighting.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'

export function renderAsset(canvas, camera, onStats) {
  const scene = new T.Scene()
  const assets = new Map()
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const ray = new T.Raycaster()
  let active, instances = 0, night = false
  const sun = new T.DirectionalLight(0xfff1d7)
  sun.position.set(-4, 7, 5)
  scene.add(sun)

  const renderer = new T.WebGLRenderer({ canvas, antialias: true })
  scene.onBeforeRender = () => { instances = 0 }
  scene.onAfterRender = () => {
    const { calls, triangles } = renderer.info.render
    onStats?.({ calls, triangles, instances })
  }
  renderer.toneMapping = T.ACESFilmicToneMapping
  scene.environment = roomLighting(renderer)
  const composer = new EffectComposer(renderer)
  composer.addPass(new RenderPass(scene, camera))
  const bloom = new UnrealBloomPass(new T.Vector2(1, 1), .38, .25, .84)
  composer.addPass(bloom)
  composer.addPass(new OutputPass())

  function resize(width, height, pixelRatio) {
    renderer.setPixelRatio(Math.min(pixelRatio, 2))
    renderer.setSize(width, height, false)
    composer.setPixelRatio(renderer.getPixelRatio())
    composer.setSize(width, height)
  }

  function light(value) {
    night = value
    scene.environmentIntensity = night ? .11 : .75
    scene.background = new T.Color(night ? 0x101830 : 0xabc5d8)
    sun.intensity = night ? .18 : 2.35
    sun.color.set(night ? 0x9fbaff : 0xfff1d7)
    bloom.enabled = night
    for (const { emitters } of assets.values()) {
      for (const [material, intensity] of emitters) material.emissiveIntensity = night ? intensity : 0
    }
  }

  async function load(key, url, progress) {
    const { scene: model } = await loader.loadAsync(url, progress)
    const emitters = new Map()
    model.traverse(node => {
      if (node.isLight) node.visible = false
      if (node.isInstancedMesh) node.onBeforeRender = () => { instances += node.count }
      if (node.material) {
        for (const material of [node.material].flat()) {
          if (material.transparent) material.depthWrite = false
          if (material.emissive) emitters.set(material, material.emissiveIntensity)
        }
      }
    })
    const bounds = new T.Box3().setFromObject(model)
    if (bounds.isEmpty()) throw Error(key + ' has no visible geometry')
    model.visible = false
    scene.add(model)
    assets.set(key, { model, emitters, bounds })
  }

  function show(key) {
    if (!assets.has(key)) throw Error('No model ' + key)
    for (const [id, asset] of assets) asset.model.visible = id === key
    active = key
    let root = assets.get(key).model
    while (root.children.length === 1 && !root.isMesh && !root.children[0].isMesh) root = root.children[0]
    return root.children.map((node, i) => ({
      name: node.name || node.material?.name || 'Section ' + (i + 1),
      visible: node.visible,
      setVisible(value) { node.visible = value }
    }))
  }

  function bounds() {
    return assets.get(active).bounds.clone()
  }

  function sample(x, y) {
    camera.updateMatrixWorld()
    ray.setFromCamera({ x, y }, camera)
    const hit = ray.intersectObject(assets.get(active).model).find(({object}) => {
      for (let node = object; node; node = node.parent) if (!node.visible) return false
      return true
    })
    return hit?.point
  }

  function draw() {
    if (night) composer.render()
    else renderer.render(scene, camera)
  }

  return { load, show, bounds, sample, light, resize, draw }
}
