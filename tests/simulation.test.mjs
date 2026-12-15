import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Tank } from '../src/tank.ts'
import { Ecology } from '../src/ecology.ts'
import { DT, Water, W } from '../src/water.ts'
import { fromScreen, viewHeight } from '../src/math.ts'
import { View } from '../src/camera.ts'
import { species } from '../src/species.ts'
import { Scene } from 'three'
import { School } from '../src/fish.ts'
import { optics } from '../src/optics.ts'

test('fixed integration gives the same reef at different display refresh rates', () => {
  const a = Tank.classic(),
    b = Tank.classic()
  a.feed()
  b.feed()
  for (let i = 0; i < 72; i++) a.advance(1 / 24)
  for (let i = 0; i < 432; i++) b.advance(1 / 144)
  assert.equal(a.water.revision, 3 / DT)
  assert.deepEqual(a.fish, b.fish)
  assert.deepEqual(a.water.u, b.water.u)
})

test('a 60 Hz display draws a half step without advancing the 30 Hz solver', () => {
  const t = Tank.classic()
  const school = new School(new Scene(), optics(t).shared)
  const before = t.fish[0].x
  t.advance(DT)
  const after = t.fish[0].x
  assert.notEqual(before, after)
  school.update(t)
  assert.equal(school.meshes[0].position.x, before)
  const bone = school.meshes[0].material.uniforms.spine.value[7]
  const bend = bone.y
  t.advance(DT / 2)
  school.update(t)
  assert.equal(t.water.revision, 1)
  assert.equal(t.fish[0].x, after)
  assert.equal(school.meshes[0].position.x, (before + after) / 2)
  assert.notEqual(bone.y, bend)
  t.advance(DT / 2)
  school.update(t)
  assert.equal(t.water.revision, 2)
  assert.equal(school.meshes[0].position.x, after)
})

