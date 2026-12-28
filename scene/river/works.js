import { silhouette, stations } from './silhouette.js'
import storefront from '../trails/storefront.glsl'
import { shadeGLSL } from './shade.js'
import { sunGLSL } from '../trails/sun.js'
import { hazeGLSL } from '../haze.js'
import * as T from 'three'
import { waveMap } from '../current.js'
import { FloatRows } from '../records.js'
import { toSun } from '../sky.js'
import { level } from './course.js'

const vertexShader = `
  attribute vec4 finish;
  #ifndef USE_INSTANCING
    attribute vec3 coating;
  #endif
  varying vec2 unitPanel;
  varying vec3 site,face,tint;
  varying vec4 paint;
  #ifdef RIVETED
    varying vec4 plate;
  #endif
  varying float depth;
  void main() {
    #ifdef USE_INSTANCING
      mat4 transform=modelMatrix*instanceMatrix;
      tint=instanceColor;
      unitPanel=vec2(0.);
      #ifdef RIVETED
        vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        vec3 uvw=(position+.5)*size;
        plate=abs(normal.x)>.5?vec4(uvw.zy,size.zy):abs(normal.y)>.5?vec4(uvw.zx,size.zx):vec4(uvw.xy,size.xy);
      #endif
    #else
      mat4 transform=modelMatrix;
      tint=coating;
      int k=gl_VertexID%4;
      unitPanel=vec2(k==1 || k==2?1.:0.,k>=2?1.:0.);
    #endif
    site=(transform*vec4(position,1.)).xyz;
    face=normalize(mat3(transform)*normal);
    paint=finish;
    vec4 eye=viewMatrix*vec4(site,1.);
    depth=-eye.z;
    gl_Position=projectionMatrix*eye;
  }`
