import { resumeLife } from './whileaway.ts'
import { ShelfWriter, decodeReef } from './storage.ts'
import { Tank } from './tank.ts'
import { cleanName } from './genetics.ts'
import { isSave, olderKey, saveKey, safetyKey, undoKey } from './saves.ts'
import type { Save, Legacy } from './saves.ts'
import lantern from '../assets/lantern.json' with { type: 'json' }

import willow from '../assets/pond.json' with { type: 'json' }

// Slots use stable indices. A new edition must not move an older save.
export const aquariumNames = [
  'Sunny Reef',
  'Pebble Bay',
  'Petal Pool',
  'Lantern Cove',
  'Willow Pond',
  'Starry Brook'
]
export const sampleIndex = 3,
  pondIndex = 4
const furnished = (id: number) => id === sampleIndex || id === pondIndex
function sampleRequest() {
  switch (location.hash) {
    case '#lantern':
    case '#lantern-watch':
      return sampleIndex
    case '#pond':
    case '#pond-watch':
      return pondIndex
    default:
      return null
  }
}
const lastKey = 'coral-haven-aquarium-v2'
export function slotKey(key: string, slot: number) {
  return key + (slot ? '-' + (slot + 1) : '')
}
function validSlot(slot: number) {
  return Number.isInteger(slot) && slot >= 0 && slot < aquariumNames.length
}
type Snapshot = Save | Legacy
type FileState = { data: Snapshot; raw: string }
type Stored = {
  file: FileState | null
  primary: string | null
  backup: boolean
  undo: Snapshot | null
}
function get(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function read(raw: string | null): FileState | null {
  if (!raw) return null
  try {
    const data = decodeReef(raw)
    if (isSave(data)) return { data, raw }
  } catch {
    /* A corrupt autosave must not stop recovery. */
  }
  return null
}
export type Founder = { kind: number; focus: number; name: string }
function starter(slot: number, choice?: Founder) {
  const t = new Tank()
  t.keeper.seed = crypto.getRandomValues(new Uint32Array(1))[0]
  t.eco.prefs.reducedFlash = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (choice) t.establish(choice.kind, choice.focus, choice.name)
  t.aquarium = aquariumNames[slot]
  return t.save()
}
export type OpenMode = 'open' | 'fresh' | 'copy' | 'sample'
export type AquariumEntry = {
  id: number
  current: boolean
  data: Snapshot | null
  sample: boolean
  broken: boolean
  temporary: boolean
}
function sampleData(id: number) {
  const data = id === sampleIndex ? lantern : id === pondIndex ? willow : null
  if (isSave(data)) return structuredClone(data)
  return null
}

// Each slot has its own primary, automatic recovery and undo history. The
// original three keys stay unchanged so older players keep their first tank.
export class Aquariums {
  protected tank: Tank
  vacant = false
  private writer = new ShelfWriter()
  private active = 0
  private previous: string | null = null
  private previousSafe = false
  private protect = false
  private paused = false
  private latest = 0
  private temporary = new Map<number, Stored>()
  protected before: Snapshot | null = null
  note = ''
  get slot() {
    return this.active
  }
  get conflict() {
    return this.paused
  }
  private key(key: string) {
    return slotKey(key, this.active)
  }
  constructor(tank: Tank) {
    this.tank = tank
    const requested = sampleRequest() ?? Number(get(lastKey))
    let index = validSlot(requested) ? requested : 0
    let stored = this.load(index)
    // A bookmark may request the progression game from a shelf that
    // already contains older, fully populated aquariums. Prefer a saved
    // journey, then a vacant slot. A broken or furnished slot is never free.
    let picked = false
    if (location.hash === '#start') {
      const order = [index, ...aquariumNames.map((_, id) => id).filter((id) => id !== index)]
      const options = order.map((id) => ({ id, slot: this.load(id) }))
      const target =
        options.find(({ slot }) => slot.file?.data.version === 2 && slot.file.data.keeper.journey) ??
        options.find(({ id, slot }) => !slot.file && slot.primary === null && !furnished(id))
      if (target) {
        index = target.id
        stored = target.slot
        picked = true
      }
    }
    // Opening the ambient shortcuts first must not start a campaign,
    // nor should a demonstration take over the most recent choice.
    if (location.hash === '#room' && !stored.file && stored.primary === null && !furnished(index)) {
      const demo = this.load(pondIndex)
      if (demo.file || demo.primary === null) {
        index = pondIndex
        stored = demo
      }
    }
    if (!stored.file && furnished(index) && stored.primary === null) {
      const data = sampleData(index)
      if (data) stored.file = { data, raw: JSON.stringify(data) }
    }
    if (!stored.file && index !== 0 && !picked) {
      index = 0
      stored = this.load(0)
    }
    // If both copies of slot one failed validation, never write the
    // default aquarium over the unreadable data. Prefer another saved
    // reef, then a vacant slot. A completely unreadable shelf is still
    // usable for the session with a manual backup.
    const damaged = stored.primary !== null && !stored.file
    if (damaged) {
      const rest = aquariumNames.slice(1).map((_, i) => ({ id: i + 1, value: this.load(i + 1) }))
      const alternative =
        rest.find((r) => r.value.file) ?? rest.find((r) => r.value.primary === null && !furnished(r.id))
      if (alternative) {
        index = alternative.id
        stored = alternative.value
      }
    }
    if (stored.file) tank.restore(stored.file.data)
    else if (!damaged && stored.primary === null && !['#classic', '#pair'].includes(location.hash)) {
      this.vacant = true
      tank.aquarium = aquariumNames[index]
    }
    this.enter(index, stored)
    if (location.hash === '#start') {
      if (!tank.keeper.journey) this.note = 'All save slots are occupied. Your current aquarium is safe.'
      else
        try {
          localStorage.setItem(lastKey, String(index))
        } catch {
          /* Session only. */
        }
    }
    if (damaged) this.note = 'Couldn’t read your home reef. The original data is still in this browser.'
    window.addEventListener('storage', (event) => {
      if (event.key !== null && event.key !== this.key(saveKey)) return
      // A queued event from before a switch is harmless if the primary
      // still matches the exact value we read when entering this tank.
      try {
        this.checkWriter()
      } catch {
        document.body.dataset.storage = 'session'
      }
    })
    this.save()
  }
  // Nothing is written to a vacant slot until a first fish has been
  // released, or the keeper has chosen a valid local backup.
  firstSave() {
    if (!this.vacant) return
    this.vacant = false
    this.resetClock()
    this.save()
  }
  private load(id: number, undo = true): Stored {
    const temp = this.temporary.get(id)
    if (temp) return temp
    const primary = get(slotKey(saveKey, id)),
      file = read(primary)
    const backup = file ? null : read(get(slotKey(safetyKey, id)))
    return {
      primary,
      file: file ?? backup ?? (id === 0 ? read(get(olderKey)) : null),
      backup: !!backup,
      undo: undo ? (read(get(slotKey(undoKey, id)))?.data ?? null) : null
    }
  }
  private enter(id: number, stored: Stored) {
    this.active = id
    this.previous = stored.primary
    this.previousSafe = !!stored.file && stored.file.raw === stored.primary
    this.protect = stored.primary !== null && !stored.file
    this.paused = false
    this.latest = 0
    this.before = stored.undo
    const life = this.tank.keeper.life
    if (life) {
      if (this.previousSafe || this.temporary.has(id)) resumeLife(this.tank, Date.now())
      else life.last = Date.now()
    }
    this.note = stored.backup ? 'Recovered your reef from the previous autosave.' : ''
    document.body.dataset.storage = this.temporary.has(id) ? 'session' : 'saved'
  }
  entries(): AquariumEntry[] {
    return aquariumNames.map((_, id) => {
      const current = id === this.slot
      const file = current ? null : this.load(id, false)
      const broken = !!file?.primary && !file.file
      const sample = !current && furnished(id) && !file?.file && !broken
      const data = current ? this.tank.save() : sample ? sampleData(id) : (file?.file?.data ?? null)
      return { id, current, broken, sample, data, temporary: this.temporary.has(id) }
    })
  }
  rename(text: string) {
    const name = cleanName(text)
    if (!name) return false
    this.tank.aquarium = name
    this.save()
    return true
  }
  get name() {
    return this.tank.aquarium
  }
  get freeSlot() {
    return aquariumNames.findIndex((_, id) => {
      if (id === this.active || furnished(id)) return false
      const s = this.load(id, false)
      return !s.file && !s.primary
    })
  }
  switchTo(id: number, mode: OpenMode | 'import', incoming?: Snapshot, choice?: Founder) {
    if (!validSlot(id) || this.slot === id) return false
    this.save()
    if (this.paused) return false
    // Re-read at the time of the click. A different tab could have just
    // created this tank since the selection screen was painted.
    const stored = this.load(id)
    let next: Snapshot | null = null
    if (mode === 'open') {
      next = stored.file?.data ?? null
    } else if (!stored.file && !stored.primary) {
      if (furnished(id)) {
        if (mode === 'sample') next = sampleData(id)
      } else if (mode === 'import' && incoming) {
        next = incoming
      } else if (mode === 'copy' || mode === 'fresh') {
        next = mode === 'copy' ? this.tank.save() : starter(id, choice)
        next.aquarium = aquariumNames[id]
      }
    }
    if (!next || !this.tank.restore(next)) return false
    this.enter(id, stored)
    this.save()
    try {
      localStorage.setItem(lastKey, String(id))
    } catch {
      /* Session slots work with storage blocked. */
    }
    if (sampleRequest() !== null || location.hash === '#start' || location.hash === '#classic') {
      const nextHash = location.hash.endsWith('-watch') ? '#watch' : ''
      try {
        history.replaceState(history.state, '', location.href.split('#')[0] + nextHash)
      } catch {
        /* Optional in embedded players. */
      }
    }
    return true
  }
  protected preserve(data: Snapshot) {
    this.before = data
    try {
      if (this.checkWriter())
        localStorage.setItem(
          this.key(undoKey),
          data.version === 2 ? new ShelfWriter().encode(data) : JSON.stringify(data)
        )
    } catch {
      /* The undo stays in memory. */
    }
    this.latest = 0
  }
  private checkWriter() {
    if (localStorage.getItem(this.key(saveKey)) !== this.previous) {
      this.paused = true
      document.body.dataset.storage = 'another'
    }
    return !this.paused
  }
  get status() {
    if (this.paused)
      return 'Another window is saving this reef. Download a copy here or reload to open its latest save.'
    if (document.body.dataset.storage === 'session')
      return 'Browser storage is unavailable. Download a backup before closing this tab.'
    return 'Your reef saves in this browser every 15 seconds and after actions.'
  }
  // Called by the one active display clock, even in a separate window.
  frame(now: number, dt = 0) {
    const l = this.tank.keeper.life
    // Ordinary frames (including a brief resize or slow CPU) run the
    // simulation. Longer interruptions take the offline path exactly once.
    const normal = Math.min(0.35, dt)
    if (!l || this.paused) return normal
    if (now - l.last >= 2000) {
      try {
        if (!this.checkWriter()) return normal
      } catch {
        /* session-only */
      }
      if (resumeLife(this.tank, now, true)) {
        this.save()
        return 0
      }
      return normal
    }
    if (now > l.last) l.last = now
    return dt < 2 ? dt : normal
  }
  resetClock() {
    const l = this.tank.keeper.life
    if (l) l.last = Date.now()
  }
  save() {
    if (this.paused || this.vacant) return
    try {
      if (this.protect) throw Error('Damaged primary')
      if (!this.checkWriter()) return
      const raw = this.tank.serialize(this.writer)
      if (this.previous !== raw) {
        localStorage.setItem(this.key(saveKey), raw)
        const was = this.previous
        this.previous = raw
        if (was && this.previousSafe && (performance.now() - this.latest >= 14000 || !this.latest)) {
          this.latest = performance.now()
          try {
            localStorage.setItem(this.key(safetyKey), was)
          } catch {
            /* The primary save is already safe. */
          }
        }
        this.previousSafe = true
      }
      this.temporary.delete(this.active)
      document.body.dataset.storage = 'saved'
    } catch {
      const data = this.tank.save()
      this.temporary.set(this.active, {
        file: { data, raw: '' },
        primary: this.previous,
        backup: false,
        undo: this.before
      })
      document.body.dataset.storage = 'session'
    }
  }
}
