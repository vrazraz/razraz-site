// All scales are in print space. The grain and the embossed facets stay
// attached to the badge while their reflections move with the camera.
vec2 foilHash(vec2 p) {
  vec3 h = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973));
  h += dot(h, h.yzx + 33.33);
  return fract((h.xx + h.yz) * h.zy);
}

vec2 foilNoise(vec2 p) {
  vec2 i = floor(p), f = smoothstep(0.0, 1.0, fract(p));
  return mix(mix(foilHash(i), foilHash(i + vec2(1, 0)), f.x),
             mix(foilHash(i + vec2(0, 1)), foilHash(i + 1.0), f.x), f.y) * 2.0 - 1.0;
}

// The ordered pair of nearest sites splits each cell into irregular shards.
vec2 foilFacet(vec2 p) {
  vec2 first = vec2(0.0), second = vec2(0.0);
  float d1 = 10.0, d2 = 10.0;
  for (int x = -1; x <= 1; x++) {
    for (int y = -1; y <= 1; y++) {
      vec2 site = floor(p) + vec2(x, y);
      vec2 delta = site + 0.1 + 0.8 * foilHash(site) - p;
      float d = dot(delta, delta);
      if (d < d1) {
        second = first; d2 = d1;
        first = site; d1 = d;
      } else if (d < d2) {
        second = site; d2 = d;
      }
    }
  }
  return foilHash(first + 5.71 * second) * 2.0 - 1.0;
}

struct FoilSurface {
  vec2 facet;
  vec2 grain;
  vec2 warp;
};

FoilSurface etchedMetal(vec2 p) {
  FoilSurface s;
  s.facet = foilFacet(mat2(0.88, 0.47, -0.47, 0.88) * p * vec2(11.0, 8.0));
  s.grain = foilNoise(p * 421.0) + 0.48 * foilNoise(p * 184.0);
  s.warp = foilNoise(p * 12.0) + 0.24 * foilNoise(p * 36.0);
  return s;
}

vec3 foilLight(FoilSurface s, vec2 p, vec3 reflected, vec3 litMetal) {
  // Different grating directions disperse light at different angles. Broader
  // ripples bend the spectrum within each facet, with a finer sanded finish.
  vec2 groove = normalize(vec2(0.8, -0.4) + 0.62 * s.facet);
  vec2 ray = reflected.xy + 0.065 * s.warp;
  float phase = dot(ray, groove) + dot(p, vec2(1.4, 1.1)) + 0.53 * s.facet.y;
  float flash = smoothstep(0.55, 0.97, cos(6.2831853 * phase));
  float hue = dot(p, vec2(1.8, -2.1)) + dot(ray, vec2(0.72, 0.42)) + 0.48 * s.facet.x;
  vec3 bands = 0.5 + 0.5 * cos(6.2831853 * (hue + vec3(0.0, 0.667, 0.333)));
  vec3 spectrum = bands * bands * bands;
  float satin = 0.5 + 0.5 * cos(4.0 * dot(ray, vec2(0.7, -0.8)) + 3.0 * s.facet.y);
  vec3 metal = litMetal * 0.24 / (1.0 + litMetal) + vec3(0.021, 0.018, 0.023) + 0.14 * satin * satin;
  vec3 light = mix(metal, spectrum * 0.82 + 0.008, 0.96 * flash);
  return light * (1.0 + 0.31 * s.grain.x);
}