const fragmentShader = sunGLSL + `
  varying vec3 site,face,tint;
  varying vec4 paint;
  #ifdef RIVETED
    varying vec4 plate;
  #endif
  varying float depth;
  uniform sampler2D noiseMap, ballast;
  uniform vec3 sun;
  uniform float night;
  varying vec2 unitPanel;
  ${shadeGLSL}
  ${storefront}
  float speckle(vec2 p) {
    vec3 q=fract(p.xyx*vec3(.123,.187,.107));
    q+=dot(q,q.yzx+19.03);
    return fract((q.x+q.z)*q.y);
  }
  void main(){
    vec2 st=vec2(site.x*.72+site.z*.63,site.y);
    vec3 grain=texture2D(noiseMap,st/vec2(19.,34.)).rgb;
    float dust=texture2D(noiseMap,(st+site.zx*.37)/6.).a;
    float streak=texture2D(noiseMap,st/vec2(23.,460.)).b;
    float waterline=site.y-paint.w;
    float dry=smoothstep(.12,.95,waterline+grain.x*.4);
    float direct=max(0.,dot(face,sun));
    float sky=.66+.34*face.y;
    float light=paint.y;
    float lightAtPoint=pathSun(site,face);
    vec3 day=vec3(.31,.402,.53)*sky*(.77+.23*lightAtPoint)+vec3(1.97,1.43,.935)*direct*lightAtPoint;
    day+=vec3(.077,.069,.043)*(1.-abs(face.y));
    vec3 dusk=vec3(.034,.058,.122)*sky+vec3(.03,.041,.069)*direct;
    float patina=.65+grain.z*.28+dust*.26+streak*.16;
    vec3 color=tint*mix(day,dusk,night)*light*patina*mix(.35,1.,dry);
    #ifdef RIVETED
      if(paint.z<0.){
        vec2 edge=min(plate.xy, plate.zw-plate.xy);
        vec2 spacing=fract((plate.xy+.057)/.127)-.5;
        vec2 bolt=edge.x<edge.y?vec2(edge.x-.058,spacing.y*.127):vec2(edge.y-.058,spacing.x*.127);
        float dist=length(bolt);
        float aa=max(.001,.4*length(fwidth(plate.xy)));
        float close=1.-smoothstep(.011,.05,aa);
        float rim=smoothstep(.021-aa,.031+aa,dist);
        float stud=1.-smoothstep(.014-aa,.019+aa,dist);
        float shade=dot(bolt,vec2(-32.,18.))+.64;
        color*=mix(1.,.58+.42*rim+shade*stud,close);
        float seam=min(edge.x,edge.y);
        vec3 oxide=texture2D(noiseMap,st/vec2(1.1,3.6)).gba;
        float wear=oxide.r*.52+oxide.g*.27+oxide.b*.21+grain.x*.31+streak*.26;
        float stain=smoothstep(.884,1.035,wear+.182*(1.-smoothstep(.003,.106,seam)));
        color*=mix(vec3(.97,.992,1.),vec3(.64,.273,.136),stain);
        color*=.68+.47*smoothstep(.0,.14,seam)+.29*(dust-.51);
      }
    #endif
    vec3 accent=paint.x<0.?vec3(.022,.152,1.):vec3(1.);
    float grazing=paint.x<0.?mix(1.,.082,abs(face.y)):1.;
    float courseType=paint.z;
    float emission=abs(paint.x);
    if(courseType>=6.) {
      courseType-=4.;
      vec2 q=unitPanel;
      float falloff=exp(-abs(q.x-.5)*mix(3.8,9.,q.y)-2.85*(1.-q.y));
      emission*=falloff;
      accent=vec3(1.,.673,.313);
    }
    color+=accent*tint*emission*night*grazing;
    if(paint.z<=-10.) {
      vec2 uv=abs(unitPanel-.5);
      float d=length(vec2(.5-uv.y,uv.x*1.55));
      float strength=paint.z < -12.5 ? exp(-6.*uv.x)*(1.-smoothstep(.36,.5,uv.y)) : exp(-4.5*d);
      color+=night*strength*vec3(.018,.125,.432);
    }else if(paint.z<=-2.) {
      vec3 view=normalize(site-cameraPosition);
      vec3 mirror=reflect(view,face);
      float skyline=smoothstep(-.125,.032,mirror.y+.095*(grain.x-.5));
      float horizon=1.-smoothstep(.04,.5,abs(mirror.y));
      vec3 blue=mix(vec3(.032,.048,.048),vec3(.102,.167,.315)+vec3(.25,.217,.162)*horizon,skyline);
      float fresnel=pow(max(0.,1.-abs(dot(face,view))),3.);
      vec2 uv=unitPanel;
      vec2 edge=min(uv,1.-uv);
      bool retail=paint.z<=-6. && paint.z> -9.;
      vec2 bars=abs(fract(uv*vec2(2.,retail?-paint.z-4.:-paint.z)+.5)-.5);
      float aa=max(fwidth(uv.x),fwidth(uv.y));
      float close=1.-smoothstep(.016,.18,aa);
      float aperture=smoothstep(.018,.054,min(edge.x,edge.y));
      float mullion=smoothstep(.006,.045,min(bars.x,bars.y));
      vec3 glass=blue*(.14+.60*fresnel)*mix(1.,.083,night);
      float falloff=.56+.55*smoothstep(.05,.93,uv.y);
      vec3 pane=retail?shopWindow(face,view,uv,blue,abs(paint.x)):color*falloff*mix(.63,1.,night)+glass;
      color=pane*mix(.89,aperture*(.29+.71*mullion),close);
      if(paint.z < -9.15) {
        vec2 slope=vec2(dot(view.xz,vec2(face.z,-face.x)),view.y);
        vec2 inside=vec2(uv.x*.68,uv.y)-vec2(.442,.332)*slope;
        float window=fract(inside.x+site.z*.096+site.x*.03);
        float table=(1.-smoothstep(.22,.269,inside.y))*(1.-smoothstep(.34,.375,abs(window-.5)));
        float post=1.-smoothstep(.018,.055,abs(window-.165));
        float drop=length(vec2(window-.516,(inside.y-.697)*2.06));
        float lamp=1.-smoothstep(.061,.09,drop);
        float shade=1.-.57*smoothstep(.042,.232,abs(inside.y-.558));
        float reflectance=mix(1.,.24,night);
        vec3 room=vec3(.129,.051,.023)*(.63+.66*night)*shade*(1.-post*.73);
        room+=vec3(1.,.516,.176)*(.071+.33*night)*(3.99*lamp+.473*exp(-drop*3.87)+.293*table);
        vec3 pane=room*abs(paint.x)+blue*reflectance*(.366+.454*fresnel);
        pane+=vec3(.129,.104,.067)*exp(-abs(inside.y-.743)*9.36);
        if(paint.z < -9.5) {
          vec2 p=vec2(uv.x-.5,max(0.,uv.y-.717)*1.767);
          float edge=length(p);

          float outline=1.-smoothstep(.461-aa*.3,.478+aa*.3,edge);
          pane=mix(vec3(.79,.734,.611)*mix(1.,.237,night),pane,outline);
        }
        color=pane;
      }
    }
    if(courseType>=5.) {
      vec2 uv=site.xz+site.y*.28;
      float chip=texture2D(ballast,uv*.435).r;
      float mixin=texture2D(ballast,uv.yx*.91).g;
      color*=clamp(.233+2.56*chip+1.14*mixin,.29,1.94)*(.42+1.22*dust);
    }else if(courseType>=4.) {
      vec2 uv=vec2(dot(site.xz,vec2(1.351,.419)),site.y);
      vec2 grid=uv/vec2(5.53,.924);
      vec2 cell=floor(grid);
      vec2 edge=abs(fract(grid)-.5);
      float near=1.-smoothstep(.09,.82,fwidth(grid.y));
      float band=smoothstep(.46,.5,edge.y);
      float seam=smoothstep(.48,.5,edge.x);
      float strip=speckle(cell)-.5;
      vec3 w=normalize(site-cameraPosition);
      vec3 refl=reflect(w,face);
      float skyLight=smoothstep(-.19,.14,refl.y+grain.x*.11-.05);
      float rim=pow(max(0.,1.-abs(dot(face,w))),2.);
      float highlight=pow(max(0.,dot(refl,sun)),16.);
      color+=mix(vec3(.044,.066,.12)*(rim+.04+skyLight*.17)+vec3(.113,.091,.142)*highlight,vec3(.003,.0055,.024)*skyLight,night);
      float height=smoothstep(5.,17.,site.y)*(1.-smoothstep(16.,33.,site.y));
      float pool=pow(.5+.5*sin(uv.x*.497+.69*streak),4.);
      color+=night*height*vec3(.004,.017,.157)*pool*(1.-abs(face.y));
      color*=.86+.18*grain.y+near*(strip*.11-.48*max(band,seam));
    }else if(courseType>=2.) {
      vec2 uv=abs(face.y)>.5?site.xz:vec2(dot(site.xz,vec2(.885,-.466))+dot(site.xz,vec2(.466,.885)),site.y);
      if(courseType>2.46&&courseType<2.465&&abs(face.y)<.5){
        uv.x=dot(site.xz,vec2(-face.z,face.x));
      }
      float wash=texture2D(noiseMap,uv/vec2(4.8,69.)).z;
      vec3 chip=texture2D(noiseMap,uv/2.32).bga*8.-4.;
      color*=clamp(1.+.055*chip.z+.042*chip.x+.49*(wash-.5)+.34*(streak-.5),.58,1.33);
      if(courseType<3.) {
        float bond=courseType-2.;
        vec2 grid=uv/vec2(bond*2.55,bond);
        float close=1.-smoothstep(.13,.76,max(fwidth(grid.x),fwidth(grid.y)));
        grid+=chip.xy*.012*close;
        grid.x+=speckle(vec2(7.,floor(grid.y)))*2.;
        vec2 lip=abs(fract(grid)-.5);
        float seam=smoothstep(.443,.496,max(lip.y,lip.x*1.018));
        float raised=lip.y*lip.y*sign(fract(grid.y)-.5);
        float variation=speckle(floor(grid))-.5;
        color*=1.+close*(.39*variation-.42*seam+.41*raised+.052*chip.x);
        if(abs(bond-.2387)<.0002&&abs(face.y)<.6){
          float t=site.x+site.z*.319;
          float reach=7.64+2.28*sin(t*.349)+1.131*sin(t*.878);
          float edge=reach-site.y+sin(t*2.85)*.743+.364*chip.x+.461*chip.z;
          float cover=smoothstep(-.24,.42,edge)*smoothstep(3.12,4.97,site.y);
          float flicker=texture2D(noiseMap,uv*2.517).a;
          color*=mix(vec3(1.),vec3(.188,.421,.136)*(.35+1.174*flicker+.067*chip.y),cover);
        }
        if(abs(bond-.462)<.0002){
          vec2 q=uv+chip.xy*.0021;
          vec3 gravel=texture2D(ballast,q*.68).rgb;
          vec3 fine=texture2D(ballast,vec2(q.x*.83+q.y*.56,q.y*.83-q.x*.56)*3.06).rgb;
          float shell=texture2D(ballast,q*vec2(.16,.29)).r;
          float grit=gravel.r-.23;
          float pit=1.-smoothstep(.097,.161,gravel.r*.65+fine.r*.35);
          float calcite=smoothstep(.3,.52,gravel.g*.6+fine.r*.4);
          float fade=1.-smoothstep(.008,.091,length(fwidth(uv)));
          float scale=clamp(.985+.86*grit+.82*(fine.r-.23)+.52*(shell-.23)-.22*pit+.106*calcite,.57,1.34);
          float deposit=smoothstep(.041,.28,.62-wash+grit*.56);
          color*=mix(vec3(1.),mix(vec3(1.,.982,.945),vec3(.93,.792,.61),deposit*.55)*scale,fade);
        }
      }else if(courseType>3.2){
        float join=abs(fract(site.y/1.91+.016*grain.x+.5)-.5);
        float run=smoothstep(.541,.809,wash+.168*grain.x+.06*chip.y);
        color*=mix(vec3(.69,.592,.513),vec3(1.028),1.-run*.65);
        color*=.92+.08*smoothstep(0.,.014,join);
        color*=.96+.057*speckle(vec2(31.,floor(site.y/1.91)));
      }else{
        float vertical=texture2D(noiseMap,uv/vec2(7.,190.)).b;
        color*=mix(vec3(.72,.655,.59),vec3(1.07),smoothstep(.27,.55,vertical));
        color*=.72+.28*smoothstep(-.34,3.,site.y+grain.y-.5);
        float iron=fract((site.y+.013*dust)/1.3);
        color*=.91+.09*smoothstep(.002,.034,min(iron,1.-iron));
      }
    }else if(courseType>0.) {
      float course=fract((site.y+grain.r*.015)/courseType);
      float edge=min(course,1.-course);
      float seam=fract((st.x+.73*floor(site.y/courseType))/(2.35*courseType));
      float gap=min(edge,min(seam,1.-seam)*2.35);
      color*=mix(1.,.55+.45*smoothstep(.005,.052,gap),1.-smoothstep(.02,.32,fwidth(site.y/courseType)));
    }
    vec3 air=mix(vec3(.386,.44,.497),vec3(.053,.067,.13),night);
    float fog=depth*${hazeGLSL};
    gl_FragColor=vec4(mix(air,color,exp(-fog*fog)),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

const up = new T.Vector3(0, 1, 0),
  side = new T.Vector3(),
  axis = new T.Vector3(),
  rise = new T.Vector3()
const matrix = new T.Matrix4(),
  color = new T.Color()
export function workshop(scene) {
  const night = { value: 0 }
  const shade = { value: null }
  const material = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { woodlandShade: shade, ...scene.userData.sun, sun: { value: toSun }, noiseMap: { value: waveMap }, ballast: { value: scene.userData.gravel }, night },
  })
  const riveted = new T.ShaderMaterial({
    defines: { RIVETED: 1 },
    uniforms: material.uniforms,
    vertexShader,
    fragmentShader,
  })
  const shadows = []
  function site(name, x, z, dx = 0, dz = 1) {
    const length = Math.hypot(dx, dz)
    dx /= length
    dz /= length
    const water = level(x, z)
    const matrices = new FloatRows(16),
      colors = new FloatRows(3),
      finishes = new FloatRows(4)
    let hasPlates = false
    function save(tint, light = 1, glow = 0, stone = 0) {
      const a = matrices.next(), b = colors.next(), c = finishes.next()
      matrix.toArray(matrices.block, a)
      color.set(tint).toArray(colors.block, b)
      if (stone < 0) hasPlates = true
      finishes.block[c] = glow
      finishes.block[c + 1] = light
      finishes.block[c + 2] = stone
      finishes.block[c + 3] = water
    }
    function box(tint, u, y, t, w, h, d, light, glow, stone) {
      matrix.makeScale(w, h, d).setPosition(u, y, t)
      save(tint, light, glow, stone)
    }
    function beam(tint, a, b, w, h = w, light, glow, stone) {
      axis.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
      const len = axis.length()
      if (len < 0.0001) return
      axis.multiplyScalar(1 / len)
      if (Math.abs(axis.y) > 0.99999) side.set(1, 0, 0)
      else side.crossVectors(up, axis).normalize()
      rise.crossVectors(axis, side).normalize()
      matrix.makeBasis(side.multiplyScalar(w), rise.multiplyScalar(h), axis.multiplyScalar(len + 0.004))
      matrix.setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
      save(tint, light, glow, stone)
    }
    function lamp(u, y, t, tint = 0xffbd70, size = 0.38, gain = 9) {
      box(tint, u, y, t, size, size * 0.68, size, 0.76, gain)
    }
    const verts = new FloatRows(13, 4096)
    const winding = [], runs = []
    const normal = new T.Vector3(),
      d1 = new T.Vector3(),
      d2 = new T.Vector3(),
      center = new T.Vector3()
    let a = Array.from({ length: 4 }, () => new T.Vector3())
    let b = a.map(() => new T.Vector3())
    function vertex(v, glow, light, stone, n = normal) {
      const i = verts.next()
      const block = verts.block
      v.toArray(block, i)
      n.toArray(block, i + 3)
      color.toArray(block, i + 6)
      block[i + 9] = glow
      block[i + 10] = light
      block[i + 11] = stone
      block[i + 12] = water
    }
    function panel(tint, corners, light = 1, glow = 0, stone = 0, normals) {
      color.set(tint)
      const [p, q, r] = a
      for (let i = 0; i < 4; i++) a[i].fromArray(corners[i] ?? corners[2])
      if (!normals) normal.crossVectors(d1.subVectors(q, p), d2.subVectors(r, p)).normalize()
      winding.push(false)
      for (let i = 0; i < 4; i++) vertex(a[i], glow, light, stone, normals?.[i])
    }
    function loft(tint, sections, light = 1, glow = 0, stone = 0) {
      if (sections.length < 2) return
      if (sections.length >= 5 && typeof glow !== 'function') {
        const stops = stations(sections)
        if (stops.length < sections.length) runs.push({ first: winding.length, stops })
      }
      color.set(tint)
      function face(a, b, c, d, brightness, far = brightness) {
        normal.crossVectors(d1.subVectors(b, a), d2.subVectors(c, a)).normalize()
        const reverse = normal.dot(d1.subVectors(a, center)) < 0
        if (reverse) normal.negate()
        winding.push(reverse)
        vertex(a, brightness, light, stone)
        vertex(b, brightness, light, stone)
        vertex(c, far, light, stone)
        vertex(d, far, light, stone)
      }
      for (let j = 0; j < 4; j++) a[j].fromArray(sections[0][j])
      const last = sections.length - 1
      for (let i = 1; i <= last; i++) {
        center.set(0, 0, 0)
        for (let j = 0; j < 4; j++) {
          b[j].fromArray(sections[i][j])
          center.add(a[j]).add(b[j])
        }
        center.multiplyScalar(0.125)
        const intensity = typeof glow === 'function' ? glow((i - 1) / last) : glow
        const next = typeof glow === 'function' ? glow(i / last) : glow
        if (i === 1) face(...a, intensity)
        if (i === last) face(...b, next)
        for (let j = 0; j < 4; j++) {
          const k = (j + 1) % 4
          face(a[j], a[k], b[k], b[j], intensity, next)
        }
        const previous = a
        a = b
        b = previous
      }
    }
    function finish(clip, castsSun = true) {
      const geo = new T.BoxGeometry()
      geo.setAttribute('finish', new T.InstancedBufferAttribute(finishes.pack(), 4))
      const surface = clip
        ? new T.ShaderMaterial({
            uniforms: material.uniforms,
            vertexShader,
            fragmentShader: fragmentShader.replace(
              'void main(){',
              `void main(){
          float t=dot(site.xz-vec2(${x.toFixed(4)},${z.toFixed(4)}),vec2(${dx},${dz}));
          if(t<${clip[0].toFixed(4)}||t>${clip[1].toFixed(4)})discard;
        `,
            ),
          })
        : hasPlates
          ? riveted
          : material
      const object = new T.InstancedMesh(geo, surface, colors.count)
      matrices.pack(object.instanceMatrix.array)
      object.instanceColor = new T.InstancedBufferAttribute(colors.pack(), 3)
      object.userData.sunCaster = castsSun && !clip
      object.userData.workshop = true
      object.name = name
      object.position.set(x, 0, z)
      object.rotation.y = Math.atan2(dx, dz)
      object.computeBoundingSphere()
      if (colors.count) scene.add(object)
      if (verts.count) {
        const geometry = new T.BufferGeometry()
        const buffer = new T.InterleavedBuffer(verts.pack(), verts.width)
        geometry.setAttribute('position', new T.InterleavedBufferAttribute(buffer, 3, 0))
        geometry.setAttribute('normal', new T.InterleavedBufferAttribute(buffer, 3, 3))
        geometry.setAttribute('coating', new T.InterleavedBufferAttribute(buffer, 3, 6))
        geometry.setAttribute('finish', new T.InterleavedBufferAttribute(buffer, 4, 9))
        const Index = verts.count > 65535 ? Uint32Array : Uint16Array
        const indices = new Index(winding.length * 6)
        for (let i = 0; i < winding.length; i++) {
          const k = i * 4, j = i * 6, reverse = winding[i]
          indices[j] = indices[j + 3] = k
          indices[j + 1] = k + (reverse ? 2 : 1)
          indices[j + 2] = k + (reverse ? 1 : 2)
          indices[j + 4] = k + (reverse ? 3 : 2)
          indices[j + 5] = k + (reverse ? 2 : 3)
        }
        geometry.setIndex(new T.BufferAttribute(indices, 1))
        silhouette(geometry, runs)
        const body = new T.Mesh(geometry, material)
        body.userData.sunCaster = castsSun
        body.userData.workshop = true
        body.name = name + ' · profiles'
        body.position.copy(object.position)
        body.rotation.copy(object.rotation)
        scene.add(body)
      }
      return object
    }
    function shadow(width, height) {
      shadows.push({ x, z, dx, dz, width, height })
    }
    return { box, beam, lamp, water, finish, shadow, loft, panel }
  }
  return {
    site,
    shadows,
    shade,
    animations: [],
    night,
    setNight: (n) => {
      night.value = Number(n)
    },
  }
}
