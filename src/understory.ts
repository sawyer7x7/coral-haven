import { screenPalette } from './glass.ts'
// Curved pixel ribbons around a flexible stem. Both renderers consume
// these exact meshes. Opening buds and lighting never replace a GPU buffer.
import * as T from 'three'
import { plantLayers, plantH, plantW } from './seaart.ts'
import { joints } from './stalk.ts'
import type { Stalk } from './stalk.ts'
import type { Tank } from './tank.ts'
import { clamp, mix, smooth } from './math.ts'
import { plants } from './meadow.ts'

function strips(id: number) {
  const layers = plantLayers[id]
  const parts = []
  const { form, colors } = plants[id]
  for (let layer = 0; layer < layers.length; layer++) {
    const tile = layers[layer]
    for (let y = 0; y < tile.h; y++)
      for (let x = 0; x < tile.w; ) {
        const c = tile.get(x, y)
        if (!c) {
          x++
          continue
        }
        const start = x
        while (x < tile.w && tile.get(x, y) === c && x < start + 4) x++
        const glowing =
          colors[3] === c
            ? 1
            : colors[2] === c
              ? 0.66
              : form === 'prism' && layer < 2 && c !== 0x221e55
                ? 0.44
                : 0
        parts.push({
          a: start - plantW * 0.5,
          b: x - plantW * 0.5,
          row: y,
          layer,
          r: c >> 16,
          g: (c >> 8) & 255,
          blue: c & 255,
          glowing
        })
      }
  }
  return parts
}
const models = plants.map((_, i) => strips(i))
const capacity = Math.max(...models.map((p) => p.length))
const vertex = /*glsl*/ `
attribute vec3 pigment;
varying vec3 color;
void main(){
 color=pigment;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fragment = /*glsl*/ `
${screenPalette}
varying vec3 color;
void main(){ gl_FragColor=vec4(pocket(color),1.); }`

// Cache one row of each strip layer, so all four corners of a pixel bend
// with its neighbours. Front and back leaf blades curve in opposite ways.
class PlantMesh {
  readonly geometry = new T.BufferGeometry()
  readonly mesh: T.Mesh<T.BufferGeometry, T.ShaderMaterial>
  private position = new T.BufferAttribute(new Float32Array(capacity * 12), 3).setUsage(T.DynamicDrawUsage)
  private pigment = new T.BufferAttribute(new Float32Array(capacity * 12), 3).setUsage(T.DynamicDrawUsage)
  private rows = new Float32Array(4 * (plantH + 1) * 5)
  constructor(scene: T.Scene, material: T.ShaderMaterial) {
    const g = this.geometry
    const indices = new Uint16Array(capacity * 6)
    for (let j = 0; j < capacity; j++) {
      const n = j * 4
      indices.set([n, n + 2, n + 1, n + 1, n + 2, n + 3], j * 6)
    }
    g.setAttribute('position', this.position)
    g.setAttribute('pigment', this.pigment)
    g.setIndex(new T.BufferAttribute(indices, 1))
    this.mesh = new T.Mesh(g, material)
    this.mesh.frustumCulled = false
    this.mesh.userData.seaPlant = true
    this.mesh.renderOrder = 1
    this.mesh.visible = false
    scene.add(this.mesh)
  }
  private corner(row: number, n: number, u: number) {
    const p = this.rows
    this.position.setXYZ(n, p[row] + u * p[row + 3], p[row + 1], p[row + 2] + u * p[row + 4])
  }
  update(t: Tank, stem: Stalk) {
    stem.position(t)
    const id = stem.id
    this.mesh.visible = id !== -1
    if (id < 0) return
    const growth = t.keeper.meadow.growth[id]
    const { x, y, z } = stem.root
    const e = t.eco
    const sway = t.frameTime * 1.39 + id
    const rows = this.rows
    for (let i = 0; i < 4; i++) {
      const narrow = i === 2 ? 0.23 + 0.77 * smooth(0.45, 0.98, growth) : 0.67 + 0.33 * growth
      for (let j = 0; j <= plantH; j++) {
        const h = clamp(1 - j / plantH)
        const p = h * joints
        const s = Math.min(joints - 1, p | 0)
        const k = (i * (plantH + 1) + j) * 5
        const a = (0.25 * Math.sin(sway - 2.6 * h) + 0.12 * Math.cos(i + sway * 0.37)) * h
        const dx = mix(stem.x[s], stem.x[s + 1], p - s)
        const dy = mix(stem.y[s], stem.y[s + 1], p - s)
        const dz = mix(stem.z[s], stem.z[s + 1], p - s)
        rows[k] = dx + h * (i === 0 ? Math.sin(sway * 0.64 - 3 * h) * 0.028 : 0)
        rows[k + 1] = dy
        rows[k + 2] = dz + 0.054 * (i - 1.5) + 0.018 * h * Math.sin(2.2 * h + i)
        rows[k + 3] = (narrow * Math.cos(a)) / plantH
        rows[k + 4] = (narrow * Math.sin(a)) / plantH
      }
    }
    const parts = models[id]
    const red = (1 - e.night * 0.67 + e.sunset * 0.1) * (1 - e.cloud * 0.24)
    const green = (1 - e.night * 0.51) * (1 - e.cloud * 0.21)
    const blue = 1 - e.night * 0.17 - e.sunset * 0.08
    const flash = e.flash * 0.31
    const flicker = 0.78 + 0.19 * Math.sin(sway * 1.29)
    const shade = [0.9, 1, 1.01, 0.97]
    let n = 0
    for (const p of parts) {
      const a = (p.layer * (plantH + 1) + p.row) * 5
      this.corner(a, n, p.a)
      this.corner(a, n + 1, p.b)
      this.corner(a + 5, n + 2, p.a)
      this.corner(a + 5, n + 3, p.b)
      const k = shade[p.layer] / 255
      const glow = p.glowing * e.night * flicker
      const r = p.r * k * mix(red, 1, glow) + flash
      const g = p.g * k * mix(green, 1, glow) + flash
      const b = p.blue * k * mix(blue, 1, glow) + flash
      for (let j = 0; j < 4; j++) this.pigment.setXYZ(n++, r, g, b)
    }
    this.mesh.position.set(x, y, z)
    this.mesh.scale.setScalar(stem.height)
    this.geometry.setDrawRange(0, n * 1.5)
    for (const attr of [this.position, this.pigment]) {
      attr.clearUpdateRanges()
      attr.addUpdateRange(0, n * 3)
      attr.needsUpdate = true
    }
  }
}
export class Understory {
  patches: PlantMesh[]
  constructor(scene: T.Scene) {
    const material = new T.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment })
    this.patches = [0, 1, 2].map(() => new PlantMesh(scene, material))
  }
  update(t: Tank) {
    for (let i = 0; i < 3; i++) this.patches[i].update(t, t.stalks[i])
  }
}
