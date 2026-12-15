import { naturalFish } from './naturalist.ts'
import { fineSprite } from './scales.ts'
import { screenPalette } from './glass.ts'
import * as T from 'three'
import { angleDelta, mix, smooth, TAU } from './math.ts'
import { anatomy, personalSprite, glowColors } from './anatomy.ts'
import { lighting } from './optics.ts'
import type { Uniforms } from './optics.ts'
import type { Fish, Tank } from './tank.ts'

const { sin, cos } = Math
const BONES = 9

// Each sprite is a cross-section through a little 3D fish. Front and back
// texels are joined with side faces only where the local thickness changes.
// The volume stays closed when the spine bends or a fin flutters.
function fishGeometry(kind: number, sprite = anatomy[kind], glow = 0) {
  const { normal, closed, cy, depth } = sprite
  const { w, h } = normal
  const position: number[] = [],
    paint: number[] = [],
    blink: number[] = [],
    luminous: number[] = [],
    index: number[] = []
  // Store thickness in half-pixel steps. Adjacent blocks share a vertex
  // whenever both the open and closed eye palettes match.
  const layers = Uint8Array.from(depth, (d) => Math.round(d * 2))
  const colors = new Map<number, Map<number, number>>()
  let on = 0,
    off = 0,
    cache: Map<number, number>
  function face(
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    reverse: boolean,
    shade = 100
  ) {
    function vertex(px: number, py: number, pz: number) {
      const id = ((px * (h + 1) + py) * 256 + 128 + pz) * 128 + shade
      const shared = cache.get(id)
      if (shared !== undefined) return shared
      const i = position.length / 3
      cache.set(id, i)
      position.push(0.5 - px / w, (cy + 0.5 - py) / w, pz / (w * 2))
      luminous.push(Number(!!glow && on === glowColors[glow]))
      const scale = shade / 25500
      paint.push((on >> 16) * scale, ((on >> 8) & 255) * scale, (on & 255) * scale)
      blink.push((off >> 16) * scale, ((off >> 8) & 255) * scale, (off & 255) * scale)
      return i
    }
    const a = vertex(x, y, z),
      b = vertex(x + dx, dz === 0 ? y : y + dy, z)
    const c = vertex(x + dx, y + dy, z + dz),
      d = vertex(x, dz === 0 ? y + dy : y, z + dz)
    if (reverse) index.push(a, c, b, a, d, c)
    else index.push(a, b, c, a, c, d)
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const addr = y * w + x,
        d = layers[addr]
      if (!d) continue
      on = normal.color[addr]
      off = closed.color[addr]
      const key = on * 0x1000000 + off
      cache = colors.get(key) ?? new Map()
      colors.set(key, cache)
      for (const side of [-1, 1]) {
        face(x, y, d * side, 1, 1, 0, side < 0)
        const wall = (
          neighbor: number,
          u: number,
          v: number,
          dx: number,
          dy: number,
          shade: number,
          flip: boolean
        ) => {
          if (d <= neighbor) return
          face(u, v, neighbor * side, dx, dy, (d - neighbor) * side, side < 0 !== flip, shade)
        }
        wall(x ? layers[addr - 1] : 0, x, y, 0, 1, 98, true)
        wall(x < w - 1 ? layers[addr + 1] : 0, x + 1, y, 0, 1, 92, false)
        wall(y ? layers[addr - w] : 0, x, y, 1, 0, 106, false)
        wall(y < h - 1 ? layers[addr + w] : 0, x, y + 1, 1, 0, 82, true)
      }
    }
  const g = new T.BufferGeometry()
  g.userData.columns = w
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('pigment', new T.Float32BufferAttribute(paint, 3))
  g.setAttribute('lamp', new T.Uint8BufferAttribute(luminous, 1))
  g.setAttribute('squint', new T.Float32BufferAttribute(blink, 3))
  g.setIndex(index)
  g.computeBoundingSphere()
  g.boundingSphere!.radius += 0.22
  return g
}

