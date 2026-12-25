// Adapted from Magic UI's Liquid surface for the portfolio's cream and blue palette.
export const RIPPLE_SURFACE = `
vec3 surface(vec2 p) {
  vec3 n = normal(p, 15., 4.6);
  vec2 q = (p + n.xy * 18.) / size;
  float rim = edge(p);
  float open = 1. - label(p);

  vec3 c = mix(vec3(.91, .91, .90), vec3(.78, .81, .86), smoothstep(.1, .6, q.y));
  c = mix(c, vec3(.88, .90, .93), smoothstep(.62, 1.25, q.y + .12 * sin(q.x * 5.)));
  c += vec3(.06, .08, .12) * max(wave(p, 20.), 0.) * mix(.3, .6, open);
  c += mix(vec3(.03, .04, .06), vec3(.06, .07, .08), open) * ring(p, 3.) + vec3(.01, .02, .03) * wake(p, 40.);

  float sky = max(dot(n, normalize(vec3(-.25, -.8, .55))), 0.);
  c += vec3(.12, .13, .14) * smoothstep(.8, .99, sky) * smoothstep(1.5, 3.5, rim) * mix(.25, 1., open);
  c += vec3(.05, .06, .08) * exp(-abs(rim - .7) * 1.6) * (1. - p.y / size.y);
  float bounce = max(dot(n, normalize(vec3(.2, .8, .5))), 0.);
  return c + vec3(.03, .04, .05) * pow(bounce, 6.);
}
`
