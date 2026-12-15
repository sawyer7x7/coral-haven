import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Texture, Vector3 } from 'three'
import { Tank } from '../src/tank.ts'
import { anatomy } from '../src/anatomy.ts'
import { School } from '../src/fish.ts'
import { optics } from '../src/optics.ts'
import { Particles } from '../src/particles.ts'
import { landscape } from '../src/landscape.ts'
import { trinkets } from '../src/trinkets.ts'
import { species } from '../src/species.ts'

test('all guide portraits have coloured, solid swimming counterparts and blinking eyes', () => {
  assert.equal(anatomy.length, species.length)
  for (const { normal, closed, depth } of anatomy) {
    assert.equal(normal.color.length, depth.length)
    assert.equal(closed.color.length, depth.length)
    let changed = 0
    for (let i = 0; i < depth.length; i++) {
      assert.equal(!!depth[i], !!normal.color[i])
      assert.equal(!!depth[i], !!closed.color[i])
      if (normal.color[i] !== closed.color[i]) changed++
    }
    assert(changed > 0 && changed < normal.color.length * 0.06)
  }
})

test('outward-facing triangle volumes match the solid pixel grid of every species', () => {
  // The sum of oriented tetrahedra catches missing sides or reversed
  // faces that would otherwise disappear during a turn.
  const school = new School(new Scene(), optics(Tank.classic()).shared)
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3()
  for (const [kind, g] of school.geometries.entries()) {
    const v = g.attributes.position,
      index = g.index.array
    let volume = 0
    for (let i = 0; i < index.length; i += 3) {
      a.fromBufferAttribute(v, index[i])
      b.fromBufferAttribute(v, index[i + 1])
      c.fromBufferAttribute(v, index[i + 2])
      volume += a.dot(b.cross(c)) / 6
    }
    const s = anatomy[kind]
    const expected = s.depth.reduce((sum, d) => sum + Math.round(d * 2), 0) / s.normal.w ** 3
    assert(Math.abs(volume - expected) < 1e-6, species[kind].name)
  }
})

test('the background is opaque and the animated tiles have transparent corners', () => {
  const reef = landscape()
  assert(reef.color.every((c) => c > 0))
  const badges = trinkets()
  for (let n = 0; n < 14; n++) {
    const u = (n % 4) * 32,
      v = Math.floor(n / 4) * 32
    let count = 0
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (badges.get(u + x, v + y)) count++
    assert(count > 10 && count < 800)
    for (const x of [0, 31]) for (const y of [0, 31]) assert.equal(badges.get(u + x, v + y), 0)
  }
})

test('bite hearts, naps and greetings come from the live simulation and expire', () => {
  const t = Tank.classic(),
    scene = new Scene()
  const effects = new Particles(scene, optics(t).shared, new Texture())
  const points = scene.children.find((o) => o.isPoints).geometry
  const count = (type) => {
    effects.update(t)
    let n = 0
    for (let i = 0; i < points.drawRange.count; i++) if (points.attributes.detail.getZ(i) === type) n++
    return n
  }
  assert.equal(count(5), 0)
  for (const f of effects.friends) f.last = t.frameTime
  t.advance(0.4)
  assert.equal(count(5), 3)
  t.advance(1.3)
  assert.equal(count(5), 0)
  t.feed()
  while (!t.eaten && t.time < 12) t.advance(1 / 30)
  assert(t.eaten > 0)
  assert(count(5) > 0)
  const school = new School(new Scene(), optics(t).shared)
  school.update(t)
  const eater = t.fish.find((f) => f.eating > 1.06)
  assert.equal(school.meshes[eater.id].material.uniforms.blink.value, 1)
  t.advance(24)
  assert.equal(count(5), 0)
  assert.equal(count(16), 0)
  t.eco.setHour(22)
  t.advance(5)
  let naps = 0
  for (let i = 0; i < 32; i++) {
    t.advance(0.35)
    naps += count(16)
  }
  assert(naps > 0)
})
