import { Box3, Group, Vector3 } from 'three'
import { nearby } from './nearby.js'

const approach = 250
const departure = 400

export function districtLayer(parent, index, tools, bounds, load, standin) {
  let loading, build, failure, remove, work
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

  function assemble() {
    const root = new Group()
    const stages = []
    function detail(min, max, range, make) {
      nearby(root, new Box3(new Vector3(...min), new Vector3(...max)), range, make)
    }
    const dispose = build({ ...tools, root, detail, stage: make => stages.push(make) })
    return { root, stages, dispose, ready: false }
  }

  function rehearse(job) {
    if (!job.cast) {
      job.meshes = []
      job.root.traverse(obj => {
        if (obj.isMesh && obj.visible) job.meshes.push(obj)
      })
      job.cast = [...new Map(job.meshes.map(mesh => [mesh.material, mesh])).values()]
      parent.add(job.root)
    }
    const [next] = job.cast
    for (const mesh of job.meshes) mesh.visible = !next || mesh === next
    if (job.onstage) job.onstage.frustumCulled = true
    job.onstage = next
    if (!next) return true
    next.frustumCulled = false
    job.cast.shift()
    return false
  }

  function advance(job, settle) {
    if (job.waiting) return false
    const limit = performance.now() + (tools.budget ?? 0)
    do {
      const result = job.stages[0]?.()
      if (result === true) continue
      job.stages.shift()
      if (result?.then && !settle) {
        job.waiting = true
        const resume = () => { job.waiting = false }
        result.then(resume, resume)
        return false
      }
    } while (job.stages.length && (settle || performance.now() < limit))
    if (job.stages.length) return false
    if (settle || !tools.warm || !job.root.children.length) return true
    job.warming ??= tools.warm(job.root).then(() => { job.ready = true }, () => { job.ready = true })
    return job.ready && rehearse(job)
  }

  function reveal({ root, dispose }) {
    parent.add(root)
    let unregister
    try {
      unregister = index.mount(root)
    } catch (error) {
      root.removeFromParent()
      throw error
    }
    if (standin) standin.visible = false
    return () => {
      if (standin) standin.visible = true
      unregister()
      root.removeFromParent()
      dispose?.()
    }
  }

  function abandon() {
    work?.root.removeFromParent()
    work?.dispose?.()
    work = undefined
  }

  function update(position, settle = false) {
    const distance = bounds.distanceToPoint(position)
    if (distance > departure) {
      remove?.()
      remove = undefined
      abandon()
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
      work ??= assemble()
      if (!advance(work, settle)) return true
      remove = reveal(work)
      work = undefined
    } catch (error) {
      failure = error
      abandon()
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
    [id, districtLayer(parent, index, tools, bounds, load, parent.userData.standins?.[id])])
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
