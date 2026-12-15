// A restrained handheld LCD palette. Use a cross-channel matrix on the
// actual pixels so photos and a detached aquarium match the main canvas.
// Rows sum to less than 256, leaving headroom for warm paper-white highlights.
export const screenPalette = /*glsl*/ `
vec3 pocket(vec3 value) {
  vec3 c=clamp(value,0.,1.);
  return (vec3(dot(c,vec3(201.,34.,7.)),
               dot(c,vec3(14.,219.,7.)),
               dot(c,vec3(16.,33.,186.)))+vec3(10.,11.,13.))*(1./256.);
}`
export function soften(p: Uint8ClampedArray) {
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i],
      g = p[i + 1],
      b = p[i + 2]
    p[i] = (201 * r + 34 * g + 7 * b + 2688) >> 8
    p[i + 1] = (14 * r + 219 * g + 7 * b + 2944) >> 8
    p[i + 2] = (16 * r + 33 * g + 186 * b + 3456) >> 8
  }
}
