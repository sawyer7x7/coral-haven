import assert from 'node:assert/strict'
import { test } from 'node:test'
import { displayPoint } from '../src/floating.ts'

test('clicking the display respects its contain and cover crop on both axes', () => {
  for (const [w, h] of [
    [360, 720],
    [540, 700],
    [3840, 1000],
    [1920, 1080],
    [456, 230],
    [100, 100]
  ]) {
    for (const a of [0.62, 1, 16 / 9, 3.98]) {
      assert.deepEqual(displayPoint(w / 2, h / 2, w, h, a, false), { u: 0.5, v: 0.5 })
      for (const fill of [true, false]) {
        for (let i = 0; i < 12; i++) {
          for (let j = 0; j < 12; j++) {
            const x = ((i + 0.5) * w) / 12,
              y = ((j + 0.5) * h) / 12
            const r = displayPoint(x, y, w, h, a, fill)
            if (!r) {
              assert(!fill)
              continue
            }
            const scale = (fill ? Math.max : Math.min)(w / a, h)
            assert(Math.abs((r.u - 0.5) * a * scale + w / 2 - x) < 1e-7)
            assert(Math.abs((r.v - 0.5) * scale + h / 2 - y) < 1e-7)
          }
        }
      }
    }
  }
  assert.equal(displayPoint(100, 5, 200, 200, 2, false), null)
  assert.equal(displayPoint(2, 100, 200, 200, 0.5, false), null)
  assert.equal(displayPoint(0, 0, 0, 0, 0.5, true), null)
})
