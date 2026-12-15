import { fileLimit } from './storage.ts'
import { strToU8, zipSync, unzipSync } from 'fflate'
import { Aquariums, aquariumNames } from './aquariums.ts'
import { isSave } from './saves.ts'
import type { Save, Legacy } from './saves.ts'
import type { Tank } from './tank.ts'

export function download(file: Blob, name: string) {
  const link = document.createElement('a')
  link.download = name
  link.href = URL.createObjectURL(file)
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 60000)
}

// Capture the two immutable assets while the inline bundle is executing.
// Serializing the live DOM instead would include user names, photos, browser
// extensions and temporary UI, and would not make a clean new game.
declare const OFFLINE_FRAME: [string, string, string]
const boot = typeof document !== 'undefined' ? document.currentScript?.textContent : null
const skin = typeof document !== 'undefined' ? document.getElementById('reef-skin')?.textContent : null
export function saveGameFile() {
  if (!boot || !skin || typeof OFFLINE_FRAME === 'undefined') return false
  const [before, middle, after] = OFFLINE_FRAME
  try {
    download(
      new Blob([before, skin, middle, boot, after], { type: 'text/html;charset=utf-8' }),
      'Coral-Haven.html'
    )
    return true
  } catch {
    return false
  }
}

function fileName(name: string, day: number) {
  const text = name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '')
  return 'Coral-Haven-' + (text ? text + '-' : '') + 'Day-' + day
}

type Snapshot = Save | Legacy

// Read in memory. Archive paths never touch the filesystem. Check
// compressed and expanded sizes before allowing the inflater to run.
export function readBundle(bytes: Uint8Array) {
  const sizes = new Map<string, number>()
  let total = 0,
    files = 0
  if (bytes.byteLength > fileLimit) throw Error('Archive too large')
  const unpacked = unzipSync(bytes, {
    filter: (entry) => {
      if (++files > 64) throw Error('Too many files')
      if (!/\.json$/i.test(entry.name) || /^__MACOSX\//.test(entry.name)) return false
      const size = entry.originalSize
      total += Math.max(size, entry.size)
      if (
        !Number.isSafeInteger(size) ||
        size < 1 ||
        size > fileLimit ||
        entry.size > fileLimit ||
        total > 4 * fileLimit ||
        sizes.has(entry.name) ||
        sizes.size >= aquariumNames.length
      )
        throw Error('Bad shelf')
      sizes.set(entry.name, size)
      return true
    }
  })
  const out: Snapshot[] = []
  const decoder = new TextDecoder('utf-8', { fatal: true })
  for (const [name, data] of Object.entries(unpacked)) {
    if (data.byteLength !== sizes.get(name)) throw Error('Incomplete file')
    const reef = JSON.parse(decoder.decode(data))
    if (!isSave(reef)) throw Error('Incomplete reef')
    out.push(reef)
  }
  if (!out.length) throw Error('No JSON files')
  return out
}

export class ReefFiles extends Aquariums {
  pending: Snapshot | null = null
  choices: Snapshot[] = []
  private inspection = 0
  get canUndo() {
    return !!this.before
  }
  get importing() {
    return !!this.pending && this.pending !== this.before
  }
  openSeparately(id: number) {
    if (!this.pending || !this.switchTo(id, 'import', this.pending)) return false
    this.cancel()
    return true
  }
  archive() {
    const reefs: Record<string, Uint8Array> = {}
    for (const { id, data, sample } of this.entries()) {
      if (sample || !data) continue
      const name = data.version === 2 && data.aquarium ? data.aquarium : 'Reef'
      const path = id + 1 + '-' + fileName(name, data.ecology.day) + '.json'
      reefs[path] = strToU8(JSON.stringify(data))
    }
    const bytes = new Uint8Array(zipSync(reefs, { level: 4 }))
    download(new Blob([bytes], { type: 'application/zip' }), 'Coral-Haven-Aquariums.zip')
  }
  export() {
    download(
      new Blob([this.tank.serialize()], { type: 'application/json' }),
      fileName(this.name, this.tank.eco.day) + '.json'
    )
  }
  async inspect(file: File) {
    this.cancel()
    const id = this.inspection
    try {
      if (file.size > fileLimit) {
        this.note = 'This backup is larger than 16 MB. Your reef is unchanged.'
        return
      }
      const bytes = new Uint8Array(await file.arrayBuffer())
      if (id !== this.inspection) return
      if (bytes[0] === 80 && bytes[1] === 75) {
        this.choices = readBundle(bytes)
        return
      }
      const parsed = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
      if (!isSave(parsed)) throw Error()
      this.pending = parsed
    } catch {
      if (id === this.inspection)
        this.note = 'That file is incomplete or isn’t a Coral Haven backup. Your reef is unchanged.'
    }
  }
  choose(index: number) {
    const data = this.choices[index]
    if (data) this.pending = data
  }
  backToFiles() {
    if (this.pending && this.choices.length) this.pending = null
    else this.cancel()
  }
  reviewPrevious() {
    this.pending = this.before
    this.note = ''
  }
  importFirst() {
    if (!this.vacant || !this.pending || !this.tank.restore(this.pending)) return false
    this.cancel()
    return true
  }
  apply() {
    if (!this.pending) return false
    const old = this.tank.save()
    if (!this.tank.restore(this.pending)) return false
    this.resetClock()
    this.preserve(old)
    this.cancel()
    this.save()
    return true
  }
  cancel() {
    this.inspection++
    this.pending = null
    this.choices = []
    this.note = ''
  }
}

// Render in the click task so WebGL's transient backbuffer is still
// readable. Enlarge with nearest sampling to keep pixel edges clean.
export async function takePhoto(canvas: HTMLCanvasElement, t: Tank, render: () => void, room = false) {
  render()
  const picture = document.createElement('canvas')
  const scale = Math.max(
    1,
    Math.min(
      6,
      Math.floor(3840 / Math.max(canvas.width, canvas.height)),
      Math.ceil(1920 / Math.max(canvas.width, canvas.height))
    )
  )
  // The room uses a fixed pixel grid. Make a full-size background even
  // on an Eco display. Snap rounding error at the two common HD ratios.
  if (room) {
    const landscape = canvas.width >= canvas.height
    const ratio = Math.min(canvas.width, canvas.height) / Math.max(canvas.width, canvas.height)
    const short = Math.abs(ratio - 9 / 16) < 0.002 ? 2160 : Math.round(3840 * ratio)
    picture.width = landscape ? 3840 : short
    picture.height = landscape ? short : 3840
  } else {
    picture.width = canvas.width * scale
    picture.height = canvas.height * scale
  }
  const ctx = picture.getContext('2d', { alpha: false })!
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(canvas, 0, 0, picture.width, picture.height)
  const photo = await new Promise<Blob | null>((done) => picture.toBlob(done, 'image/png'))
  if (!photo) throw new Error('Image unavailable')
  download(photo, fileName(t.aquarium, t.eco.day) + '-' + Math.floor(t.eco.elapsed) + '.png')
}
