import { Box3, Group, Vector3 } from 'three'
import { nearby } from './nearby.js'

const approach = 250
const departure = 400

export function districtLayer(parent, index, tools, bounds, load) {
  let loading, build, failure, remove
  let attempt = 0

  function request() {
    if (!loading) {
      loading = load(attempt++).then(module => {
        if (typeof module.default !== 'function') throw Error('Expected a district builder')
        build = module.default
      }).catch(error => {
        failure = error
        console.warn('District unavailable', error.message)
      })
    }
    return loading
  }

  function mount() {
    const root = new Group()
    function detail(min, max, range, make) {
      nearby(root, new Box3(new Vector3(...min), new Vector3(...max)), range, make)
    }
    const dispose = build({ ...tools, detail })
    parent.add(root)
    const unregister = index.mount(root)
    return () => {
      unregister()
      root.removeFromParent()
      dispose?.()
    }
  }

  function update(position) {
    const distance = bounds.distanceToPoint(position)
    if (distance > departure) {
      remove?.()
      remove = undefined
      if (failure) loading = failure = undefined
    }
    if (distance > approach || remove || failure) return false
    if (!build) {
      request()
      return true
    }
    remove = mount()
    return false
  }

  async function prepare(position) {
    if (bounds.distanceToPoint(position) > approach) return
    await request()
    if (failure) throw failure
  }

  return { update, prepare, get mounted() { return Boolean(remove) } }
}
