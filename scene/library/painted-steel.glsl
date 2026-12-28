vec3 paintedSteel(vec3 tint,vec3 stain,vec3 streak,vec3 grit){
  float oxidation=smoothstep(.355,.408,(stain.r-stain.b)*.52+(grit.r-grit.b)*.45);
  vec3 baseCoat=tint*(.81+.42*stain.b+.33*streak.g+.24*grit.g);
  return mix(baseCoat,vec3(.066,.025,.013),oxidation*.94);
}
