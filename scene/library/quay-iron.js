import * as T from 'three'
import { surface } from '../model.js'
import { bindReveal, fadeMaterial } from '../engine/reveal.js'

function iron(lit, map, options) {
  const material = surface(0xffffff, { metalness: 0.41, roughness: 0.37, ...options })
  material.onBeforeCompile = shader => {
    shader.uniforms.oxide = { value: map }
    shader.fragmentShader = 'uniform sampler2D oxide;\n' + shader.fragmentShader
      .replace('#include <color_fragment>', `
        #include <color_fragment>
        vec3 here=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
        vec2 uvMetal=(here.xy+vec2(.31,-.81)*here.z)*.75;
        float rust=texture2D(oxide,uvMetal).g;
        diffuseColor.rgb*=clamp(.78+1.78*rust,.74,1.36);
      `).replace('#include <emissivemap_fragment>', `
        #include <emissivemap_fragment>
        vec3 ray=reflect(-normalize(vViewPosition),normal);
        float skyward=(vec4(ray,0.)*viewMatrix).y;
        float sky=1.-.77*(1.-smoothstep(17.,31.,abs(here.x-61.)));
        float strip=exp(-16.*abs(skyward-.24))+.31*smoothstep(.13,.7,skyward);
        totalEmissiveRadiance+=mix(vec3(.034,.053,.072),vec3(.004,.006,.012),afterDark)*
          strip*(.7+rust)*sky;
      `)
  }
  return lit(material)
}

function contact() {
  return new T.ShaderMaterial({
    uniforms: { presence: { value: 1 } },
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
    vertexShader: `
      varying vec2 corner;
      void main(){
        corner=position.xz*2.;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float presence;
      varying vec2 corner;
      void main(){
        vec2 p=abs(corner);
        float r=mix(length(p),max(p.x,p.y),.57);
        float alpha=.23*(1.-smoothstep(.13,.99,r))+.53*(1.-smoothstep(.18,.4,r));
        gl_FragColor=vec4(.002,.002,.003,alpha*presence);
      }`,
  })
}

export function railingMaterials(lit, map) {
  const railContact = contact()
  railContact.onBeforeRender = (renderer, scene, camera, geometry, mesh) => bindReveal(railContact, mesh)
  const lanternCase = surface(0xbfdde5, {
    transparent: true, opacity: 0.19, depthWrite: false, roughness: 0.15, metalness: 0.13,
  })
  return {
    railContact,
    quayRail: fadeMaterial(iron(lit, map, { vertexColors: true })),
    quayLantern: fadeMaterial(iron(lit, map, { color: 0x423f3e })),
    lanternCase: fadeMaterial(lanternCase),
  }
}
