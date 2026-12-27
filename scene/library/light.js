import * as T from 'three'
export function blockLight({ renderer, toSun, night, turn, compact, extent, floor, grain }) {
  const layers = [1, 4, 8, 14].map(v => floor + v)
  const ceiling = floor + 31, base = floor - 9
  const scale = Math.min(1, Math.hypot(extent[2], extent[3]) / 480)
  const widthLimit = Math.min(renderer.capabilities.maxTextureSize, compact ? 4096 : 8192)
  const span = Math.min(widthLimit, Math.max(512, Math.ceil(widthLimit * scale / 64) * 64))
  const sunMap = new T.DepthTexture(span, Math.round(span * .375), T.UnsignedShortType)
  sunMap.minFilter = sunMap.magFilter = T.LinearFilter
  sunMap.compareFunction = T.LessEqualCompare
  const sunTarget = new T.WebGLRenderTarget(sunMap.image.width, sunMap.image.height, { format: T.RedFormat, depthTexture: sunMap })
  const skyTarget = new T.WebGLRenderTarget(extent[2], extent[3], { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false })
  const sun = toSun.clone().applyMatrix4(turn.clone().invert())
  const half = Math.hypot(extent[2], extent[3]) * .5
  const rise = half * Math.abs(sun.y) + 30
  const lens = new T.OrthographicCamera(-half, half, rise, -rise, 1, 2 * half + 100)
  const center = new T.Vector3(extent[0] + extent[2] / 2, floor + 1, extent[1] + extent[3] / 2)
  lens.position.copy(center).addScaledVector(sun, half + 50)
  lens.lookAt(center)
  lens.updateMatrixWorld()
  const project = new T.Matrix4().multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse)
  const lamps = []
  const lampBook = new T.DataTexture(new Float32Array(255 * 12), 3, 255, T.RGBAFormat, T.FloatType)
  const cellsWide = extent[2] / 4, cellsDeep = extent[3] / 4
  const lampCells = new T.DataTexture(new Uint8Array(cellsWide * 2 * cellsDeep * 4), cellsWide * 2, cellsDeep)
  const uniforms = {
    night,
    localFloor: { value: floor },
    noiseBook: { value: grain },
    blockDepth: { value: sunMap },
    blockSun: { value: project },
    blockSky: { value: skyTarget.texture },
    skyExtent: { value: new T.Vector4(...extent) },
    blockTurn: { value: new T.Matrix3().setFromMatrix4(turn) },
    lampBook: { value: lampBook },
    lampCells: { value: lampCells },
  }

  function lamp(spot, tint, power, reach, aim = [0, -1, 0], spread = -.2) {
    if (lamps.length === 255) throw Error('Too many district lamps')
    const color = new T.Color(tint).multiplyScalar(power)
    const direction = new T.Vector3(...aim).normalize()
    lampBook.image.data.set([...spot, reach, color.r, color.g, color.b, 0, direction.x, direction.y, direction.z, spread], lamps.length * 12)
    lamps.push({ spot, power, reach })
  }

  let sortedRows = 0
  function sortLamps() {
    const { data } = lampCells.image
    const last = Math.min(cellsDeep, sortedRows + 8)
    for (let row = sortedRows; row < last; row++) for (let column = 0; column < cellsWide; column++) {
      const x = extent[0] + column * 4 + 2, z = extent[1] + row * 4 + 2
      const near = lamps.map(({ spot, power, reach }, i) => {
        const distance = Math.max(0, Math.hypot(spot[0] - x, spot[2] - z) - 2.9)
        return { i, gain: distance < reach ? power * (1 - (distance / reach) ** 2) ** 2 / (distance ** 2 + 4) : 0 }
      }).filter(({ gain }) => gain > .004).sort((a, b) => b.gain - a.gain).slice(0, 8)
      near.forEach(({ i }, k) => {
        data[(row * cellsWide * 2 + column + (k > 3 ? cellsWide : 0)) * 4 + k % 4] = i + 1
      })
    }
    sortedRows = last
    if (sortedRows < cellsDeep) return true
    lampBook.needsUpdate = lampCells.needsUpdate = true
  }

  const depth = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide })
  const plain = new T.Scene()
  const [left, top, width, height] = extent
  const heights = [0, 1].map(() => {
    const map = new T.DepthTexture(width * 2, height * 2, T.UnsignedShortType)
    return new T.WebGLRenderTarget(width * 2, height * 2, { format: T.RedFormat, depthTexture: map })
  })
  const overhead = (y, up, gaze) => {
    const camera = new T.OrthographicCamera(-width / 2, width / 2, height / 2, -height / 2, 0, ceiling - base)
    camera.position.set(left + width / 2, y, top + height / 2)
    camera.up.set(0, 0, up)
    camera.lookAt(left + width / 2, gaze, top + height / 2)
    return camera
  }
  const over = overhead(ceiling, -1, 0), under = overhead(base, 1, 100)

  function offscreen(work) {
    const { autoClear } = renderer, bound = renderer.getRenderTarget(), refresh = renderer.shadowMap.needsUpdate
    renderer.autoClear = false
    renderer.shadowMap.needsUpdate = false
    try {
      work()
    } finally {
      renderer.setRenderTarget(bound)
      renderer.autoClear = autoClear
      renderer.shadowMap.needsUpdate = refresh
    }
  }

  function open() {
    offscreen(() => {
      for (const target of [sunTarget, skyTarget, ...heights]) {
        renderer.setRenderTarget(target)
        renderer.clear()
      }
    })
  }

  function cast(mesh, solid = true) {
    const original = mesh.material
    mesh.material = depth
    mesh.frustumCulled = false
    mesh.layers.set(0)
    plain.add(mesh)
    offscreen(() => {
      renderer.setRenderTarget(sunTarget)
      renderer.render(plain, lens)
      if (solid) for (const [i, camera] of [over, under].entries()) {
        renderer.setRenderTarget(heights[i])
        renderer.render(plain, camera)
      }
    })
    plain.remove(mesh)
    mesh.material = original
    mesh.layers.set(1)
    mesh.frustumCulled = true
  }

  const march = new T.ShaderMaterial({
    uniforms: { above: { value: heights[0].depthTexture }, below: { value: heights[1].depthTexture } },
    depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 at; void main(){ at=uv; gl_Position=vec4(position.xy*2.,0.,1.); }',
      fragmentShader: `
        varying vec2 at;
        uniform sampler2D above, below;
        float blocked(vec2 p,float y){
          vec2 q=p/vec2(${width}.,${height}.);
          if(any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.))))return 0.;
          float roof=${ceiling}.-${ceiling - base}.*texture2D(above,vec2(q.x,1.-q.y)).r;
          float under=${base}.+${ceiling - base}.*texture2D(below,q).r;
          return step(y,roof-.05)*step(under+.05,y);
        }
        float open(vec2 p,float y){
          if(blocked(p,y)>0.)return 0.;
          float sum=0.,total=0.;
          float start=fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);
          for(int i=0;i<12;i++){
            float a=(float(i)+start)*.5236;
            vec2 d=vec2(cos(a),sin(a));
            for(int j=0;j<3;j++){
              float rise=j==0?.27:j==1?.84:2.6;
              float weight=j==0?.25:j==1?.5:.3;
              float clear=1.,walk=.55;
              for(int k=0;k<13;k++){
                clear*=1.-blocked(p+d*walk,y+rise*walk);
                walk*=1.36;
              }
              sum+=clear*weight; total+=weight;
            }
          }
          return sum/total;
        }
        void main(){
          vec2 p=at*vec2(${width}.,${height}.);
          gl_FragColor=vec4(open(p,${layers[0]}.),open(p,${layers[1]}.),open(p,${layers[2]}.),open(p,${layers[3]}.));
        }`,
  })
  const quad = new T.Mesh(new T.PlaneGeometry(1, 1), march)
  quad.frustumCulled = false
  const sheet = new T.Scene()
  sheet.add(quad)

  const bands = 16
  let band = 0
  function bake() {
    const lo = Math.floor(band * height / bands)
    const hi = Math.floor((band + 1) * height / bands)
    skyTarget.scissorTest = true
    skyTarget.scissor.set(0, lo, width, hi - lo)
    offscreen(() => {
      renderer.setRenderTarget(skyTarget)
      renderer.render(sheet, over)
    })
    if (++band < bands) return true
    skyTarget.scissorTest = false
    freeScratch()
  }

  let freed = false
  function freeScratch() {
    if (freed) return
    freed = true
    quad.geometry.dispose()
    march.dispose()
    for (const target of heights) {
      target.depthTexture.dispose()
      target.dispose()
    }
  }

  function dispose() {
    freeScratch()
    for (const thing of [sunMap, sunTarget, skyTarget, depth, lampBook, lampCells]) thing.dispose()
  }
  return { uniforms, lamp, open, cast, sortLamps, bake, dispose }
}
