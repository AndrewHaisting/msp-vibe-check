const extent = [-208, -160, 336, 272]
const layers = [15, 18, 22, 28]
const ceiling = 45, base = 5

export function blockLight({ T, renderer, toSun, night, turn, compact }) {
  const sunMap = new T.DepthTexture(...(compact ? [3072, 1536] : [6144, 3072]), T.UnsignedShortType)
  sunMap.minFilter = sunMap.magFilter = T.LinearFilter
  sunMap.compareFunction = T.LessEqualCompare
  const sunTarget = new T.WebGLRenderTarget(sunMap.image.width, sunMap.image.height, { format: T.RedFormat, depthTexture: sunMap })
  const skyTarget = new T.WebGLRenderTarget(extent[2], extent[3], { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false })
  const sun = toSun.clone().applyMatrix4(turn.clone().invert())
  const lens = new T.OrthographicCamera(-128, 122, 46, -58, 1, 420)
  const center = new T.Vector3(-20, 15, -28)
  lens.position.copy(center).addScaledVector(sun, 210)
  lens.lookAt(center)
  lens.updateMatrixWorld()
  const project = new T.Matrix4().multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse)
  const lamps = []
  const lampBook = new T.DataTexture(new Float32Array(255 * 12), 3, 255, T.RGBAFormat, T.FloatType)
  const cellsWide = extent[2] / 4, cellsDeep = extent[3] / 4
  const lampCells = new T.DataTexture(new Uint8Array(cellsWide * 2 * cellsDeep * 4), cellsWide * 2, cellsDeep)
  const uniforms = {
    night,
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

  function sortLamps() {
    const { data } = lampCells.image
    for (let row = 0; row < cellsDeep; row++) for (let column = 0; column < cellsWide; column++) {
      const x = extent[0] + column * 4 + 2, z = extent[1] + row * 4 + 2
      const near = lamps.map(({ spot, power, reach }, i) => {
        const distance = Math.max(0, Math.hypot(spot[0] - x, spot[2] - z) - 2.9)
        return { i, gain: distance < reach ? power * (1 - (distance / reach) ** 2) ** 2 / (distance ** 2 + 4) : 0 }
      }).filter(({ gain }) => gain > .004).sort((a, b) => b.gain - a.gain).slice(0, 8)
      near.forEach(({ i }, k) => {
        data[(row * cellsWide * 2 + column + (k > 3 ? cellsWide : 0)) * 4 + k % 4] = i + 1
      })
    }
    lampBook.needsUpdate = lampCells.needsUpdate = true
  }

  const casters = new T.Scene(), solids = new T.Scene()
  const depth = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide })
  function cast(mesh, solid = true) {
    const copy = new T.Mesh(mesh.geometry, depth)
    copy.layers.enableAll()
    casters.add(copy)
    if (!solid) return
    const plan = new T.Mesh(mesh.geometry, depth)
    solids.add(plan)
  }

  function bake() {
    sortLamps()
    const previous = renderer.getRenderTarget()
    const refresh = renderer.shadowMap.needsUpdate
    renderer.shadowMap.needsUpdate = false
    renderer.setRenderTarget(sunTarget)
    renderer.clear()
    renderer.render(casters, lens)
    const heights = [0, 1].map(() => {
      const map = new T.DepthTexture(extent[2] * 2, extent[3] * 2, T.UnsignedShortType)
      return new T.WebGLRenderTarget(extent[2] * 2, extent[3] * 2, { format: T.RedFormat, depthTexture: map })
    })
    const [left, top, width, height] = extent
    const over = new T.OrthographicCamera(-width / 2, width / 2, height / 2, -height / 2, 0, ceiling - base)
    over.position.set(left + width / 2, ceiling, top + height / 2)
    over.up.set(0, 0, -1)
    over.lookAt(left + width / 2, 0, top + height / 2)
    renderer.setRenderTarget(heights[0])
    renderer.clear()
    renderer.render(solids, over)
    const under = new T.OrthographicCamera(-width / 2, width / 2, height / 2, -height / 2, 0, ceiling - base)
    under.position.set(left + width / 2, base, top + height / 2)
    under.up.set(0, 0, 1)
    under.lookAt(left + width / 2, 100, top + height / 2)
    renderer.setRenderTarget(heights[1])
    renderer.clear()
    renderer.render(solids, under)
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
    renderer.setRenderTarget(skyTarget)
    renderer.render(quad, over)
    renderer.setRenderTarget(previous)
    renderer.shadowMap.needsUpdate = refresh
    quad.geometry.dispose()
    march.dispose()
    for (const target of heights) {
      target.depthTexture.dispose()
      target.dispose()
    }
  }

  function dispose() {
    for (const thing of [sunMap, sunTarget, skyTarget, depth, lampBook, lampCells]) thing.dispose()
  }
  return { uniforms, lamp, cast, bake, dispose }
}
