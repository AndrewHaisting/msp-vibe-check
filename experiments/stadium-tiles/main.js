import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { TilesRenderer } from '3d-tiles-renderer/three'

const mode = new URLSearchParams(location.search).get('mode') || 'tiles'
const spatial = mode === 'tiles'
const output = document.querySelector('output')
const debug = document.querySelector('input')
debug.parentElement.hidden = !spatial
const renderer = new T.WebGLRenderer({ antialias: true })
document.body.append(renderer.domElement)
const scene = new T.Scene()
scene.background = new T.Color(0xcedbe0)
scene.environment = new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment()).texture
scene.environmentIntensity = .55
const sun = new T.DirectionalLight(0xfff1d7, 2)
sun.position.set(-4, 7, 5)
scene.add(sun)
const camera = new T.PerspectiveCamera(50, 1, .1, 4000)
const controls = new OrbitControls(camera, renderer.domElement)
const poses = [[-430, 270, 330, 0, 35, 0], [-226, 22, 12, -140, 28, 0], [212, 28, 0, 120, 30, 0], [-165, 17, 4, -135, 20, 0]]
function move(index) {
  camera.position.fromArray(poses[index])
  controls.target.fromArray(poses[index], 3)
  controls.update()
  location.hash = index
}
document.querySelectorAll('button').forEach((button, i) => button.onclick = () => move(i))
document.querySelectorAll('a').forEach(link => {
  link.classList.toggle('active', link.search === '?mode=' + mode)
  link.onclick = () => { link.hash = location.hash }
})
move(Object.hasOwn(poses, Number(location.hash.slice(1))) ? Number(location.hash.slice(1)) : 0)

const tiles = new TilesRenderer(new URL('tileset.json', location.href).href)
tiles.group.rotation.x = -Math.PI / 2
tiles.setCamera(camera)
tiles.errorTarget = 3
const helpers = new Map()
let failure
tiles.addEventListener('load-error', e => { failure = e.url })
if (spatial) scene.add(tiles.group)
else scene.add((await new GLTFLoader().loadAsync('../stadium-three/' + (mode === '10' ? 10 : 200) + 'm.glb')).scene)

function resize() {
  renderer.setSize(innerWidth, innerHeight)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  tiles.setResolutionFromRenderer(camera, renderer)
}
window.onresize = resize
resize()

const colors = [0xffac00, 0x1261eb, 0xff3388]
function inspect() {
  for (const helper of helpers.values()) helper.visible = false
  const counts = [0, 0, 0]
  for (const tile of tiles.visibleTiles) {
    const name = tile.content.uri
    const level = name.startsWith('spanning') ? 2 : name.endsWith('-10.glb') ? 0 : 1
    counts[level]++
    const model = tile.engineData.scene
    if (model && model.userData.tinted !== debug.checked) {
      model.userData.tinted = debug.checked
      model.traverse(object => {
        const material = object.material
        if (!material?.color) return
        material.userData.baseColor ??= material.color.clone()
        material.color.copy(material.userData.baseColor)
        if (debug.checked) material.color.lerp(new T.Color(colors[level]), .7)
      })
    }
    if (!debug.checked) continue
    if (!helpers.has(tile)) {
      const b = tile.boundingVolume.box
      const box = new T.Box3().setFromCenterAndSize(new T.Vector3(b[0], b[2], -b[1]), new T.Vector3(b[3], b[11], b[7]).multiplyScalar(2))
      const helper = new T.Box3Helper(box, colors[level])
      helper.material.depthTest = false
      helper.renderOrder = 100
      helpers.set(tile, helper)
      scene.add(helper)
    }
    helpers.get(tile).visible = true
  }
  return counts.join(' / ') + '  fine / coarse / spanning'
}

renderer.setAnimationLoop(() => {
  camera.updateMatrixWorld()
  scene.updateMatrixWorld()
  if (spatial) tiles.update()
  const levels = spatial ? inspect() : ''
  renderer.render(scene, camera)
  const { triangles, calls } = renderer.info.render
  output.textContent = failure || [
    levels, triangles.toLocaleString() + ' triangles · ' + calls + ' draws',
    renderer.info.memory.geometries + ' geometries · ' + renderer.info.memory.textures + ' textures',
    spatial ? (tiles.lruCache.cachedBytes / 1e6).toFixed(1) + ' MB estimated tile cache' : '',
    spatial && tiles.loadProgress < 1 ? 'Streaming…' : ''
  ].filter(Boolean).join('\n')
})
