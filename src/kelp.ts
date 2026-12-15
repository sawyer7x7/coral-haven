import { screenPalette } from './glass.ts'
import * as T from 'three'
import { fromScreen, random, RATIO, TAU } from './math.ts'
import type { Uniforms } from './optics.ts'
import { lighting } from './optics.ts'

// Twisted ribbon fronds anchored along the ledges. Averaging the motion at
// each root keeps neighbouring fronds in phase as the current changes.
const stands = [
  [0.041, 0.459, 0.64, 2.46, 5, 0.109],
  [0.974, 0.69, 1.55, 2.47, 6, 0.13],
  [0.012, 0.834, 2.8, 1.91, 6, 0.085],
  [0.122, 1.037, 4.42, 1.17, 12, 0.059],
  [0.234, 0.908, 2.84, 0.68, 6, 0.061],
  [0.798, 1.012, 3.84, 1.53, 10, 0.071],
  [0.983, 0.984, 3.9, 1.71, 7, 0.099]
]
const vert = /*glsl*/ `
${lighting}
attribute vec4 leaf;
attribute vec3 base;
varying vec3 tint;
varying float edge;
varying float progress;
void main() {
  float height=leaf.y;
  float s=uTime*(.82+uWind*.52)+base.x*.65;
  vec3 p=position;
  float bend=.48*sin(s-4.3*height)+.31*sin(s*1.37+leaf.z-3.5*height);
  float twist=leaf.z+leaf.y*6.3+.67*bend;
  p.x+=height*leaf.w*(bend*(.12+.22*uWind)+.12);
  p.z+=height*leaf.w*.091*cos(s*1.27-4.5*height);
  p.xz+=vec2(cos(twist),sin(twist))*leaf.x;
  vec3 wp=(modelMatrix*vec4(p+base,1.)).xyz;
  float front=cos(twist)*.5+.5;
  float light=.41*height+.22*front+.21*sin(1.3*twist)+.1*focusLight(wp);
  tint=vec3(light+.36*height,sin(leaf.z*8.1)*.45+.47,height);
  edge=sign(leaf.x);
  progress=height;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`
const frag = /*glsl*/ `
${screenPalette}
${lighting}
varying vec3 tint;
varying float edge;
varying float progress;
void main(){
  float value=tint.x+.14*(1.-step(.2,abs(edge)));
  vec3 green=mix(vec3(.08,.75,.72),vec3(.5,.92,.28),step(.65,tint.y));
  vec3 pale=mix(vec3(.39,1.,.79),vec3(.84,1.,.43),step(.65,tint.y));
  vec3 c= value<.21 || abs(edge)>.74 ? vec3(.08,.105,.32):
          value<.4 ? vec3(.026,.28,.40) :
          value<.62 ? vec3(.0,.53,.5) :
          value<.82 ? green : pale;
  c=ambientLight(c)+uNight*vec3(.026,.059,.14);
  gl_FragColor=vec4(pocket(c),smoothstep(0.,.17,progress));
}`
export function kelp(scene: T.Scene, uniforms: Uniforms) {
  const rng = random(52039),
    positions: number[] = [],
    leaf: number[] = [],
    base: number[] = [],
    index: number[] = []
  for (const [u, v, z, size, count, width] of stands) {
    const root = fromScreen(u, v, z)
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996,
        sw = Math.sin(a)
      const h = size * (0.57 + 0.53 * rng()),
        seed = TAU * rng(),
        first = positions.length / 3
      for (let j = 0; j <= 12; j++) {
        const t = j / 12
        const r = 0.5 - 0.5 * Math.cos(2 * TAU * t + seed)
        const x = sw * (0.19 + 0.25 * t) * h + Math.sin(t * 7 + seed) * h * t * 0.064
        const y = h * t * (0.84 + 0.15 * Math.cos(sw))
        const w = width * (0.69 + r * 0.55) * (0.16 + 0.84 * Math.sin(t * 2.83 + 0.31))
        for (let k = -1; k <= 1; k++) {
          positions.push(x, y, h * (Math.cos(a) * 0.177 + 0.12 * t) + Math.abs(k) * w * 0.3)
          leaf.push(j === 12 ? 0 : w * k, t, seed, h)
          base.push(root.x, root.y, root.z)
          if (j < 12 && k < 1) {
            const e = first + j * 3 + k + 1
            index.push(e, e + 1, e + 3, e + 3, e + 1, e + 4)
          }
        }
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('leaf', new T.Float32BufferAttribute(leaf, 4))
  g.setAttribute('base', new T.Float32BufferAttribute(base, 3))
  g.setIndex(index)
  const m = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms,
      vertexShader: vert,
      fragmentShader: frag,
      transparent: true,
      side: T.DoubleSide,
      forceSinglePass: true
    })
  )
  m.frustumCulled = false
  m.userData.kelp = true
  scene.add(m)
  return (aspect: number) => {
    m.scale.x = aspect / RATIO
  }
}
