uniform sampler2D meridian, lamps;
const float turn = 6.28318530718;

vec2 eastNorth(vec2 xz) {
  return mat2(.5197, -.8543, -.8543, -.5197) * xz;
}

vec3 periodic(sampler2D image, vec2 uv) {
  vec2 dx = dFdx(uv), dy = dFdy(uv);
  dx.x -= round(dx.x);
  dy.x -= round(dy.x);
  return textureGrad(image, uv, dx, dy).rgb;
}

vec2 surveyUV(vec2 en, float metres) {
  float footprint = max(length(dFdx(en)), length(dFdy(en)));
  float r = max(max(20., metres), .45 * footprint);
  return vec2(.5 + atan(en.x + .00001, en.y) / turn, log(r / 20.) / log(175000.));
}

vec3 surfaceColor(vec3 rgb) {
  vec3 c = max(vec3(0.), (rgb - .065) * 1.08);
  float l = dot(c, vec3(.23, .66, .11));
  return pow(max(vec3(.015), mix(vec3(l), c, 1.31)), vec3(2.19));
}

vec3 groundLight(vec3 albedo, float lights, float sun) {
  float day = smoothstep(-.17, .08, sun);
  float high = smoothstep(-.06, .45, sun);
  vec3 lit = mix(vec3(1., .58, .31), vec3(1.14, 1.075, .86), high);
  vec3 light = albedo * (.16 + 1.83 * max(0., sun)) * lit;
  vec3 dark = vec3(.0007, .0019, .006) + albedo * vec3(.068, .12, .235);
  dark += vec3(1., .52, .195) * lights * (.28 + lights * 1.78);
  return mix(dark, light, day);
}

vec3 surveyGround(vec2 xz, float sun) {
  vec2 en = eastNorth(xz - column);
  vec2 uv = surveyUV(en, length(en));
  vec3 color = surfaceColor(periodic(meridian, uv));
  float light = sun > .09 ? 0. : periodic(lamps, uv).r;
  return groundLight(color, light, sun);
}
