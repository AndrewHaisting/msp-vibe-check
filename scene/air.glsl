vec3 solarDirection() {
  // The night view is after sunset with the sun below the northwest horizon.
  return mix(toSun, normalize(vec3(-.927, -.285, .248)), night);
}

// Approximate slant column in vertical scale heights. At grazing incidence,
// the spherical surface falls away quadratically. The half Gaussian along
// the tangent integrates to sqrt(pi * R / (2 * scaleHeight)).
vec2 columnDepth(float mu) {
  vec2 ratio = vec2(8000., 1200.) * (2. / (3.14159265 * R));
  return 1. / (.5 * mu + sqrt(.25 * mu * mu + ratio));
}

vec2 densityAt(float h) {
  return exp(-max(0., h) / vec2(8000., 1200.));
}

vec3 transmission(vec2 depth) {
  return exp(-max(vec3(0.), vec3(.049, .112, .222) * depth.x + .032 * depth.y));
}

vec3 scattered(vec3 d, float sun, float forward, vec2 depth) {
  float day = smoothstep(-.22, .09, sun);
  float glare = pow(max(0., forward), 12.);
  float haze = depth.y / max(.0001, depth.x + depth.y);
  vec3 noon = mix(vec3(.43, .68, 1.18), vec3(1.2, 1.09, .96), haze);
  float path = smoothstep(1., 6., depth.x);
  float up = smoothstep(-.45, .12, d.y);
  noon *= (.60 + .32 * forward * forward) * mix(.40, 1., max(path, up));
  noon += vec3(1., .64, .32) * glare * (.38 + 1.35 * haze);
  vec3 twilight = vec3(.98, .341, .08) * (.54 + glare);
  vec3 tint = mix(twilight, noon, smoothstep(-.12, .14, sun));
  return mix(vec3(.0046, .016, .047), tint, day) * (1. - transmission(depth));
}

// A shallow summer haze layer. Contrast should fall off with range
// even when the observer is still inside the denser air near the water.
vec3 mist(vec3 d) {
  float sunward = .5 + .5 * dot(normalize(d.xz + .00001), normalize(toSun.xz));
  vec3 cool = vec3(.42,.505,.62);
  vec3 gold = vec3(.84,.6,.397);
  vec3 tint = mix(cool, gold, pow(sunward, 3.));
  return mix(tint, vec3(.024,.034,.072) + vec3(.038,.014,.006) * sunward, night);
}

vec3 valleyAir(vec3 color, vec3 d, float range) {
  float h = max(cameraPosition.y, 0.);
  float haze = .000224 * exp(-h / 620.) + .000019 * exp(-h / 2300.);
  float path = range * haze;
  return mix(mist(d), color, exp(-path * path));
}

// Between the observer and an object on the local elevation mesh,
// use the same air column as the sphere behind it.
vec3 aerialPerspective(vec3 color, vec3 offset) {
  vec3 d = normalize(offset);
  float h = max(0., cameraPosition.y);
  float ray = max(0., -d.y);
  float incidence = sqrt(max(0., ray * ray - (2. * h / R) * (1. - ray * ray)));
  vec2 depth = max(vec2(0.), columnDepth(incidence) - densityAt(h) * columnDepth(ray));
  vec3 sun = solarDirection();
  return valleyAir(color * transmission(depth) + scattered(d, sun.y, dot(d,sun), depth), d, length(offset));
}
