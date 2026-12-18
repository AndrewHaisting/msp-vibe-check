// One continuous bedding pattern for the bluff and the pieces standing
// proud of it. R stores stone tone. G and B carry normal Y and X.
export const rockGLSL = `
  uniform sampler2D cut;
  vec3 strataAt(vec3 p){
    float u=p.x+.56*p.z;
    vec2 q=vec2(u,p.y+.12*sin(.27*p.z+.11*p.x));
    q.x+=.15*sin(q.y*.715)+.075*sin(q.x*.952);
    vec3 small=texture2D(cut,q*vec2(.154,.193)).rgb;
    vec3 large=texture2D(cut,(q-vec2(.48*p.z,0.))*vec2(.053,.121)).rgb;
    float t=.49+.24*sin(.177*p.x+.39*p.z+.13*p.y);
    vec3 pattern=mix(small,large,t);
    float tone=clamp(1.+(pattern.r-.342)*4.84,.21,1.67);
    return vec3(tone*tone,pattern.gb*2.-1.);
  }
  vec3 battered(vec3 n,vec3 rock){
    vec3 tangent=normalize(vec3(-n.z,.02,n.x));
    vec3 bump=rock.b*tangent+vec3(0.,rock.g,0.);
    return normalize(n+(bump-n*dot(bump,n))*1.47);
  }
`
