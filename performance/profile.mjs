export function markShaders() {
  const gl = WebGL2RenderingContext.prototype
  const source = gl.shaderSource
  const nonce = Math.floor(Math.random() * 10000000) + 1
  const state = window.testPrograms = { nonce, marked: 0, total: 0 }
  gl.shaderSource = function(shader, code) {
    const pattern = /void\s+main\s*\(\s*(?:void)?\s*\)/
    const output = /\bgl_FragColor\b/.test(code)
    state.total++
    if (output && pattern.test(code)) {
      state.marked++
      code = code.replace(pattern, 'void unmarkedMain()') +
        '\nvoid main(){unmarkedMain();if(gl_FragCoord.x < -' + nonce + '.)gl_FragColor=vec4(0.);}\n'
    }
    source.call(this, shader, code)
  }
}

export function traceLoading() {
  const marks = {}, events = [], costs = {}
  const now = () => performance.now()
  const trace = window.mobileTrace = { marks, events, costs, frame: null }
  const watch = (target, name) => {
    const fn = target[name]
    const entry = costs[name] = { total: 0, calls: 0, peak: 0 }
    target[name] = function(...args) {
      const t = now()
      const value = fn.apply(this, args)
      const ms = now() - t
      marks[name] ??= t
      entry.total += ms
      entry.calls++
      entry.peak = Math.max(ms, entry.peak)
      if (ms > 1.25) {
        const event = { name, t, ms, frame: trace.frame }
        if (name === 'bufferData') event.bytes = args[1]?.byteLength ?? args[1]
        if (name === 'texSubImage2D') {
          const image = args.at(-1)
          event.size = args.length === 7 ? [image?.width, image?.height] : args.slice(4, 6)
        }
        events.push(event)
      }
      return value
    }
  }
  watch(HTMLCanvasElement.prototype, 'getContext')
  for (const name of ['compileShader', 'linkProgram', 'getProgramInfoLog', 'getShaderInfoLog', 'getProgramParameter', 'getUniformLocation',
    'getActiveUniform', 'bufferData', 'texStorage2D', 'texSubImage2D', 'texImage2D', 'generateMipmap'])
    watch(WebGL2RenderingContext.prototype, name)
  document.addEventListener('DOMContentLoaded', () => { marks.dom = now() })
  if (PerformanceObserver.supportedEntryTypes.includes('longtask')) {
    const observer = new PerformanceObserver(list => {
      for (const { startTime, duration } of list.getEntries()) events.push({ name: 'longtask', t: startTime, ms: duration })
    })
    observer.observe({ type: 'longtask', buffered: true })
  }
}

export function profileStart() {
  const trace = window.mobileTrace
  if (!trace) return
  trace.rows = []
  trace.frame = -61
  if (trace.installed) return
  trace.installed = true
  const { world, renderer, view } = window.riverBench
  renderer.setAnimationLoop(null)
  renderer.info.autoReset = false
  let programs = renderer.info.programs.length
  const incoming = renderer.info.reset
  renderer.info.reset = function() {
    trace.frame++
    trace.row = { t: performance.now(), frame: trace.frame, update: 0, render: 0, tiles: 0, main: 0, passes: 0, other: 0, calls: 0, offscreen: 0 }
    trace.rows.push(trace.row)
    return incoming.call(this)
  }
  function watch(obj, key, phase) {
    const fn = obj[key]
    obj[key] = function(...args) {
      if (!trace.row) return fn.apply(this, args)
      const start = performance.now()
      const before = renderer.info.render.calls
      const result = fn.apply(this, args)
      const ms = performance.now() - start
      if (phase === 'render') {
        trace.row.calls = renderer.info.render.calls
        if (programs < renderer.info.programs.length)
          trace.row.newPrograms = renderer.info.programs.slice(programs).map(program => program.name)
        programs = renderer.info.programs.length
      }
      if (phase) trace.row[phase] += ms
      else {
        trace.row[args[1] === view.camera ? 'main' : 'other'] += ms
        if (args[1] !== view.camera) trace.row.offscreen += renderer.info.render.calls - before
        trace.row.passes++
      }
      return result
    }
  }
  watch(world, 'update', 'update')
  watch(world, 'render', 'render')
  watch(world.districts, 'update', 'tiles')
  watch(renderer, 'render')
}

export function profileData() {
  if (!window.mobileTrace) return
  const { marks, events, costs, rows } = window.mobileTrace
  const output = { marks, events: events.splice(0), costs, rows }
  window.mobileTrace.row = null
  window.mobileTrace.rows = []
  return output
}
