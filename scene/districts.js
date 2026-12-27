import { Box3, Group, Vector3 } from 'three'
import { nearby } from './nearby.js'

const approach = 250
const departure = 400

export function districtLayer(parent, index, tools, bounds, load) {
  let loading, build, failure, remove
  let attempt = 0
  let departed = false

  function request() {
    if (departed && failure) {
      failure = undefined
      if (!build) loading = undefined
    }
    if (!loading) {
      departed = false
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
    let unregister
    try {
      unregister = index.mount(root)
    } catch (error) {
      root.removeFromParent()
      dispose?.()
      throw error
    }
    return () => {
      unregister()
      root.removeFromParent()
      dispose?.()
    }
  }

  function update(position, settle = false) {
    const distance = bounds.distanceToPoint(position)
    if (distance > departure) {
      remove?.()
      remove = undefined
      departed = true
    }
    if (distance > approach || remove) return false
    request()
    if (failure) {
      if (settle) throw failure
      return false
    }
    if (!build) return true
    departed = false
    try {
      remove = mount()
    } catch (error) {
      failure = error
      if (settle) throw error
      console.warn('District mount failed', error.message)
    }
    return false
  }

  async function prepare(position) {
    if (bounds.distanceToPoint(position) > approach) return
    await request()
    if (failure) throw failure
  }

  return { update, prepare, get mounted() { return Boolean(remove) } }
}

export function districtController(parent, index, tools, catalog) {
  const layers = Object.entries(catalog).map(([id, { bounds, load }]) =>
    [id, districtLayer(parent, index, tools, bounds, load)])
  return {
    update(position, settle) {
      let pending = false
      for (const [, layer] of layers) {
        if (layer.update(position, settle)) pending = true
      }
      return pending
    },
    prepare(position) {
      return Promise.all(layers.map(([, layer]) => layer.prepare(position)))
    },
    get mounted() {
      return Object.fromEntries(layers.map(([id, layer]) => [id, layer.mounted]))
    },
  }
}
