import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { seat, cupX, life, watching, coats, pointInRoom } from '../src/sunroom.ts'
import { drawRoom } from '../src/casement.ts'
import { tableClock, clockSize } from '../src/tableclock.ts'
import { Tile } from '../src/pixels.ts'
import { Tank } from '../src/tank.ts'
import { isSave } from '../src/saves.ts'

test('fit and crop place the animated glass and cat correctly across display shapes', () => {
  for (const a of [0.38, 0.5625, 0.81, 1, 16 / 9, 21 / 9, 32 / 9, 4])
    for (const b of [0.42, 0.6, 1, 1.44, 16 / 9, 3.5])
      for (const crop of [false, true]) {
        const s = seat(a, b, crop),
          r = s.water,
          u = s.source
        assert(r.x >= 8 && r.y >= 14 && r.w > 0 && r.h > 0)
        assert(s.desk <= s.height - 37)
        assert(Math.abs(s.width / s.height / a - 1) < 0.009)
        const input = (b * u.w) / u.h
        assert(Math.abs(r.w / r.h / input - 1) < 0.024)
        if (!crop) assert.deepEqual(u, { x: 0, y: 0, w: 1, h: 1 })
        assert.equal(pointInRoom(s, 0, 0), null)
        assert.equal(pointInRoom(s, s.cat.x / s.width, (s.cat.y - 14) / s.height), 'cat')
        for (const [x, y] of [
          [0.5, 0.5],
          [0.2, 0.14],
          [0.85, 0.4]
        ]) {
          const pt = pointInRoom(s, (r.x + r.w * x) / s.width, (r.y + r.h * y) / s.height)
          assert(pt && pt !== 'cat')
          assert(Math.abs(pt.u - u.x - u.w * x) < 1e-9 && Math.abs(pt.v - u.y - u.h * y) < 1e-9)
        }
      }
})
test('no transparent gaps around the aquarium, no opaque water, and the weather only colors the frame', () => {
  const t = new Tank(),
    snap = t.save()
  for (const a of [0.42, 0.56, 1.3, 16 / 9, 32 / 9]) {
    const s = seat(a, a)
    const root = new Tile(s.width, s.height),
      out = root.clone()
    const r = s.water
    const signatures = new Set()
    for (const [i, coat] of coats.entries()) {
      t.eco.prefs.coat = coat
      t.eco.setHour([12, 17.6, 1, 13][i])
      t.eco.setWeather(['Clear', 'Cloudy', 'Rain', 'Storm'][i])
      t.eco.updateLight(40)
      drawRoom(root, out, s, life(t, i === 2 ? -2 : -20), watching(t))
      const palette = new Set()
      let blank = 0
      for (let y = 0; y < s.height; y++) {
        for (let x = 0; x < s.width; x++) {
          const c = out.get(x, y)
          const water = x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h
          if (!c) {
            if (!water) throw Error('Uncovered frame pixel at ' + x + ', ' + y)
            blank++
          }
          palette.add(c)
        }
      }
      assert.equal(out.get(Math.round(s.width / 2), Math.round(s.height * 0.46)), 0)
      assert(blank > r.w * r.h * 0.82)
      assert(palette.size > 84)
      signatures.add([...out.color].reduce((sum, num) => sum + num, 0))
    }
    assert.equal(signatures.size, 4)
  }
  assert.deepEqual(t.save().residents, snap.residents)
})
test('older saves start in open water and room settings stay in the selected aquarium', () => {
  const t = new Tank(),
    data = t.save(),
    next = new Tank()
  delete data.ecology.prefs.coat
  delete data.ecology.prefs.sunroom
  assert(isSave(data))
  assert(next.restore(data))
  assert(!next.eco.prefs.sunroom)
  assert.equal(next.eco.prefs.coat, 'Ginger')
  for (const coat of coats) {
    Object.assign(t.eco.prefs, { sunroom: true, coat })
    assert(next.restore(t.save()))
    assert(next.eco.prefs.sunroom)
    assert.equal(next.eco.prefs.coat, coat)
  }
  for (const patch of [{ sunroom: 1 }, { coat: null }, { coat: 'Blue' }]) {
    const s = t.save()
    Object.assign(s.ecology.prefs, patch)
    assert(!isSave(s))
    assert(!next.restore(s))
  }
})

test('the desk clock fits below the glass from portrait to panorama and reflects local time', () => {
  for (const aspect of [0.33, 0.42, 0.57, 0.75, 1, 1.67, 16 / 9, 21 / 9, 32 / 9]) {
    const s = seat(aspect, aspect),
      b = new Tile(s.width, s.height),
      r = clockSize(s)
    assert(r.y > s.desk)
    assert(r.x + r.width < s.cat.x - 43)
    assert(r.x > cupX(s) + 40)
    const time = (hour, mode, minute = 30) => {
      b.color.fill(0)
      tableClock(b, s, mode, 0.65, new Date(2026, 11, 23, hour, minute, 0))
      return b.color.slice()
    }
    assert(time(10, 'Off').every((c) => c === 0))
    assert.notDeepEqual(time(0, '12h'), time(12, '12h'))
    assert.notDeepEqual(time(0, '24h'), time(12, '24h'))
    assert.notDeepEqual(time(0, '24h'), time(0, '12h'))
    assert.notDeepEqual(time(23, '24h', 58), time(23, '24h', 59))
  }
})
