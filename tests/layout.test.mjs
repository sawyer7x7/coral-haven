import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Tank } from '../src/tank.ts'
import { isSave } from '../src/saves.ts'
import { LayoutDraft, diameter, positionItem, validItems, scales } from '../src/layout.ts'
import { decorations } from '../src/catalog.ts'
const home = () => decorations.map(({ u, v }, index) => ({ u, v, index, shown: true }))

test('a whole drag is one undo step, canceled drags preserve redo', () => {
  const original = home()
  const d = new LayoutDraft(original)
  d.begin()
  for (let i = 0; i < 400; i++) d.move(i / 400, 0.5, 1.5)
  d.end()
  const moved = structuredClone(d.items)
  assert.notDeepEqual(moved, original)
  d.undo()
  assert.deepEqual(d.items, original)
  assert(!d.canUndo)
  assert(d.canRedo)
  d.begin()
  d.move(0.2, 0.4, 0.56)
  d.end(true)
  assert.deepEqual(d.items, original)
  assert(d.canRedo)
  d.redo()
  assert.deepEqual(d.items, moved)
  d.edit('tidy', 1)
  assert(d.items.every((o) => !o.shown))
  d.undo()
  d.select(3)
  d.edit('front', 1)
  assert(!d.canRedo)
  assert.equal(d.items.at(-1).index, 3)
  d.edit('back', 1)
  assert.equal(d.items[0].index, 3)
  d.edit('flip', 1)
  d.edit('larger', 1)
  assert(d.item.flip && d.item.scale === 1.2)
  d.edit('default', 1)
  assert.deepEqual(d.item, original[3])
  assert.deepEqual(original, home())
})

test('every decoration stays reachable at all sizes and phone, desktop or wide ratios', () => {
  for (const aspect of [0.35, 0.55, 0.7, 1, 1.77, 2.33, 4, 12])
    for (const item of home())
      for (const size of scales) {
        item.scale = size
        const pad = diameter(item, aspect) / 2
        positionItem(item, -3, -3, aspect)
        assert(Math.abs(item.u * aspect - pad) < 0.0001)
        assert.equal(item.v, pad)
        positionItem(item, 100, 100, aspect)
        assert(Math.abs((1 - item.u) * aspect - pad) < 0.0001)
        assert(Math.abs(1 - item.v - pad) < 0.0001)
        assert(validItems([item]))
      }
})

test('saved rooms preserve positions, draw order, storage, resizing and independent edits', () => {
  const t = Tank.classic(),
    k = t.keeper
  assert(!k.decorate())
  k.reward(5000, 5000)
  for (let i = 0; i < 6; i++) assert(k.purchase('decor' + i))
  const before = structuredClone(t.save())
  assert(k.decorate())
  k.editing.edit('front', t.aspect)
  k.editing.edit('larger', t.aspect)
  k.editing.edit('flip', t.aspect)
  assert.deepEqual(before, t.save())
  assert(!k.decorate())
  assert(k.finishDecorating(false))
  assert.deepEqual(before, t.save())
  assert(k.decorate())
  k.editing.edit('smaller', t.aspect)
  k.editing.edit('flip', t.aspect)
  k.editing.edit('front', t.aspect)
  assert(k.finishDecorating(true))
  const original = structuredClone(k.cabinet)
  assert.equal(original.at(-1).index, 0)
  assert.equal(original.at(-1).scale, 0.8)
  assert(original.at(-1).flip)
  for (let i = 1; i < 6; i++) {
    assert(k.purchase('scene' + i))
    assert(k.decorate())
    assert(!k.travel(0))
    k.editing.edit('tidy', t.aspect)
    k.editing.select(i)
    k.editing.begin()
    k.editing.move(i / 8, 0.32, 1.5)
    k.editing.end()
    k.finishDecorating(true)
  }
  k.garden.pearls = 30
  assert(k.craft(0))
  const stored = structuredClone(t.save())
  assert(isSave(stored))
  assert.equal(stored.keeper.rooms.length, 5)
  const copy = Tank.classic()
  assert(copy.restore(stored))
  const l = copy.keeper
  l.preview = 0
  assert.deepEqual(l.scenery, original)
  l.preview = null
  assert(l.travel(0))
  assert.deepEqual(l.cabinet.slice(0, -1), original)
  assert.equal(l.cabinet.at(-1).shown, false)
  assert(l.decorate())
  const a = structuredClone(l.editing.items)
  const target = l.rooms.find((r) => r.place === 3)
  l.editing.copy(target)
  assert.deepEqual(
    l.editing.items.filter((d) => d.shown).map((d) => d.index),
    [3]
  )
  l.editing.undo()
  assert.deepEqual(l.editing.items, a)
  l.finishDecorating(true)
  for (let i = 1; i < 6; i++) {
    l.travel(i)
    assert.equal(l.cabinet.find((d) => d.index === i).u, i / 8)
    assert.deepEqual(
      l.cabinet.filter((d) => d.shown).map((d) => d.index),
      i === 5 ? [5, 6] : [i]
    )
    assert(isSave(copy.save()))
  }
})
test('older saves still travel and invalid layouts never apply', () => {
  const t = Tank.classic(),
    k = t.keeper
  assert(k.purchase('decor0'))
  assert(k.purchase('scene1'))
  const s = structuredClone(t.save())
  for (const patch of [
    (k) => (k.cabinet[0].scale = 1.1),
    (k) => (k.cabinet[0].flip = 1),
    (k) => (k.rooms[0].place = 1),
    (k) => (k.rooms[0].place = 2),
    (k) => k.rooms.push(k.rooms[0]),
    (k) => (k.rooms[0].items[0].index = 8),
    (k) => (k.rooms[0].items[0].u = NaN),
    (k) => (k.rooms = [null])
  ]) {
    const bad = structuredClone(s)
    patch(bad.keeper)
    assert(!isSave(bad))
  }
  delete s.keeper.rooms
  assert(t.restore(s))
  assert(t.keeper.travel(0))
  assert.deepEqual(t.keeper.cabinet, s.keeper.cabinet)
})
