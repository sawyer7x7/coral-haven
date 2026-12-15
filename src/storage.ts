import { gzipSync, gunzipSync, strFromU8, strToU8 } from 'fflate'
import type { Save } from './saves.ts'

// Keep small legacy reefs readable and portable as JSON. A shelf can
// contain six primaries, six recovery copies and six import undo states.
// With 1,000 residents a single JSON file may be several megabytes.
export const fileLimit = 16 * 1024 * 1024
const header = 'CHZ1:'
const maxBytes = fileLimit * 2
const group = 64

// DOMString preserves every code unit, including zero. Storing each gzip
// byte as one character leaves extra room compared to base64. This format
// stays inside the browser. All downloadable backups are plain UTF-8 JSON.
function block(json: string, level: 2 | 6) {
  const bytes = strToU8(json)
  // Fixed mtime makes an idle save identical across calls. Writer checks
  // compare the exact stored bytes, even when switching to another slot.
  const body = strFromU8(gzipSync(bytes, { level, mtime: 0 }), true)
  return { json, body, bytes: bytes.length }
}

export class ShelfWriter {
  private recent: ReturnType<typeof block>[] = []
  encode(state: Save) {
    const all = state.residents
    if (all.length < 256) {
      const json = JSON.stringify(state)
      if (json.length < 128 * 1024) {
        this.recent = []
        return json
      }
    }
    // The simulation changes age, energy and the water every frame. Keep
    // the much larger personal histories in stable groups and only rebuild
    // the groups whose actual content changed.
    const live = {
      ...state,
      residents: all.map(({ kind, energy, age, scale }) => ({ kind, energy, age, scale }))
    }
    const next: typeof this.recent = []
    const part = (json: string) => {
      const previous = this.recent[next.length]
      next.push(previous?.json === json ? previous : block(json, next.length ? 6 : 2))
    }
    part(JSON.stringify(live))
    for (let i = 0; i < all.length; i += group)
      part(JSON.stringify([i, ...all.slice(i, i + group).map((r) => r.profile)]))
    if (next.reduce((n, p) => n + p.bytes, 0) > maxBytes) throw Error('Large reef')
    this.recent = next
    return header + next.map((p) => p.body.length).join(',') + '\n' + next.map((p) => p.body).join('')
  }
}

// The inflater reads the size trailer but does not verify the checksum.
// Check both before trusting a compressed copy as a recovery candidate.
const table = Uint32Array.from({ length: 256 }, (_, i) => {
  let c = i
  for (let j = 0; j < 8; j++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0)
  return c >>> 0
})
function crc32(bytes: Uint8Array) {
  let check = -1
  for (let i = 0; i < bytes.length; i++) check = (check >>> 8) ^ table[(check ^ bytes[i]) & 255]
  return ~check >>> 0
}
export function decodeReef(raw: string): unknown {
  if (!raw.startsWith(header)) return JSON.parse(raw)
  const split = raw.indexOf('\n')
  if (split < 0 || split > 256) throw Error('Bad autosave header')
  const segments = raw.slice(header.length, split).split(',').map(Number)
  if (segments.length < 2 || segments.length > 17) throw Error('Bad count')
  let offset = split + 1,
    total = 0
  const parts = segments.map((size) => {
    if (!Number.isInteger(size) || size < 19 || offset + size > raw.length) throw Error('Bad part')
    const bytes = strToU8(raw.slice(offset, offset + size), true)
    offset += size
    const end = new DataView(bytes.buffer, bytes.byteOffset + bytes.length - 8, 8)
    const length = end.getUint32(4, true)
    total += length
    if (!length || total > maxBytes) throw Error('Bad size')
    const result = gunzipSync(bytes, { out: new Uint8Array(length + 1) })
    if (result.length !== length || crc32(result) !== end.getUint32(0, true)) throw Error('Bad checksum')
    return JSON.parse(strFromU8(result))
  })
  if (offset !== raw.length) throw Error('Unexpected data')
  const [state, ...groups] = parts
  const all = state?.residents
  if (!Array.isArray(all) || groups.length !== Math.ceil(all.length / group)) throw Error('Bad album')
  for (let n = 0; n < groups.length; n++) {
    const row = groups[n],
      first = n * group
    if (!Array.isArray(row) || row[0] !== first || row.length !== 1 + Math.min(group, all.length - first))
      throw Error('Bad album order')
    for (let j = 1; j < row.length; j++) all[first + j - 1].profile = row[j]
  }
  return state
}
