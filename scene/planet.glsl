uniform sampler2D land, cities, weather;

vec3 solarDirection() {
  // The night view is after sunset with the sun below the northwest horizon.
  return mix(toSun, normalize(vec3(-.927, -.285, .248)), night);
}

vec2 lonLat(vec3 n) {
  vec2 en = eastNorth(n.xz);
  // Reference latitude 44.985378 N, longitude 93.264884 W.
  const vec2 pole = vec2(.7069263, .7072872);
  float lat = asin(clamp(dot(vec2(n.y, en.y), pole), -1., 1.));
  float lon = atan(en.x, n.y * pole.y - en.y * pole.x);
  return vec2(.240930876 + lon / turn, .5 - lat * (2. / turn));
}

vec3 starField(vec3 d, float cells) {
  vec3 a = abs(d);
  vec3 face = a.x > max(a.y, a.z) ? d.yzx : (a.y > a.z ? d.zxy : d.xyz);
  vec2 grid = face.xy / face.z * cells;
  vec2 id = floor(grid);
  vec3 p = fract(vec3(id.xyx + sign(face.z) * 17.) * vec3(.1031, .103, .0973));
  p += dot(p, p.yzx + 33.33);
  vec3 seed = fract((p.xxy + p.yzz) * p.zyx);
  vec2 delta = fract(grid) - mix(vec2(.2), vec2(.8), seed.xy);
  float footprint = clamp(max(length(dFdx(grid)), length(dFdy(grid))), .001, .38);
  float radius = .023 + .038 * pow(seed.z, 84.);
  float width = radius * radius + .19 * footprint * footprint;
  float spot = exp(-dot(delta, delta) / width) * radius * radius / width;
  return mix(vec3(.42, .68, 1.), vec3(1., .8, .56), seed.x) * spot * pow(seed.z, 23.);
}

