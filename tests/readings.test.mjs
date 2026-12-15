import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Tank } from '../src/tank.ts'
import { isSave } from '../src/saves.ts'
import { measure, series, observe, validReadings, nearest, band, spans, readingText } from '../src/readings.ts'

test('a live reading combines current water, daylight, fish, meals and weather', () => {
  const t = new Tank()
  const first = measure(t)
  assert.equal(t.readings.length, 1)
  assert.deepEqual(first, t.readings[0])
  assert.equal(first[0], 0)
  assert.equal(first[2], 10 * 60 + 30)
  assert.equal(readingText(0, first[6]), '26.10°C')
  assert.equal(readingText(1, first[7]), '7.38 mg/L')
  assert.equal(readingText(2, first[8]), '97.4%')
  assert.deepEqual(series(t, 300), [first])
  assert(t.feed())
  t.eco.setWeather('Storm')
  t.eco.setHour(22)
  t.advance(8.3)
  const chart = series(t, 300)
  assert.equal(chart.length, 5)
  assert.equal(chart[4][3], 3)
  assert.equal(chart[4][5], 1)
  assert.equal(chart[4][2], 22 * 60)
  assert(chart[4][4] < 15)
  assert(chart[4][6] < first[6])
  assert.deepEqual(first, chart[0])
  assert.equal(nearest(chart, 2), 1)
  assert.equal(nearest(chart, 6), 3)
  assert.equal(nearest(chart, null), 4)
  assert.equal(nearest(chart, 110000), 4)
  assert.equal(nearest(chart, -34), 0)
  for (let metric = 0; metric < 8; metric++) {
    const { values, maximum, minimum, low, high } = band(chart, metric)
    assert(values.every((v) => v >= low && v <= high))
    assert(minimum <= low && maximum >= high)
    assert(maximum > minimum)
  }
  const saved = t.save()
  assert(isSave(saved))
  const copy = new Tank()
  assert(copy.restore(saved))
  assert.deepEqual(copy.readings, t.readings)
  copy.advance(14)
  assert.notDeepEqual(copy.readings, t.readings)
})
test('several days compact into a bounded real-time series with finer detail near the present', () => {
  const t = new Tank(),
    max = 72 * 3600
  // Exercise each sampling boundary without simulating 72 hours of fish.
  for (let now = 2; now <= max; now += 2) {
    t.eco.elapsed = now
    observe(t)
    assert(t.readings.length <= 592)
  }
  assert(validReadings(t.readings, max))
  assert(JSON.stringify(t.readings).length < 40000)
  const daily = series(t, 86400)
  assert.equal(daily[0][0], max - 86400)
  assert.equal(daily.at(-1)[0], max)
  const seen = new Set()
  for (let i = 1; i < daily.length; i++) seen.add(daily[i][0] - daily[i - 1][0])
  assert.deepEqual([...seen], [300, 20, 2])
  for (const range of spans) {
    const observations = series(t, range)
    assert.equal(observations.at(-1)[0] - observations[0][0], range)
    for (let i = 1; i < observations.length; i++) assert(observations[i][0] > observations[i - 1][0])
  }
  const copy = new Tank()
  assert(copy.restore(t.save()))
  assert.deepEqual(copy.readings, t.readings)
})
test('bad readings cannot replace a reef, and earlier backups start recording from import', () => {
  const t = new Tank()
  t.advance(11)
  const reference = t.save()
  for (const damage of [
    (list) => list.push([1]),
    (list) => list[1].splice(2, 1),
    (list) => (list[2][3] = 4),
    (list) => (list[0][8] = -1),
    (list) => (list[1][0] = 11),
    (list) => (list.at(-1)[0] = 12),
    (list) => (list[0][6] = 'rain'),
    (list) => (list[1] = null),
    (list) => list.push(...Array(611).fill(list[0]))
  ]) {
    const broken = t.save()
    damage(broken.readings)
    assert(!t.restore(broken), String(damage))
  }
  assert.deepEqual(t.save(), reference)
  delete reference.readings
  assert(t.restore(reference))
  assert.deepEqual(t.readings, [measure(t)])
  t.advance(3)
  assert(t.readings.length > 1)
})
