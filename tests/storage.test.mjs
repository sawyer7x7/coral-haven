import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ShelfWriter, decodeReef } from '../src/storage.ts'
import { Tank } from '../src/tank.ts'
import { isSave } from '../src/saves.ts'
import { giantReef } from './full-shelf.mjs'

test('ordinary slots stay readable JSON, detached snapshots never change, and a cached save can shrink again', () => {
  const t = Tank.classic(),
    writer = new ShelfWriter()
  const start = t.save()
  const first = t.serialize(writer)
  assert.equal(first, JSON.stringify(start))
  t.roster[0].profile.name = 'Moss'
  const small = t.serialize()
  assert.equal(t.serialize(writer), small)
  assert.notEqual(start.residents[0].profile.name, 'Moss')
  assert.deepEqual(decodeReef(first), JSON.parse(first))
  assert.notEqual(first, small)
  giantReef(2).serialize(writer)
  assert.equal(t.serialize(writer), small)
})

test('a full album round-trips with all notes and birthdays. An edited guest or a moving clock invalidates only the changed blocks', () => {
  const t = giantReef(),
    writer = new ShelfWriter()
  const json = t.serialize(),
    raw = t.serialize(writer)
  assert(Buffer.byteLength(json) > 2 * 1024 * 1024)
  assert(raw.length * 18 < 5 * 1024 * 1024)
  assert(isSave(decodeReef(raw)))
  assert.deepEqual(decodeReef(raw), JSON.parse(json))
  assert(raw.includes('\0'))
  assert.equal(t.serialize(writer), raw)
  assert.equal(t.serialize(new ShelfWriter()), raw)
  const parts = writer.recent.slice()
  t.roster[127].profile.parties[0].guests[0] = 635
  t.roster[0].profile.name = '紙の波'
  const changed = t.serialize(writer)
  assert.deepEqual(
    parts.map((p, i) => (p === writer.recent[i] ? null : i)).filter((i) => i !== null),
    [1, 2]
  )
  assert.deepEqual(decodeReef(changed), JSON.parse(t.serialize()))
  const then = writer.recent.slice()
  t.eco.hour += 0.12
  const latest = t.serialize(writer)
  assert.deepEqual(
    then.map((p, i) => (p === writer.recent[i] ? null : i)).filter((i) => i !== null),
    [0]
  )
  assert.notEqual(changed, latest)
  const old = Tank.classic()
  assert(old.restore(decodeReef(raw)))
  assert.equal(old.roster[127].profile.parties[0].guests[0], 128)
  assert.equal(old.roster.at(-1).profile.note, t.roster.at(-1).profile.note)
  assert.equal(old.keeper.counts.parties, 20000)
})

test('bad checksum, length, ordering, extra blocks and missing data are rejected before restore', () => {
  const t = giantReef(2)
  const writer = new ShelfWriter()
  const raw = t.serialize(writer)
  const parts = writer.recent.slice()
  const corrupt = (i) => raw.slice(0, i) + String.fromCharCode(raw.charCodeAt(i) ^ 1) + raw.slice(i + 1)
  const group = [parts[0], parts[2], parts[1], ...parts.slice(3)]
  const wrong =
    raw.slice(0, 5) + group.map((p) => p.body.length).join(',') + '\n' + group.map((p) => p.body).join('')
  for (const bad of [
    raw.slice(1),
    raw + 'x',
    raw.slice(0, -5),
    corrupt(raw.length - 8),
    corrupt(raw.length - 1),
    corrupt(raw.length - 5),
    wrong,
    'CHZ1:22\nnope',
    'CHZ1:' + ','.repeat(300) + '\n'
  ]) {
    assert.throws(() => decodeReef(bad))
  }
})
