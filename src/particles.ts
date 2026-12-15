import { firstPool, firstEgg, eggStage } from './poolart.ts'
import { screenPalette } from './glass.ts'
import { canCross, canTend, careWait, plants, patches } from './meadow.ts'
import { joints } from './stalk.ts'
import { shopHats } from './genetics.ts'
import { firstField, fieldArt, paintHabitat } from './fieldart.ts'
import { firstPin } from './rosettes.ts'
import { atlasPage, atlasRows, atlasWidth } from './spritegrid.ts'
import { paintToy } from './toyart.ts'
import { firstStone } from './stoneart.ts'
import { stoneNames } from './air.ts'
import { form, isTiny } from './species.ts'
import { helpers } from './helpers.ts'
import { onReef } from './onreef.ts'
import * as T from 'three'
import { openWater } from './openwater.ts'
import { crossing } from './rotation.ts'
import { neighbor } from './comfort.ts'
import { constellation } from './constellations.ts'
import { firstStar } from './starart.ts'
import { trail } from './auras.ts'
import { visitors, visitLength, guestSprite } from './guests.ts'
import { drift } from './drift.ts'
import { bloomLimit, bloomOpacity } from './bloom.ts'
import { beds } from './coral.ts'
import { projects, ready, grown, bedNames, shopDecorCount } from './garden.ts'
import { initialGrowth } from './ecology.ts'
import { heightOf } from './layout.ts'
import { isSleeping } from './fish.ts'
import type { View } from './camera.ts'
import type { Tank } from './tank.ts'
import { clamp, fromScreen, random, TAU, viewHeight } from './math.ts'
import { lighting } from './optics.ts'
import type { Uniforms } from './optics.ts'

// One depth-tested point cloud for plankton, bubble trails, fish food and
// interaction wakes. Point radii are specified in world space.
const vertex = /*glsl*/ `
${lighting}
attribute vec4 detail;
varying vec4 vInfo;
varying float vPhase;
void main(){
  vec4 eye=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*eye;
  vInfo=detail;
  gl_PointSize=clamp(detail.x*uHeight*1.4*uZoom/-eye.z,1.,uHeight*.3);
  vPhase=detail.w+uTime;
}
`
const fragment = /*glsl*/ `
${screenPalette}
${lighting}
uniform sampler2D badges;
varying vec4 vInfo;
varying float vPhase;
void main(){
  float opacity=vInfo.y,type=vInfo.z;
  if(type>4.5){
    float num=type-5.;
    vec2 uv=gl_PointCoord;
    if(vInfo.w<-.5)uv.x=1.-uv.x;
    vec2 cell=vec2(mod(num,4.)+4.*floor(num/${atlasPage}.),floor(mod(num,${atlasPage}.)/4.));
    vec2 st=(uv+cell)*vec2(32./${atlasWidth}.,1./${atlasRows}.);
    vec4 tex=texture2D(badges,vec2(st.x,1.-st.y));
    if(tex.a<.2)discard;
    vec3 rgb=tex.rgb;
    if((type>5.5 && type<13.5)||(type>16.5 && type<36.5 && type!=24. && type!=30.)||(type>42.5&&type<50.5)||(type>55.5&&type<124.5)||(type>167.5&&type<${firstStar}.)) {
      rgb*=mix(vec3(1.),vec3(.63,.58,.9),uNight);
      rgb*=1.-uCloud*.17;
      rgb+=uFlash*.18;
    }
    gl_FragColor=vec4(pocket(rgb),opacity);
    return;
  }
  vec2 p=gl_PointCoord*2.-1.;
  float r=length(p);
  if(r>1.)discard;
  vec3 c=vec3(.88,1.,1.);
  if(type<-1.5){
    bool rose=vInfo.w<.5;
    if(type<-2.5){
      bool center=length(p+vec2(.17,.17))<.62;
      c=center?vec3(1.,1.,.86):rose?vec3(1.,.51,.75):vec3(1.,.78,.34);
    }else{
      float a=1.-r*r;
      opacity*=floor(9.*a*a+.5)/9.;
      c=rose?vec3(1.,.25,.64):vec3(1.,.62,.25);
    }
  }else if(type<-.5){
    // A soft halo and a small stepped core for disturbed plankton.
    float a=1.-r*r;
    opacity*=floor(10.*a*a+.5)*.1;
    c=mix(vec3(.04,.63,1.),vec3(.26,1.,.92),a);
  }else if(type<.5){
    float brightness=.5+.5*sin(vPhase*1.3);
    opacity*=.16+.73*brightness*brightness;
    c=mix(c,vec3(.34,1.,1.),uNight);
    opacity*=.78+uNight*.68;
  }else if(type<1.5){
    // Cyan and white glints on a stepped transparent bubble.
    vec2 q=(floor(gl_PointCoord*11.)-5.)/5.;
    float radius=length(q);
    if(radius>1.06)discard;
    float top=step(q.y,-.18);
    c=mix(vec3(.16,.7,1.),vec3(.69,1.,1.),top);
    float light=step(length(q-vec2(-.39,-.53)),.32);
    float shimmer=step(length(q-vec2(.52,.52)),.23);
    c=mix(c,vec3(.98,1.,1.),light+.76*shimmer);
    opacity*=min(1.,.10+.59*step(.78,radius)+light+shimmer*.71);
  }else if(type<2.5){
    float d=max(abs(p.x),abs(p.y))+.33*min(abs(p.x),abs(p.y));
    if(d>.99)discard;
    c=d>.70?vec3(.32,.095,.29):p.x+p.y<-.34?vec3(1.,.99,.72):vec3(1.,.64,.14);
  }else if(type<3.5){
    opacity*=.69*step(abs(.86-r),.035)+.34*step(abs(.57-r),.024);
  }else{
    float ellipse=length(p*vec2(1.,3.1));
    opacity*=.74*step(abs(ellipse-.84),.052)+.42*step(abs(ellipse-.56),.04);
    c=vec3(.71,.95,1.)*(.7+.3*uDay);
  }
  gl_FragColor=vec4(pocket(c),opacity);
}
`

