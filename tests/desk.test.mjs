import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Tank } from '../src/tank.ts'
import { SleepTimer, localReading } from '../src/desk.ts'
import { isSave } from '../src/saves.ts'

test('the desk clock uses local calendar time, with correct midnight, noon and leap dates', () => {
  const date = new Date(2024, 1, 29, 0, 5)
  assert.deepEqual(localReading(date, '12h'), {
    digits: '12:05',
    suffix: 'AM',
    dark: true,
    date: 'Thu · Feb 29'
  })
  assert.equal(localReading(date, '24h').digits, '00:05')
  date.setHours(12, 35)
  assert.deepEqual(localReading(date, '12h'), {
    digits: '12:35',
    suffix: 'PM',
    dark: false,
    date: 'Thu · Feb 29'
  })
  date.setHours(21, 3)
  assert.equal(localReading(date, '24h').digits, '21:03')
  assert.equal(localReading(date, '12h').digits, '9:03')
})
test('timer uses the last 45 wall-clock seconds to fade and is optional', () => {
  const timer = new SleepTimer()
  assert(!timer.armed && !timer.due())
  assert.equal(timer.gain(), 1)
  timer.arm(15, 1000)
  assert(timer.armed && !timer.due(900999))
  assert.equal(timer.gain(856000), 1)
  assert.equal(timer.gain(878500), 0.5)
  assert(timer.due(901000))
  assert.equal(timer.gain(901500), 0)
  timer.stop()
  assert(!timer.armed && !timer.due(900000))
  assert.equal(timer.gain(901500), 1)
})
test('desk clock preferences persist while old backups retain a bright, clean view', () => {
  const t = new Tank(),
    p = t.eco.prefs
  Object.assign(p, { position: 'Right', desk: '24h', brightness: 0.28 })
  const s = t.save()
  const c = new Tank()
  assert(c.restore(s))
  assert.deepEqual(c.eco.prefs, p)
  for (const [field, value] of [
    ['brightness', 0],
    ['position', 'Corner'],
    ['desk', 12]
  ]) {
    const bad = structuredClone(s)
    bad.ecology.prefs[field] = value
    assert(!isSave(bad))
    delete s.ecology.prefs[field]
  }
  assert(c.restore(s))
  assert.equal(c.eco.prefs.brightness, 1)
  assert.equal(c.eco.prefs.desk, 'Off')
})
