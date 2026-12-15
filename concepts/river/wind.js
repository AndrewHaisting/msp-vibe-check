// Shared moving front, in metres and seconds, for the crowns and river.
export const gust = /* glsl */ `
  float windAt(vec2 p, float t){
    float along=dot(p,vec2(.94,-.35));
    float wave=along*.14-t*.48+.48*sin(p.y*.22+t*.54);
    return .24+.76*smoothstep(-.08,.98,sin(wave));
  }
`