const DUST = 250,
  VENTS = 68,
  CAPACITY = DUST + VENTS + 1216 + bloomLimit * 2
const sources = [
  [0.073, 0.87],
  [0.31, 0.92],
  [0.729, 0.899],
  [0.91, 0.84],
  [0.53, 0.87]
]
export type Friend = {
  name: string
  last: number
  x: number
  y: number
  z: number
  width: number
}
export class Particles {
  // Normalised bounds of the controls. Leave room for the foreground
  // animals in short windows, even when the interface is currently hidden.
  moving = -1
  private egg = { x: 0, y: 0, z: 5.46, r: 0 }
  eggAt(view: View, x: number, y: number) {
    if (!this.egg.r) return false
    const hit = view.at(x, y, this.egg.z)
    return Math.hypot(hit.x - this.egg.x, hit.y - this.egg.y) < this.egg.r
  }
  dockTop = 1
  dockMargin = 0
  cuttings: Friend[] = patches.map((name) => ({ name, last: -8, x: 0, y: 0, z: 0, width: 0 }))
  pearls: Friend[] = bedNames.map((name) => ({ name, last: -8, x: 0, y: 0, z: 5.4, width: 0 }))
  helpers: Friend[] = helpers.map((h) => ({
    name: h.name + ' · ' + h.kind,
    last: -8,
    x: 0,
    y: 0,
    z: 0,
    width: 0
  }))
  stone: Friend = { name: '', last: -8, x: 0, y: 0, z: 0, width: 0 }
  visitor: Friend = { name: '', last: -8, x: 0, y: 0, z: 0, width: 0 }
  friends: Friend[] = ['Starfish', 'Pearl clam', 'Reef crab'].map((name) => ({
    name,
    last: -8,
    x: 0,
    y: 0,
    z: 0,
    width: 0
  }))
  friendAt(view: View, x: number, y: number) {
    for (const p of this.pearls) {
      if (p.width <= 0) continue
      const at = view.at(x, y, p.z)
      if (Math.hypot(at.x - p.x, at.y - p.y) < p.width * 0.49) return p
    }
    for (const [i, f] of this.friends.entries()) {
      const hit = view.at(x, y, f.z)
      const d = Math.hypot(hit.x - f.x, (hit.y - f.y) * (i === 2 ? 1.35 : 1))
      if (d < f.width * 0.48) return f
    }
    for (const f of this.helpers) {
      if (!f.width) continue
      const hit = view.at(x, y, f.z)
      if (Math.hypot(hit.x - f.x, (hit.y - f.y) * 1.1) < f.width * 0.48) return f
    }
    for (const f of [this.visitor, this.stone])
      if (f.width > 0) {
        const hit = view.at(x, y, f.z)
        if (Math.hypot(hit.x - f.x, (hit.y - f.y) * 1.1) < f.width * 0.47) return f
      }
    for (const stem of this.cuttings) {
      if (!stem.width) continue
      const at = view.at(x, y, stem.z)
      if (Math.hypot((at.x - stem.x) * 1.56, at.y - stem.y) < stem.width * 0.44) return stem
    }
    return null
  }
  private geometry = new T.BufferGeometry()
  private positions = new T.BufferAttribute(new Float32Array(CAPACITY * 3), 3).setUsage(T.DynamicDrawUsage)
  private detail = new T.BufferAttribute(new Float32Array(CAPACITY * 4), 4).setUsage(T.DynamicDrawUsage)
  private rng = random(458)
  private grains = Array.from({ length: DUST }, () => {
    const z = this.rng() * 12 - 7
    return {
      x: this.rng(),
      y: this.rng(),
      z,
      size: 0.014 + 0.034 * this.rng() ** 3,
      alpha: 0.17 + 0.6 * this.rng(),
      seed: this.rng() * TAU
    }
  })
  private bubbles = Array.from({ length: VENTS }, (_, i) => ({
    x: this.rng() - 0.5,
    y: this.rng(),
    z: this.rng() * 2.9 + 0.22,
    vent: i % sources.length,
    size: 0.063 + 0.136 * this.rng() ** 2,
    rise: 0.025 + this.rng() * 0.022,
    drift: 0,
    seed: this.rng() * TAU
  }))
  private lastTime = 0
  constructor(scene: T.Scene, uniforms: Uniforms, badges: T.Texture) {
    this.geometry.setAttribute('position', this.positions)
    this.geometry.setAttribute('detail', this.detail)
    const material = new T.ShaderMaterial({
      uniforms: { ...uniforms, badges: { value: badges } },
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      depthWrite: false
    })
    const mesh = new T.Points(this.geometry, material)
    mesh.frustumCulled = false
    mesh.renderOrder = 9
    scene.add(mesh)
  }
  update(tank: Tank) {
    const t = tank.frameTime,
      dt = Math.min(0.25, t - this.lastTime)
    this.lastTime = t
    let i = 0
    const a = tank.aspect,
      nature = tank.keeper.natural
    const point = (x: number, y: number, z: number, size: number, alpha: number, type: number, phase = 0) => {
      if (i >= CAPACITY) return
      if (nature && (type === 0 || type === 1)) {
        const level = y / viewHeight(z)
        if (level > 0.256) return
        alpha *= clamp((0.256 - level) * 22) * (type === 0 ? 0.73 : 0.82)
        size *= 0.83
      }
      this.positions.setXYZ(i, x, y, z)
      this.detail.setXYZW(i++, size, alpha, type, phase)
    }
    const abundance = clamp(0.47 + tank.eco.plankton, 0.5, 1.4)
    for (const d of this.grains) {
      const h = viewHeight(d.z),
        x = (d.x - 0.5) * h * a,
        y = (d.y - 0.5) * h
      const flow = tank.water.flow(x, y, d.z)
      d.x = (d.x + ((flow.x * 0.61 + 0.022) * dt) / (h * a) + 1) % 1
      d.y = (d.y + ((0.028 + flow.y * 0.61 + 0.016 * Math.cos(t * 0.6 + d.seed)) * dt) / h + 1) % 1
      point(
        x,
        y,
        d.z,
        d.size * (1.2 + tank.eco.night * (0.59 + 0.58 * Math.sin(d.seed))),
        d.alpha * abundance,
        0,
        d.seed
      )
    }
    for (const b of this.bubbles) {
      b.y += dt * (b.rise + 0.114 * Math.sqrt(b.size))
      if (b.y >= 1) {
        b.y -= 1
        b.drift = 0
      }
      const source = sources[b.vent]
      const y = source[1] - b.y * (source[1] + 0.09)
      const spread = 0.021 + 0.064 * b.y
      const x =
        source[0] +
        b.x * spread +
        Math.sin(b.seed + t * 2.05) * 0.003 +
        (Math.sin(t * 0.54 + b.vent + b.y * 4) * 0.013 + Math.sin(b.seed + t) * 0.008) * b.y
      const p = fromScreen(x, y, b.z, a)
      const fade = clamp(b.y * 12) * clamp(y * 5 + 0.18)
      const velocity = tank.water.flow(p.x + b.drift, p.y, p.z)
      b.drift += dt * (velocity.x * 0.73 - b.drift * 0.47)
      point(p.x + b.drift, p.y, p.z, b.size * (0.7 + b.y * 0.57), fade * 0.97, 1, b.seed)
    }
    const air = tank.water.stone,
      mark = this.stone
    mark.width = 0
    if (!tank.keeper.editing && tank.keeper.preview === null) {
      if (air.active) {
        const style = tank.eco.prefs.stone
        mark.x = air.x
        mark.y = air.y
        mark.z = air.z
        mark.width = air.width
        mark.name = stoneNames[style] + ' · Bubble burst'
        const bob = air.boost * Math.sin(air.boost * 11)
        point(air.x, air.y - air.width * 0.321, air.z - 0.02, air.width * 0.96, 0.77, 18)
        point(air.x, air.y + air.width * 0.02 * bob, air.z, air.width * (1 + 0.07 * bob), 1, firstStone + style)
        if (air.boost > 0.12)
          point(
            air.x + air.width * 0.35,
            air.y + air.width * (0.37 + 0.19 * (1 - air.boost)),
            air.z + 0.25,
            air.width * 0.28,
            clamp(air.boost * 2),
            5
          )
      }
      for (const b of air.bubbles) {
        const fade = clamp(0.45 + b.age * 4) * clamp((5.2 - b.y) * 2)
        point(b.x, b.y, b.z, b.size * (1.03 + 0.083 * b.age), fade, 1, b.phase)
      }
    }
    const glow = tank.eco.night * (0.19 + 0.27 * tank.eco.plankton)
    for (const f of tank.water.eddy.specks) {
      const age = clamp(f.age / f.life)
      const life = 1 - age * age
      const size = f.size * (1 - 0.43 * age)
      const bright = f.kind > 4 ? 0.72 + 0.25 * Math.sin(f.phase + f.age * 9) : 1
      if (glow > 0.012 && f.kind === 0) {
        point(f.x, f.y, f.z, 0.61 + 3.37 * size, glow * life * life, -1)
        point(f.x, f.y, f.z, 0.079 + size, 0.94 * life, 0, f.phase)
      } else point(f.x, f.y, f.z, size, life * bright, f.kind, f.phase)
    }
    for (const m of tank.bloom.motes) {
      const a = bloomOpacity(m, tank.eco.bloom)
      const pulse = 0.88 + 0.12 * Math.sin(m.phase + t * 1.84)
      const hue = m.bed % 3 === 0 ? 1 : 0
      point(m.x, m.y, m.z, m.size * 4.83, a * 0.33 * pulse, -2, hue)
      point(m.x, m.y, m.z, m.size * (0.81 + 0.27 * pulse), a * 0.93, -3, hue)
    }
    for (const p of tank.pellets)
      if (!p.taken && p.age >= 0) {
        point(p.x, p.y, p.z, p.radius * 3.28, clamp((21 - p.age) * 2), 2)
      }
    for (const d of tank.disturbances) {
      const progress = d.age / 1.5,
        opacity = (1 - progress) ** 2
      if (d.musical) {
        const z = Math.min(6.3, d.z + 0.38)
        const lift = progress * (1.3 - progress * 0.42)
        point(
          d.x + 0.13 * Math.sin(progress * 5),
          d.y + 0.22 + lift,
          z,
          0.41 + 0.15 * Math.sin(progress * Math.PI),
          clamp((1 - progress) * 1.65),
          124
        )
      }
      if (d.size === 0.36) {
        // Hearts originate at the exact bite and drift briefly above it.
        const z = Math.min(6.3, d.z + 1.12)
        const h = viewHeight(z)
        const y = Math.min(d.y + 0.24 + progress * 0.92, h * 0.46)
        point(
          d.x + 0.12 * Math.sin(progress * 6.28),
          y,
          z,
          0.52 * (0.62 + 0.38 * clamp(progress * 6)),
          clamp((1 - progress) * 1.92),
          5
        )
      }
      point(d.x, d.y, d.z, d.size * (0.27 + 2.15 * progress), opacity, 3)
      for (let j = 0; j < 10; j++) {
        const a = j * 2.39996
        const r = d.size * (0.05 + 0.65 * progress) * (0.81 + 0.46 * Math.sin(j * 2.3))
        point(
          d.x + r * Math.cos(a),
          d.y + r * Math.sin(a) + progress * 0.61,
          d.z + 0.08 * Math.sin(a),
          0.06 + 0.027 * Math.cos(j),
          opacity,
          1,
          j
        )
      }
    }
    const badge = (u: number, v: number, z: number, w: number, id: number, opacity = 1, flip = false) => {
      const p = fromScreen(u, v, z, a)
      point(p.x, p.y, p.z, w * viewHeight(z) * Math.min(1, a / 0.95), opacity, id, flip ? -1 : 0)
    }
    // The little residents react to a tap. Keep pick positions in the same
    // world coordinates as the rendered sprites, including camera zoom.
    const narrow = Math.min(1, a / 0.95)
    openWater(
      tank,
      nature
        ? (u, v, z, w, id, opacity, flip) => badge(u, 0.265 + 0.702 * v, z, w * 0.8, id, opacity, flip)
        : badge
    )
    drift(tank, badge)
    const watch = tank.guide
    if (watch) {
      const site = watch.site
      const blink = (t * 1.29) % 1
      const u = [0.233, 0.5, 0.767][site]
      const v = 0.724 - 0.035 * blink + (site === 1 ? 0.02 : 0)
      badge(u, v, 2.7, 0.025, 15, 0.55 + 0.44 * Math.sin(t * 3))
      for (const sign of [-1, 1]) badge(u + (sign * 0.018 * narrow) / a, v + 0.022, 2.7, 0.013, 14, 0.68)
    }
    const visit = tank.keeper.visit
    const traveler = this.visitor
    traveler.width = 0
    if (visit) {
      const { id, start } = visit
      const ratio = clamp((tank.keeper.time - start) / visitLength)
      const hello = t - traveler.last
      const fromRight = id % 2 === 1
      const w = [0.163, 0.144, 0.138, 0.194, 0.204, 0.152][id] * (nature ? 0.8 : 1)
      const margin = (0.49 * narrow * w) / a
      const x = ratio + (ratio - 0.5) * margin * 2 + 0.065 * Math.sin(ratio * TAU)
      const u = fromRight ? 1 - x : x
      const v =
        (nature ? 0.43 : 0.271) +
        id * 0.037 +
        Math.sin(ratio * TAU * 2) * 0.073 +
        Math.sin(2.3 * t) * 0.01 -
        0.045 * Math.sin(clamp(hello / 0.67) * Math.PI)
      const z = 2.46 + Math.cos(ratio * TAU + 0.69) * 0.86
      const p = fromScreen(u, v, z, a)
      traveler.x = p.x
      traveler.y = p.y
      traveler.z = p.z
      traveler.width = w * narrow * viewHeight(z)
      traveler.name = visitors[id][0] + ' · ' + visitors[id][1]
      const pose = Math.floor(t * 5) % 4
      const frame = hello < 1.1 ? 3 : pose === 2 ? 0 : pose === 3 ? 2 : pose
      if (nature) badge(u, v, z, w, firstPool + 8 + id * 4 + pose, 0.94, !fromRight)
      else badge(u, v, z, w, 56 + guestSprite(id, frame, fromRight))
      if (hello < 1.6)
        badge(u, v - (w * 0.42 + hello * 0.054) * narrow, z + 0.12, 0.05, 5, Math.sin((Math.PI * hello) / 1.6))
    }
    const stage = tank.keeper
    const progress =
      stage.preview !== null || stage.editing ? 1 : clamp((stage.time - stage.crossed) / crossing)
    const old = progress < 1 ? stage.rooms.find((r) => r.place === stage.fromPlace) : undefined
    const layers = old
      ? [
          { items: old.items, alpha: 1 - progress },
          { items: stage.scenery, alpha: progress }
        ]
      : [{ items: stage.scenery, alpha: 1 }]
    for (const { items, alpha } of layers)
      for (const d of items) {
        if (!d.shown || d.index === this.moving) continue
        const { u, v, index } = d
        const size = heightOf(d)
        const floating = index === 2 || index === 5 || projects[index - shopDecorCount]?.floating
        const top = v + (floating && !tank.keeper.editing ? 0.011 * Math.sin(t * 1.28 + index) * narrow : 0)
        const lit = tank.eco.night > 0.45
        const z = floating ? 2.2 : 4.88
        const frame = index < shopDecorCount ? 19 + index * 2 : 111 + (index - shopDecorCount) * 2
        badge(u, top, z, size, frame + Number(lit), alpha, d.flip)
        if (index === 1 || (lit && (floating || index >= shopDecorCount))) {
          const pulse = (t * 0.53 + index) % 1
          badge(
            u + ((0.16 - 0.32 * Number(Math.sin(3.33 * t) < 0)) * size * narrow) / a,
            top - size * (0.33 + 0.23 * pulse) * narrow,
            z + 0.08,
            0.033,
            15,
            alpha * Math.sin(Math.PI * pulse)
          )
        }
      }
    onReef(tank, this.helpers, badge)
    const meadow = stage.meadow
    for (let j = 0; j < 3; j++) {
      const patch = this.cuttings[j]
      patch.width = 0
      const stem = tank.stalks[j]
      if (stem.id < 0) continue
      const n = stem.id,
        h = stem.height
      patch.width = h
      patch.x = stem.root.x + h * stem.x[5]
      patch.y = stem.root.y + h * stem.y[4]
      patch.z = stem.root.z + h * stem.z[5]
      const waiting = stage.time - meadow.tended < careWait
      const progress = meadow.growth[n] === 1 ? 'Mature' : Math.floor(100 * meadow.growth[n]) + '% grown'
      const name = plants[n].name + ' · ' + (!waiting && canTend(meadow) ? 'Tend all' : progress)
      if (patch.name !== name) patch.name = name
      const age = t - patch.last
      const ripe = meadow.growth[n] === 1
      if ((age >= 0 && age < 1.4) || ripe) {
        const active = age < 1.4
        const phase = active ? age / 1.4 : ((t + 2.14 * j) % 6) / 2
        if (phase >= 0 && phase < 1) {
          for (let b = 0; b < (active ? 6 : 1); b++) {
            const hover = h * (0.24 + 0.33 * phase)
            const u = h * stem.x[joints] + (b - 2.5) * h * 0.086 * phase
            const px = stem.root.x + u + 0.062 * Math.sin(7 * phase + b)
            const py = stem.root.y + h * 0.72 + hover * (1 + 0.23 * Math.sin(b))
            point(px, py, stem.root.z + 0.24, 0.21 * narrow, Math.sin(Math.PI * phase) * 0.82, b % 2 ? 1 : 15)
          }
        }
      }
    }
    // A few drifting pollen grains trace the actual active combinations.
    for (let n = 3; n < plants.length; n++) {
      if (!canCross(meadow, n)) continue
      const parents = plants[n].parents
      const turn = t * 0.11 + n * 0.7
      const a = patches.length === parents.length ? Math.floor(turn) % parents.length : 0
      const f = this.cuttings[meadow.slots.indexOf(parents[a])]
      const g = this.cuttings[meadow.slots.indexOf(parents[(a + 1) % parents.length])]
      const p = turn % 1
      const q = Math.sin(p * Math.PI)
      point(
        f.x + (g.x - f.x) * p,
        f.y + (g.y - f.y) * p + 0.61 * narrow + 0.62 * q,
        f.z + (g.z - f.z) * p + 0.19,
        0.18 * narrow,
        q * 0.82,
        51
      )
    }
    for (const [i, item] of this.pearls.entries()) {
      const plot = tank.keeper.garden.plots[i]
      const amount = ready(plot),
        c = grown(tank.eco, i)
      item.width = 0
      if (!c || !amount || (nature && tank.keeper.life?.collect)) continue
      const [x, y] = beds[initialGrowth.length + i]
      const u = x + 0.008 * Math.sin(t * 1.3 + i)
      const v = Math.min(y - 0.076 - 0.086 * c.growth, this.dockTop - 0.077) + 0.008 * Math.sin(t * 1.78 + i)
      const location = fromScreen(u, v, item.z, a)
      item.x = location.x
      item.y = location.y
      item.width = 0.075 * viewHeight(item.z) * narrow
      item.name = 'Collect ' + amount + (amount === 1 ? ' pearl' : ' pearls')
      badge(u, v, item.z, 0.064, 123)
      const swing = Math.sin(t * 2 + i)
      badge(u + (0.02 * narrow) / a, v - 0.026 * narrow, item.z + 0.12, 0.015 + 0.007 * swing, 15)
    }
    this.egg.r = 0
    const egg = tank.keeper.egg
    if (egg && (!egg.nestStory || egg.nestStory.home === tank.keeper.journey?.current)) {
      const left = egg.due - tank.keeper.time
      const height =
        Math.min(this.dockTop - 0.079 * narrow, 0.76) - 0.006 * narrow * Math.sin(t * (left < 8 ? 8 : 3))
      const nest = fromScreen(0.609, height, this.egg.z, a)
      this.egg.x = nest.x
      this.egg.y = nest.y
      this.egg.r = 0.049 * viewHeight(this.egg.z) * narrow
      if (nature) badge(0.609, height, 5.46, 0.091, firstEgg + eggStage(left, egg.duration))
      else badge(0.609, height, 5.46, 0.112, left < 12 ? 44 : 43)
      const phase = (t * 0.66) % 1
      badge(
        0.609 + (0.041 * Math.sin(t * 3.7) * narrow) / a,
        height - narrow * (0.033 + 0.066 * phase),
        5.49,
        nature ? 0.016 : 0.032,
        15,
        Math.sin(phase * Math.PI) * (nature ? 0.57 : 1)
      )
    }
    for (const [i, f] of this.friends.entries()) {
      const outing = tank.outing
      const visit = outing?.spot === i && outing.arrived !== null ? t - outing.arrived : 100
      const elapsed = Math.min(t - f.last, Math.max(0, visit))
      const hop = Math.sin(Math.PI * clamp(elapsed / 0.5))
      const happy = elapsed < 1.05
      const { u, v: base, w, z } = neighbor(i, t, a, this.dockTop, this.dockMargin)
      const v = base - 0.032 * hop * narrow
      const p = fromScreen(u, v, z, a)
      f.x = p.x
      f.y = p.y
      f.z = z
      f.width = w * viewHeight(z) * narrow
      const state = t % 13.6
      const id =
        i === 0
          ? t % 6.1 < 0.24 || happy
            ? 7
            : 6
          : i === 1
            ? happy
              ? elapsed < 0.16
                ? 10
                : 9
              : state > 12.63
                ? 10
                : state % 3 < 0.43
                  ? 9
                  : 8
            : 11 + Math.round(1 + Math.sin(t * 4.45 + (happy ? elapsed * 23 : 0)))
      if (nature) {
        badge(u, base + w * 0.205 * narrow, z - 0.01, w * 0.77, 18, 0.36)
        badge(u, v + w * 0.1 * narrow, z, w * (i === 2 ? 0.91 : 0.7), firstPool + id - 6, 0.96)
      } else {
        if (i === 2) badge(u, base + w * 0.31 * narrow, z - 0.01, w * 0.87, 18, 0.42)
        else badge(u, base + w * 0.4 * narrow, z - 0.01, w * 1.32, 17)
        badge(u, v, z, w, id)
      }
      if (elapsed < 1.4) {
        const a = clamp((1.4 - elapsed) * 2.7)
        const y = base - (w * 0.68 + 0.063 * elapsed) * narrow
        badge(u, y, z + 0.1, 0.045, a > 0.5 ? 5 : 15, a)
        if (elapsed < 0.81)
          for (const sign of [-1, 1]) {
            badge(
              u + (sign * w * 0.51 * narrow) / tank.aspect,
              y + 0.023,
              z + 0.1,
              0.026,
              15,
              Math.sin(elapsed * 3.84)
            )
          }
      }
    }
    if (tank.outing?.habitat) paintHabitat(point, tank, tank.outing.habitat)
    // Scattered four-point highlights pulse in steps, like a palette cycle.
    for (let j = 0; !nature && j < 19; j++) {
      const d = this.grains[j + 8]
      const y = 0.125 + 0.57 * d.y
      const sparkle = 0.5 + 0.5 * Math.sin(t * 1.63 + j * 2.57)
      if (sparkle > 0.5)
        badge(
          d.x,
          y,
          d.z - 1.7,
          0.012 + (0.015 * Math.floor(sparkle * 3)) / 2,
          j % 4 === 2 ? 15 : 14,
          clamp((sparkle - 0.5) * 2)
        )
    }
    for (const f of tank.drawnFish) {
      const { hat, genes, ribbon } = f.profile
      const glow = genes.glow[0],
        bubbly = genes.nature[0] === 2
      const trip = tank.outing?.fish === f ? tank.outing : null
      const sleeping =
        (f.behaviour === 'Napping' || tank.eco.night > 0.72) && isSleeping(f, tank.time, tank.eco.night)
      const dance = tank.swimDate?.includes(f) ? tank.swimDate.seconds : -1
      if (ribbon === undefined && hat < 0 && !f.happy && !glow && !bubbly && !sleeping && !trip && dance < 0)
        continue
      const len = f.length,
        face = Math.cos(f.yaw),
        phase = (t * 0.7 + f.offset) % 1
      const headY = nature ? 0.2 : form[f.kind].hat
      // Move emotes and hats just in front of the swimmer. Compensate
      // for their projection so that the hat remains on the same texels.
      const z = f.z + 0.35 * len
      const depth = viewHeight(z) / viewHeight(f.z)
      const body = (x: number, y: number, w: number, alpha: number, type: number) => {
        point((f.x + x * len) * depth, (f.y + y * len) * depth, z, len * w * depth, alpha, type)
      }
      if (ribbon !== undefined) body(-0.19 * face, -0.063 - 0.08 * f.pitch, 0.27, 1, firstPin + ribbon)
      if (hat >= 0)
        body(
          face * (0.167 - 0.117 * f.pitch),
          headY + 0.083 * f.pitch,
          nature ? 0.455 : 0.623,
          1,
          hat < 6
            ? 31 + hat
            : hat < shopHats.length
              ? 105 + hat - 6
              : firstField + fieldArt.length + hat - shopHats.length
        )
      const hover = headY + (hat >= 0 ? 0.19 : 0.016)
      if (f.happy > 0) {
        const p = 1 - (f.happy % 1.15) / 1.15
        body(
          0.17 * face + 0.087 * Math.sin(p * 5.3),
          hover + 0.18 * p,
          nature ? 0.14 : 0.255,
          Math.sin(Math.PI * p),
          5
        )
      } else if (sleeping && !isTiny(f.kind)) {
        body(face * 0.31, hover + 0.02 + 0.22 * phase, 0.165 + 0.058 * phase, Math.sin(phase * Math.PI), 16)
      }
      if (trip && !trip.team && trip.elapsed >= 0 && trip.elapsed < 8) {
        const p = (trip.elapsed % 2.12) / 2.12
        const slot = trip.act.effect
        if (slot !== 16) {
          body(
            face * (0.48 - 0.16 * p) + 0.045 * Math.sin(6.28 * p),
            hover - 0.068 + 0.34 * p,
            0.21 + 0.045 * p,
            Math.sin(Math.PI * p),
            slot
          )
        } else if (isTiny(f.kind)) body(face * 0.31, hover + 0.24 * p, 0.29, Math.sin(Math.PI * p), 16)
      }
      if (dance > 2.5 && dance < 9.4) {
        const p = ((dance - 2.5 + (f === tank.swimDate?.a ? 0 : 1.15)) % 2.3) / 2.3
        if (p < 0.68)
          body(
            0.16 * face + 0.074 * Math.cos(p * 8),
            hover + 0.064 + 0.3 * p,
            0.223,
            Math.sin((p * Math.PI) / 0.68),
            124
          )
      }
      if (glow) {
        const night = tank.eco.night
        const pair = genes.glow[1] && night > 0.12 ? constellation(genes.glow) : -1
        if (pair >= 0) {
          const active = clamp((night - 0.12) * 1.9)
          const symbol = (t * 0.27 + f.offset) % 1
          const angle = symbol * TAU
          const x = face * (0.64 + 0.15 * symbol),
            y = 0.179 + 0.086 * Math.cos(angle)
          const flicker = tank.eco.prefs.reducedFlash ? 1 : 0.83 + 0.17 * Math.sin(angle)
          trail((x, y, w, a, i) => body(x, y, w, a * (1 - 0.42 * active), i), glow, face, t, f.offset, night)
          body(-x, y, 0.306, active * flicker, firstStar + pair)
          body(-x - 0.14 * face, y + 0.114, 0.052, active * flicker, 14)
          body(-x + 0.105 * face, y - 0.128, 0.046, active * flicker, 15)
        } else trail(body, glow, face, t, f.offset, night)
      }
      if (bubbly && !sleeping && !f.meal && (t + f.offset * 7.1) % 5.2 < 2) {
        for (let j = 0; j < 2; j++) {
          const p = (((t + f.offset * 7.1) % 5.2) - j * 0.32) / 1.59
          if (p >= 0 && p <= 1)
            body(
              face * (0.44 + 0.066 * Math.sin(t * 5)),
              0.63 * p - 0.07 + f.pitch * 0.21,
              0.065 + 0.045 * p,
              Math.sin(Math.PI * p),
              1
            )
        }
      }
    }
    if (tank.toy && !tank.toy.hidden(tank)) paintToy(tank, tank.toy, point)
    const game = tank.play
    if (game) {
      const f = game.fish,
        z = 6.5
      const u = 0.5 + f.x / (a * viewHeight(f.z)),
        v = 0.5 - f.y / viewHeight(f.z)
      const bob = Math.sin(t * 3.9)
      const above = (f.length * (f.profile.hat >= 0 ? 0.74 : 0.63)) / viewHeight(f.z) + 0.022 + 0.008 * bob
      const height = v - above < 0.12 ? v + above : v - above
      badge(u, height, z, 0.05 + 0.004 * bob, game.finished ? 5 : 104)
      const s = game.star
      if (s) {
        const v = 0.5 - s.y / viewHeight(s.z)
        badge(s.u, v, z, 0.114, 104)
        for (let j = 0; j < 4; j++) {
          const theta = j * TAU * 0.25 + t * 1.86
          const r = narrow * (0.044 + 0.006 * Math.sin(t * 5 + j * 3))
          badge(s.u + (r * Math.sin(theta)) / a, v + r * Math.cos(theta), z, 0.017, j % 2 ? 15 : 14)
        }
      }
      const dt = t - game.mark
      if (dt >= 0 && dt < 1.2) {
        const { u, v } = game.burst
        for (let j = 0; j < 10; j++) {
          const theta = j * TAU * 0.1
          const r = narrow * (0.018 + 0.18 * dt - 0.089 * dt * dt)
          badge(
            u + (r * Math.sin(theta)) / a,
            v + r * Math.cos(theta) - 0.048 * dt,
            z,
            j % 2 ? 0.035 : 0.022,
            j % 2 ? (game.finished ? 5 : 104) : 15,
            clamp((1.2 - dt) * 1.5)
          )
        }
      }
    }
    const contacts = tank.water.rainContacts
    if (!nature && tank.eco.rain > 0.004)
      for (let j = 0; j < contacts.length; j += 3) {
        const elapsed = t - contacts[j + 2]
        if (!contacts[j + 2] || elapsed < 0 || elapsed > 0.64) continue
        const z = contacts[j + 1],
          x = contacts[j]
        if (z > -0.3 || z < -9.5) continue
        const opacity = clamp(1 - elapsed / 0.64) * clamp((z + 9.5) / 2)
        point(x, 5.21, z, 0.19 + elapsed * 1.28, opacity, 4)
        if (elapsed < 0.25) point(x, 5.14 - elapsed * 0.27, z, 0.043, opacity, 1)
      }
    this.geometry.setDrawRange(0, i)
    this.positions.needsUpdate = true
    this.detail.needsUpdate = true
  }
}
