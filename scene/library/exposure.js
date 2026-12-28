import * as T from 'three'

export function skyExposure(renderer) {
  const depth = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide })
  const plain = new T.Scene()
  plain.matrixWorldAutoUpdate = false
  plain.overrideMaterial = depth
  const scratch = [0, 1].map(() => new T.WebGLRenderTarget(1, 1, {
    format: T.RedFormat, depthTexture: new T.DepthTexture(1, 1, T.UnsignedShortType),
  }))

  const march = new T.ShaderMaterial({
    uniforms: {
      above: { value: null }, below: { value: null },
      area: { value: new T.Vector2() }, limits: { value: new T.Vector3() }, origin: { value: new T.Vector2() },
    },
    depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 at; void main(){ at=uv; gl_Position=vec4(position.xy*2.,0.,1.); }',
      fragmentShader: `
        varying vec2 at;
        uniform sampler2D above, below;
        uniform vec2 area, origin;
        uniform vec3 limits;
        float blocked(vec2 p,float y){
          ivec2 size=textureSize(above,0);
          ivec2 q=ivec2(ceil(p*2.))-2*ivec2(origin)+47;
          if(any(lessThan(q,ivec2(0)))||any(greaterThanEqual(q,size)))return 0.;
          float roof=limits.y-(limits.y-limits.x)*texelFetch(above,ivec2(q.x,size.y-1-q.y),0).r;
          float under=limits.x+(limits.y-limits.x)*texelFetch(below,q,0).r;
          return step(y,roof-.05)*step(under+.05,y);
        }
        float open(vec2 p,float y){
          float clearHere=1.-.25*(blocked(p,y)+blocked(p+vec2(.25,0.),y)
            +blocked(p+vec2(0.,.25),y)+blocked(p+.25,y));
          if(clearHere==0.)return 0.;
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
                if(blocked(p+d*walk,y+rise*walk)>.5){clear=0.;break;}
                walk*=1.36;
              }
              sum+=clear*weight; total+=weight;
            }
          }
          return clearHere*clearHere*sum/total;
        }
        void main(){
          vec2 p=floor(at*area)+.5+origin;
          gl_FragColor=vec4(open(p,limits.z+1.),open(p,limits.z+4.),open(p,limits.z+8.),open(p,limits.z+14.));
        }`,
  })
  const quad = new T.Mesh(new T.PlaneGeometry(1, 1), march)
  quad.frustumCulled = false
  const sheet = new T.Scene()
  quad.layers.set(1)
  sheet.add(quad)

  function prepare() {
    if (renderer.getContext().isContextLost()) return
    const shape = quad.geometry
    const batch = new T.InstancedMesh(shape, depth, 1)
    const scene = new T.Scene()
    scene.add(batch, new T.Mesh(shape, depth))
    const lens = new T.OrthographicCamera()
    lens.layers.enable(1)
    const previous = renderer.getRenderTarget()
    renderer.setRenderTarget(scratch[0])
    try {
      renderer.compile(scene, lens)
      renderer.compile(sheet, lens)
    } finally {
      renderer.setRenderTarget(previous)
      batch.dispose()
    }
  }
  prepare()
  renderer.domElement.addEventListener('webglcontextrestored', prepare)

  let active

  function* bake(block, neighbors) {
    const { light, frame, floor } = block
    const [left, top, w, h] = light.extent
    const ceiling = floor + 31, base = floor - 9
    const target = new T.WebGLRenderTarget(w, h, { depthBuffer: false })
    const camera = new T.OrthographicCamera(-w / 2 - 24, w / 2 + 24, h / 2 + 24, -h / 2 - 24, 0, ceiling - base)
    camera.layers.set(1)
    light.pending = target
    const center = new T.Vector3(left + w / 2, floor, top + h / 2).applyMatrix4(frame)
    for (const other of neighbors) plain.children.push(...other.solids)
    try {
      light.offscreen(() => {
        for (const [i, height] of [ceiling, base].entries()) {
          const entry = scratch[i]
          entry.setSize(w * 2 + 96, h * 2 + 96)
          camera.position.copy(center).setY(height)
          camera.up.set(0, 0, i ? 1 : -1).transformDirection(frame)
          camera.lookAt(center)
          renderer.setRenderTarget(entry)
          renderer.clear()
          renderer.render(plain, camera)
        }
      })
    } finally {
      plain.children.length = 0
    }
    const uniforms = march.uniforms
    uniforms.above.value = scratch[0].depthTexture
    uniforms.below.value = scratch[1].depthTexture
    uniforms.area.value.set(w, h)
    uniforms.limits.value.set(base, ceiling, floor)
    uniforms.origin.value.set(left, top)
    const rows = Math.max(1, Math.ceil(2600 / w))
    target.scissorTest = true
    for (let start = 0; start < h; start += rows) {
      yield
      target.scissor.set(0, start, w, Math.min(rows, h - start))
      light.offscreen(() => {
        renderer.setRenderTarget(target)
        renderer.render(sheet, camera)
      })
    }
    target.scissorTest = false
    light.sky?.dispose()
    light.sky = target
    light.pending = null
    light.uniforms.blockSky.value = target.texture
    light.neighbors = neighbors.map(b => b.group.id)
  }

  function reset() {
    active = null
    for (const item of scratch) item.dispose()
  }

  function update(blocks, deadline, settle) {
    if (!blocks.length) {
      if (active || scratch[0].width > 1) {
        reset()
        for (const item of scratch) item.setSize(1, 1)
      }
      return false
    }
    if (active && !blocks.includes(active.block)) active = null
    let waiting = false
    for (const block of blocks) {
      const { light } = block
      if (light.sky) {
        const mix = light.uniforms.skyMix
        mix.value = settle ? 1 : Math.min(1, mix.value + .08)
        if (mix.value < 1) waiting = true
      }
      if (active || (light.fixed ? !light.extent[2] || !light.extent[3] : block.distance > 230)) continue
      const neighbors = blocks.filter(other => other.solids.length && block.halo.intersectsBox(other.box))
      if (light.neighbors?.length === neighbors.length && neighbors.every(b => light.neighbors.includes(b.group.id))) continue
      if (!neighbors.length) {
        light.uniforms.skyMix.value = -1
        light.neighbors = []
        continue
      }
      active = { block, job: bake(block, neighbors) }
    }
    if (!active) return waiting
    let passes = 0
    do {
      if (active.job.next().done) {
        active = null
        break
      }
    } while (++passes < (settle ? 20 : 4) && performance.now() < deadline)
    return true
  }

  return { update, reset, depth }
}
