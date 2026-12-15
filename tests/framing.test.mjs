import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import {
  center,
  shift,
  crop,
  newShot,
  edges,
  grid,
  shapes,
  printScale,
  magnify,
  inset
} from '../src/framing.ts'

test('all border and aspect combinations fill the requested print area without stretching or slipping past the source', () => {
  for (const [w, h] of [
    [320, 568],
    [540, 540],
    [900, 360],
    [768, 432],
    [365, 995],
    [2560, 1440],
    [4096, 300],
    [300, 4096]
  ]) {
    for (const shape of shapes)
      for (const edge of edges) {
        const s = newShot('Quiet Cove', 78, w, h)
        Object.assign(s, { shape, edge })
        for (const [factor, dx, dy] of [
          [1, 0, 0],
          [8, 0.5, 2],
          [0.75, -0.4, -0.5],
          [0.44, -0.2, -0.1],
          [0.07, 8, -10]
        ]) {
          magnify(s, factor, 0.96, 0.42)
          shift(s, dx, dy)
          const b = inset(s),
            src = crop(s),
            g = grid(s)
          assert(b.x >= 0 && b.y >= 0 && b.w + b.x <= g.w && b.h + b.y <= g.h)
          assert(src.x >= -1e-8 && src.y >= -1e-8 && src.x + src.w <= w + 1e-8 && src.y + src.h <= h + 1e-8)
          assert(Math.abs(src.w / src.h - b.w / b.h) < 1e-9)
          assert(s.zoom >= 1 && s.zoom <= 4)
          assert(g.w * printScale(s) <= 3840 && g.h * printScale(s) <= 3840)
        }
        center(s)
        assert.equal(s.zoom, 1)
        assert(Math.abs(crop(s).x + crop(s).w / 2 - w / 2) < 1e-9)
      }
  }
})
test('a zoom at the pointer keeps the chosen pixel in the same spot until a boundary intervenes', () => {
  const s = newShot('Night tide', 19, 768, 432)
  for (const shape of shapes)
    for (const edge of edges) {
      Object.assign(s, { shape, edge })
      center(s)
      const at = () => {
        const b = crop(s)
        return [b.x + 0.18 * b.w, b.y + 0.76 * b.h]
      }
      const before = at()
      magnify(s, 1.83, 0.18, 0.76)
      assert(at().every((n, i) => Math.abs(n - before[i]) < 1e-8))
      magnify(s, 0.24, 0.18, 0.76)
      assert(at().every((n, i) => Math.abs(n - before[i]) < 1e-8))
    }
})
test('screen crop stays at its starting resolution while a clip moves to a portrait monitor', () => {
  const shot = { ...newShot('Evening', 4, 768, 432), shape: 'Screen', screenRatio: 768 / 432 }
  const canvas = grid(shot)
  shot.width = 432
  shot.height = 800
  assert.deepEqual(grid(shot), canvas)
  assert(crop(shot).h < 250)
})