const fishVert = /*glsl*/ `
${lighting}
attribute vec3 pigment,squint;
attribute float lamp;
uniform vec3 spine[${BONES}];
uniform float phase,blink,variation,gleam;
varying vec3 colorOut;
void main(){
  float seg=clamp((.5-position.x)*${BONES - 1}.0,0.,${BONES - 1}.0-.0001);
  int i=int(floor(seg));
  vec3 bone=mix(spine[i],spine[i+1],fract(seg));
  vec3 p=position;
  float flap=max(0.,1.-6.6*length((p.xy-vec2(-.015,-.041))*vec2(1.12,1.)));
  p.z*=1.+flap*(.06+.19*sin(1.6*phase));
  p.y+=.023*flap*sin(1.6*phase+.4);
  p.x=bone.x-p.z*sin(bone.z);
  p.z=bone.y+p.z*cos(bone.z);
  vec3 world=(modelMatrix*vec4(p,1.)).xyz;
  vec3 base=mix(pigment,squint,blink);
  vec3 c=base*(1.+.028*variation);
  vec3 day=vec3(1.+.08*uDusk,1.-.045*uDusk,1.-.12*uDusk);
  vec3 nocturnal=vec3(.62,.65,.93);
  c*=mix(day,nocturnal,uNight)*(1.-vec3(.2,.14,.08)*uCloud);
  c+=vec3(.008,.018,.058)*uNight+uFlash*.27;
  c=mix(c,base*gleam,lamp);
  float haze=clamp((1.7-world.z)*.013,0.,.14);
  colorOut=mix(c,mix(vec3(.055,.56,.91),vec3(.14,.12,.46),uNight),haze);
  // Weak perspective keeps both flanks on one pixel scale near the edges
  // of wide screens. Keep true depth for occlusion and facing the viewer.
  vec4 view=modelViewMatrix*vec4(p,1.);
  vec4 clip=projectionMatrix*view;
  vec4 scaled=projectionMatrix*vec4(view.xy,modelViewMatrix[3].z,1.);
  clip.xy=scaled.xy*(clip.w/scaled.w);
  gl_Position=clip;
}
`
const fishFrag = /*glsl*/ `
${screenPalette}
varying vec3 colorOut;
void main(){
  gl_FragColor=vec4(floor(pocket(colorOut)*63.+.5)/63.,1.);
}
`

export function isSleeping(f: Fish, time: number, night: number) {
  if (f.behaviour === 'Napping') return true
  if (
    f.behaviour === 'Family swim' ||
    f.behaviour === 'Swimming together' ||
    f.behaviour === 'Meeting buddy' ||
    f.behaviour === 'Playing' ||
    f.meal ||
    f.eating > 0 ||
    f.happy > 0
  )
    return false
  const sleepy = f.profile.genes.nature[0] === 1
  return (
    (night > 0.72 && sin(time * 0.65 + f.offset * 4) > (sleepy ? 0.22 : 0.61)) ||
    (sleepy && sin(time * 0.27 + f.offset) > 0.979)
  )
}
export class School {
  geometries = anatomy.map((_, i) => fishGeometry(i))
  meshes: T.Mesh<T.BufferGeometry, T.ShaderMaterial>[] = []
  private fine: T.BufferGeometry[] = []
  private add: (fish: Fish, detailed: boolean | 'river') => void
  private wild: T.BufferGeometry[] = []
  private shape(f: Fish, detailed: boolean | 'river') {
    const genes = f.profile.genes
    if (detailed === 'river') {
      if (!genes.color[0] && !genes.pattern[0] && !genes.tail[0] && !genes.glow[0])
        return (this.wild[f.kind] ??= fishGeometry(f.kind, naturalFish(f.kind)))
      const g = fishGeometry(f.kind, naturalFish(f.kind, genes), genes.glow[0])
      g.userData.personal = true
      return g
    }
    const sprite = personalSprite(f.kind, genes)
    if (sprite === anatomy[f.kind]) {
      if (!detailed) return this.geometries[f.kind]
      return (this.fine[f.kind] ??= fishGeometry(f.kind, fineSprite(f.kind, sprite)))
    }
    const lamp = f.profile.genes.glow[0]
    const g = fishGeometry(f.kind, detailed ? fineSprite(f.kind, sprite, lamp) : sprite, lamp)
    g.userData.personal = true
    return g
  }
  constructor(scene: T.Scene, uniforms: Uniforms) {
    this.add = (fish: Fish, detailed: boolean | 'river') => {
      const spine = Array.from({ length: BONES }, () => new T.Vector3())
      const m = new T.ShaderMaterial({
        vertexShader: fishVert,
        fragmentShader: fishFrag,
        side: T.FrontSide,
        uniforms: {
          ...uniforms,
          spine: { value: spine },
          phase: { value: 0 },
          blink: { value: 0 },
          gleam: { value: 1 },
          variation: { value: sin(fish.offset) }
        }
      })
      const mesh = new T.Mesh(this.shape(fish, detailed), m)
      mesh.userData.detailed = detailed
      mesh.userData.fish = fish
      mesh.renderOrder = 2
      scene.add(mesh)
      this.meshes.push(mesh)
    }
  }