vec3 solarDisc(vec3 d, vec3 sun) {
  float r = length(d - sun);
  float pix = max(.00003, fwidth(r));
  float core = 1. - smoothstep(.00464 - pix, .00464 + pix, r);
  return vec3(1., .86, .61) * (core * 24. + .00018 / (.000041 + r * r));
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

vec3 geography(vec3 n, float sun, vec3 d) {
  vec2 en = eastNorth(n.xz);
  float tangent = length(en);
  float distance = atan(tangent, n.y) * R;
  vec2 local = surveyUV(en * R, distance);
  vec2 global = lonLat(n);
  float blend = smoothstep(1980000., 3480000., distance);
  vec3 raw = mix(periodic(meridian, local), periodic(land, global), blend);
  float light = 0.;
  if (sun < .09) {
    float lamp = periodic(lamps, local).r;
    float metro = dot(periodic(cities, global), vec3(.23, .64, .13));
    light = mix(lamp, metro, blend);
  }
  vec3 albedo = surfaceColor(raw);
  vec3 ground = groundLight(albedo, light, sun);
  // Blue Marble's oceans and the NIR mask in the Landsat mosaic have a
  // distinct blue floor. Retain sunglint at shallow view angles.
  float water = smoothstep(.02, .105, raw.b - raw.r) * (1. - smoothstep(.22, .5, raw.r));
  water *= smoothstep(32000., 170000., distance);
  ground += water * smoothstep(-.2, .2, sun) * vec3(.004, .023, .056);
  float reflection = dot(normalize(solarDirection() - d), n);
  ground += vec3(1., .84, .61) * water * max(0., sun) * pow(max(0., reflection), 125.) * 2.;
  return ground;
}

// A separate cloud shell gives weather its own parallax and lets its
// shadows fall to the east of the bright side in the afternoon.
float cloudAt(vec3 n) {
  vec2 uv = lonLat(n);
  float raw = periodic(weather, uv).r;
  float reach = length(n.xz) * R;
  // Break up 20 km weather samples in the part of the cloud deck
  // visible at low orbit. Rotate a finer octave to avoid latitudinal bands.
  vec2 p = n.xz;
  float detail = texture2D(weather, p * vec2(1.1, 2.2) + vec2(.23, .46)).r;
  vec2 q = mat2(2.4, -6.4, 3.2, 4.8) * p;
  float edge = texture2D(weather, q + vec2(.58, .37)).r;
  float fine = texture2D(weather, q * 5.1 + vec2(.14, .68)).r;
  float weatherMap = clamp(raw * .96 + .37 * (detail - .37)
          + .24 * (edge - .4) + .13 * (fine - .38), 0., 1.);
  return smoothstep(51000., 192000., reach) * smoothstep(.135, .895, weatherMap);
}

vec3 earthView(vec3 d, vec3 sky) {
  vec3 sun = solarDirection();
  vec3 disc = solarDisc(d, sun);
  float h = cameraPosition.y;
  float altitude = h / R;
  vec2 xz = (cameraPosition.xz - column) / R;
  vec3 eye = vec3(xz.x, 1. + altitude, xz.y);
  float b = dot(eye, d);
  // Don't subtract two Earth-sized squared radii near the river. At
  // orbital distances the cross product resolves a small distant globe.
  float c = altitude * (2. + altitude) + dot(xz, xz);
  vec3 normal = cross(eye, d);
  float det = h < 50000. ? b * b - c : 1. - dot(normal, normal);
  float edge = max(1e-11, fwidth(det) * .52);
  float incidence = sqrt(max(0., det));
  float ground = b < 0. ? smoothstep(-edge, edge, det) : 0.;
  float forward = dot(d, sun);
  if (h < 0. || (h <= 300. && ground == 0.)) return sky + disc;

  vec2 tail = densityAt(h) * columnDepth(abs(b) / (1. + altitude));
  vec3 skyLight = vec3(0.);
  if (ground < 1.) {
    float tangentHeight = -R * det / (1. + sqrt(max(0., 1. - det)));
    vec3 closest = normalize(eye - d * min(b, 0.));
    float elevation = dot(closest, sun);
    vec2 depth = b >= 0. ? tail : 2. * densityAt(tangentHeight) * columnDepth(0.) - tail;
    vec3 space = vec3(.00026, .00056, .0014) + disc;
    space += smoothstep(1000., 8500., h) * (starField(d, 96.) * .79 + starField(d.zxy, 198.) * .4);
    vec3 upper = space * transmission(depth) + scattered(d, elevation, forward, depth);
    skyLight = mix(sky + disc, upper, smoothstep(300., 12300., h));
    if (ground == 0.) return skyLight;
  }

  float t = c / max(.00000001, incidence - b);
  vec3 n = normalize(eye + t * d);
  float mu = dot(n, sun);
  vec3 surface = geography(n, mu, d);
  vec2 depth = max(vec2(0.), columnDepth(incidence) - tail);
  vec3 result = surface * transmission(depth) + scattered(d, mu, forward, depth);

  if (h > 6400.) {
    const float shell = 6400. / R;
    float cloudT = (c - shell * (2. + shell)) /
                   max(.000001, sqrt(max(0., det + shell * (2. + shell))) - b);
    vec3 cloud = normalize(eye + cloudT * d);
    float cover = cloudAt(cloud);
    float shade = cloudAt(normalize(n + sun * (shell / max(.16, mu))));
    float strength = smoothstep(6400., 16000., h);
    result -= strength * surface * transmission(depth) * shade * .72;
    float sunHeight = dot(cloud, sun);
    vec3 bright = mix(vec3(1., .44, .18), vec3(1., .97, .96), smoothstep(.0, .41, sunHeight));
    bright *= (.22 + 1.45 * max(0., sunHeight)) * (.55 + cover);
    vec3 cloudLight = mix(vec3(.008, .017, .038), bright, smoothstep(-.16, .055, sunHeight));
    vec2 air = max(vec2(0.), densityAt(6400.) * columnDepth(max(0., -dot(d, cloud))) - tail);
    cloudLight = cloudLight * transmission(air) + scattered(d, sunHeight, forward, air);
    result = mix(result, cloudLight, strength * cover * .94);
  }
  return mix(skyLight, result, ground);
}
