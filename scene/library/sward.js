import * as T from 'three'
import { surface } from '../model.js'
import { gust } from '../environment/wind.js'

export function vergeMaterial(lit, time) {
  const material = surface(0xffffff, {
    side: T.DoubleSide, vertexColors: true, roughness: 1,
  })
  material.onBeforeCompile = shader => {
    shader.uniforms.clock = time
    shader.vertexShader = gust + 'uniform float clock;\n' +
      shader.vertexShader.replace('#include <project_vertex>', `
        vec3 anchor=instanceMatrix[3].xyz;
        vec4 mvPosition=modelViewMatrix*vec4(anchor,1.);
        float scale=min(3.,projectionMatrix[1][1]*.6);
        float nearEye=1.-smoothstep(8.,16.,length(mvPosition.xyz)/scale);
        vec3 offset=mat3(instanceMatrix)*transformed;
        float tip=max(0.,offset.y);
        if(tip>.024){
          vec3 ground=(modelMatrix*vec4(anchor,1.)).xyz;
          float pulse=windAt(ground.xz,clock)*sin(clock*3.1-ground.x*2.27-ground.z*1.65);
          offset.xz+=vec2(1.,-.35)*pulse*2.7*tip*tip;
        }
        offset.y=offset.y*nearEye-.032*(1.-nearEye);
        mvPosition+=modelViewMatrix*vec4(offset,0.);
        gl_Position=projectionMatrix*mvPosition;
      `)
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', `
      #include <normal_fragment_begin>
      normal*=faceDirection;
    `)
  }
  return lit(material)
}