  update(tank: Tank) {
    const blend = tank.fraction,
      fish = tank.drawnFish
    // Reuse display slots when the keeper swaps lagoon residents. A
    // temporary custom geometry belongs only to its active slot.
    for (let i = fish.length; i < this.meshes.length; i++) this.meshes[i].visible = false
    for (let iSlot = 0; iSlot < fish.length; iSlot++) {
      const f = fish[iSlot],
        resident = tank.roster[f.id]
      const quality = tank.eco.prefs.quality
      const detailed = tank.keeper.life?.natural
        ? 'river'
        : quality === 'High' || (quality === 'Auto' && anatomy[f.kind].normal.w >= 25)
      if (!this.meshes[iSlot]) this.add(resident, detailed)
      const mesh = this.meshes[iSlot]
      mesh.visible = true
      if (mesh.userData.fish !== resident || mesh.userData.detailed !== detailed) {
        if (mesh.geometry.userData.personal) mesh.geometry.dispose()
        mesh.geometry = this.shape(f, detailed)
        mesh.userData.detailed = detailed
        mesh.userData.fish = resident
        mesh.material.uniforms.variation.value = sin(f.offset)
      }
      const u = mesh.material.uniforms,
        a = f.previous
      const phase = a.phase + angleDelta(a.phase, f.phase) * blend
      const heading = a.yaw + angleDelta(a.yaw, f.yaw) * blend
      mesh.position.set(mix(a.x, f.x, blend), mix(a.y, f.y, blend), mix(a.z, f.z, blend))
      // Favour a clear profile while cruising, with a full volumetric turn
      // when a swimmer changes direction or darts into another lane.
      const bank = mix(a.bank, f.bank, blend)
      const pitch = mix(a.pitch, f.pitch, blend)
      const yaw = Math.atan2(
        sin(heading) * (0.22 + 0.56 * smooth(0.38, 0.99, Math.abs(sin(heading)))),
        cos(heading)
      )
      mesh.rotation.set(bank * 0.55, -yaw, pitch * (0.33 + 0.42 * smooth(0.27, 0.88, Math.abs(pitch))), 'YZX')
      mesh.scale.setScalar(f.length)
      u.phase.value = phase
      u.gleam.value = 1.015 + tank.eco.night * (0.135 + 0.095 * sin(tank.frameTime * 3.4 + f.offset))
      const blink = (tank.time + f.offset * 7.14) % (3.45 + (2.1 * f.offset) / TAU)
      const nap = isSleeping(f, tank.time, tank.eco.night)
      u.blink.value = Number(blink < 0.134 || f.eating > 1.06 || nap || f.happy > 1.26)
      const spine = u.spine.value as T.Vector3[]
      const step = 1 / (BONES - 1),
        anchor = 3
      let last = 0
      for (let i = 0; i < BONES; i++) {
        const v = i * step
        const angle =
          (0.018 + 0.76 * smooth(0.31, 1, v)) * (0.49 + 0.5 * f.drive) * sin(phase - 6.1 * v) +
          f.wiggle * (v - 0.25) * 1.56
        const prev = spine[Math.max(0, i - 1)]
        spine[i].set(
          i ? prev.x - step * cos((angle + last) * 0.5) : 0,
          i ? prev.y - step * sin((angle + last) * 0.5) : 0,
          angle
        )
        last = angle
      }
      const dx = 0.5 - anchor * step - spine[anchor].x,
        dz = -spine[anchor].y
      for (const v of spine) {
        v.x += dx
        v.y += dz
      }
    }
  }
}
