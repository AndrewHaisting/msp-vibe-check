import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { roomLighting } from './lighting.js'
import { TilesRenderer } from '3d-tiles-renderer/three'

export function renderWorld(canvas, camera, { onPlaces, onStatus } = {}) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true })
  const scene = new T.Scene()
  scene.background = new T.Color(0xd6e1e8)
  scene.environment = roomLighting(renderer)
  scene.environmentIntensity = .65
  const sun = new T.DirectionalLight(0xfff4dc, 2)
  sun.position.set(-4, 7, 5)
  let grid
  const tiles = new TilesRenderer(new URL('/tileset.json', location.href).href)
  tiles.group.rotation.x = -Math.PI / 2
  tiles.manager.addHandler(/\.(gltf|glb)$/, new GLTFLoader(tiles.manager).setMeshoptDecoder(MeshoptDecoder))
  tiles.errorTarget = 1
  tiles.loadSiblings = false
  tiles.setCamera(camera)
  scene.add(tiles.group, sun)
  let failure
  tiles.addEventListener('load-error', event => { failure = event.url })
  tiles.addEventListener('load-root-tileset', () => {
    if (!onPlaces) return
    onPlaces(tiles.root.children.map(tile => {
      const frame = new T.Matrix4().makeRotationX(-Math.PI / 2).multiply(new T.Matrix4().fromArray(tile.transform))
      const box = tile.boundingVolume.box
      const target = new T.Vector3(...box).applyMatrix4(frame)
      const offset = new T.Vector3(0, -1, .12).transformDirection(frame)
      const radius = Math.hypot(box[3], box[7], box[11])
      return { ...tile.extras, point: new T.Vector3().setFromMatrixPosition(frame), target, offset, radius }
    }), tiles.root.extras?.origin)
  })
  function resize(width, height) {
    renderer.setSize(width, height)
    tiles.setResolutionFromRenderer(camera, renderer)
  }

  function draw(showGrid) {
    if (showGrid && !grid) {
      grid = new T.GridHelper(6000, 60, 0x587884, 0x95acba)
      grid.material.transparent = true
      grid.material.opacity = .65
      scene.add(grid)
    }
    if (grid) grid.visible = showGrid
    camera.updateMatrixWorld()
    tiles.group.updateMatrixWorld()
    tiles.update()
    renderer.render(scene, camera)
    if (!onStatus) return
    const levels = []
    for (const tile of tiles.visibleTiles) {
      if (!tile.extras?.lodDistance) continue
      let place = tile
      while (place.parent && !place.extras?.label) place = place.parent
      if (place.extras?.label) levels.push({ label: place.extras.label, meters: tile.extras.lodDistance })
    }
    onStatus({ failure, loading: tiles.loadProgress < 1, triangles: renderer.info.render.triangles, levels })
  }

  return { draw, resize }
}