test('an impulse displaces adjacent cells, propagates and dissipates', () => {
  const a = new Water(),
    b = new Water()
  a.impulse(0, 0, 0.25)
  const origin = a.sample(0, 0),
    reach = origin + W * 6
  assert.equal(a.height[reach], b.height[reach])
  let amplitude = 0
  for (let i = 0; i < 34; i++) {
    a.step(0.1, 0)
    b.step(0.1, 0)
    amplitude = Math.max(amplitude, Math.abs(a.height[reach] - b.height[reach]))
  }
  assert(amplitude > 0.002)
  for (let i = 0; i < 520; i++) {
    a.step(0.1, 0)
    b.step(0.1, 0)
  }
  let residue = 0
  a.height.forEach((v, i) => {
    residue = Math.max(residue, Math.abs(v - b.height[i]))
  })
  assert(residue < 0.002)
})
test('storms contribute more kinetic energy than clear weather', () => {
  const a = new Water(),
    b = new Water()
  const energy = (w) => w.u.reduce((s, v, i) => s + v * v + w.v[i] * w.v[i], 0)
  for (let i = 0; i < 600; i++) {
    a.step(0.22, 0)
    b.step(1, 1)
  }
  assert(energy(b) > energy(a) * 3)
  assert(Math.max(...b.height) < 0.5)
  assert(b.meanCurrent() > a.meanCurrent())
  assert(a.rainContacts.every((n) => n === 0))
  assert(b.rainContacts[2] > 18)
})
test('routine feeding disperses flakes and a targeted drop stays close to the chosen spot', () => {
  for (const aspect of [16 / 9, 32 / 9, 9 / 16]) {
    const a = Tank.classic(aspect),
      b = Tank.classic(aspect)
    const x = 0.25 * viewHeight(1.4) * aspect
    a.feed()
    b.feed(x, 1.4, true)
    a.advance(0.7)
    b.advance(0.7)
    const width = (t) => Math.max(...t.pellets.map((p) => p.x)) - Math.min(...t.pellets.map((p) => p.x))
    assert(width(a) > 2 * width(b))
    assert(b.pellets.every((p) => Math.abs(p.x - x) < 1.2))
    assert(a.pellets.every((p) => Math.abs(p.x) < viewHeight(p.z) * aspect * 0.5))
  }
})
test('schooling changes to an individual pursuit, then feeding and recovery', () => {
  const t = Tank.classic()
  assert.equal(new Set(t.fish.map((f) => f.kind)).size, 8)
  assert(t.fish.every((f) => species[f.kind] && f.kind < 8))
  const before = t.energy
  assert(t.feed())
  assert(!t.feed())
  t.advance(0.8)
  const targets = t.fish.filter((f) => f.meal).map((f) => f.meal)
  assert(targets.length >= 2)
  assert.equal(targets.length, new Set(targets).size)
  assert(t.pellets.every((p) => p.y < 5 && Number.isFinite(p.x)))
  t.advance(23)
  assert.equal(t.pellets.length, 0)
  assert(t.eaten >= 10)
  assert(t.energy > before)
  assert(t.fish.every((f) => f.meal === null))
})
test('excess food affects clarity and then naturally filters out', () => {
  const t = Tank.classic()
  for (let i = 0; i < 11; i++) {
    t.feed()
    t.advance(3)
  }
  t.advance(55)
  const low = t.eco.clarity
  assert(low < 0.8)
  for (let i = 0; i < 1200; i++) t.eco.step(1, 1, 0.55)
  assert(t.eco.clarity > 0.9 && t.eco.oxygen > 6.5)
})
test('midnight rollover, fixed lighting, local time and weather transition', () => {
  const e = new Ecology()
  e.hour = 23.999
  e.step(1, 1, 0.55)
  assert.equal(e.day, 2)
  e.setHour(22)
  e.setWeather('Storm')
  for (let i = 0; i < 20; i++) e.step(0.5, 1, 0.55)
  assert.equal(e.hour, 22)
  assert(e.night > 0.98 && e.rain > 0.9 && e.lightning > 0)
  e.localTime(new Date(2026, 3, 12, 23, 59, 58))
  e.localTime(new Date(2026, 3, 13, 0, 0, 0))
  assert.equal(e.day, 3)
  assert.equal(e.hour, 0)
  e.setHour(12)
  e.setWeather('Clear')
  e.updateLight(10)
  assert(e.daylight > 0.99 && e.rain < 0.01)
})
test('coral takes light and water quality into account and can only be planted at open sites', () => {
  const a = new Ecology(),
    b = new Ecology()
  a.setHour(12)
  b.setHour(23)
  a.setWeather('Clear')
  b.setWeather('Clear')
  const start = a.avgGrowth
  for (let i = 0; i < 600; i++) {
    a.step(1, 1, 0.55)
    b.step(1, 1, 0.55)
  }
  assert(a.avgGrowth > b.avgGrowth && b.avgGrowth > start)
  for (let i = 0; i < 3; i++) assert(a.plant())
  assert.equal(a.plant(), false)
  for (let i = 0; i < 30; i++) a.step(1, 1, 0.55)
  assert(a.colonies[9].growth > 0.39)
})
test('long-term growth persists without advancing the reef while closed', () => {
  const a = Tank.classic()
  a.eco.elapsed = 730
  a.eco.setWeather('Rain')
  a.eco.prefs.quality = 'Eco'
  a.eco.plant()
  a.advance(4)
  assert.equal(a.fish.length, 25)
  assert(a.fish[24].length < 0.45)
  const b = Tank.classic()
  b.restore(JSON.parse(JSON.stringify(a.save())))
  assert.deepEqual(a.save(), b.save())
  b.advance(20)
  assert(b.fish.every((f) => Number.isFinite(f.length)))
  assert.equal(b.fish.length, 25)
  const invalid = Tank.classic()
  invalid.restore({ version: 1, residents: [], ecology: { prefs: { clock: 'broken' } } })
  assert.equal(invalid.eco.day, 1)
  assert.equal(invalid.eco.prefs.clock, 'Cycle')
})
test('the camera projection, zoom, picking and reset agree', () => {
  globalThis.innerWidth = 1280
  globalThis.innerHeight = 720
  const t = Tank.classic(),
    v = new View(t),
    f = t.fish[0]
  const xy = v.projected(f)
  assert.equal(v.pick(xy.x, xy.y), f)
  const p = v.at(xy.x, xy.y, f.z)
  assert(Math.hypot(p.x - f.x, p.y - f.y) < 1e-5)
  v.track(f)
  v.update(5)
  assert(v.zoom > 1.5)
  v.magnify(100)
  v.drag(8, 7)
  v.update(5)
  assert.equal(v.target, 2.75)
  assert(Math.abs(v.zoom - v.target) < 1e-7)
  assert(v.cx >= 0.5 / v.zoom && v.cy >= 0.5 / v.zoom)
  v.reset()
  v.update(8)
  assert(Math.abs(v.zoom - 1) < 1e-6)
  assert.deepEqual(fromScreen(0.5, 0.5, 2), { x: 0, y: 0, z: 2 })
})
test('landscape, ultrawide and portrait tanks keep all agents finite and in bounds', () => {
  const t = Tank.classic()
  for (const a of [32 / 9, 16 / 9, 9 / 16, 4 / 3]) {
    t.resize(a)
    t.tap({ x: 0, y: 1, z: 2 })
    t.feed(0)
    t.advance(24)
    for (const f of t.fish) {
      assert(Math.abs(f.x) < (viewHeight(f.z) * a) / 2 + 0.5)
      assert(Math.abs(f.y) < 4.3 && Math.abs(f.z) < 6.5)
      assert(Math.abs(Math.hypot(f.heading.x, f.heading.y, f.heading.z) - 1) < 1e-6)
    }
  }
})

test('the first frame, the next tick and a resize agree about fish size', () => {
  const portrait = 9 / 19
  const t = Tank.classic(portrait)
  const length = t.fish[0].length
  assert(length < species[0].length * 0.6)
  t.advance(DT)
  assert.equal(t.fish[0].length, length)
  t.resize(16 / 9)
  assert.equal(t.fish[0].length, species[0].length)
  t.resize(portrait)
  assert.equal(t.fish[0].length, length)
  const child = t.addFish(0, 0.3, 0.6, 2, 1, 1, 0)
  assert(Math.abs(child.length - length * 0.52) < 1e-6)
  t.advance(DT)
  assert(Math.abs(child.length - length * 0.52) < 1e-5)
})
test('a school still uses both sides of a narrow display', () => {
  const t = Tank.classic(0.52)
  let groups = 0,
    clipped = 0
  for (let i = 0; i < 100; i++) {
    t.advance(1)
    const big = t.fish.filter((f) => f.kind < 6)
    const pts = big.map((f) => f.x / viewHeight(f.z) / t.aspect)
    if (Math.max(...pts) - Math.min(...pts) > 0.45) groups++
    for (let j = 0; j < pts.length; j++) {
      const f = big[j]
      const w = 0.46 * f.length * (0.4 + 0.6 * Math.abs(Math.cos(f.yaw)))
      if (Math.abs(pts[j]) + w / viewHeight(f.z) / t.aspect > 0.51) clipped++
    }
  }
  assert(groups > 50)
  assert(clipped < 18)
})
