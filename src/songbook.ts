import { remember } from './milestones.ts'
import { icon } from './icons.ts'
import { motif } from './keepsakes.ts'
import { nameOf, portrait } from './cards.ts'
import { genes, word } from './genetics.ts'
import { songFor, bornSong, rowNames, pitches, tempos, voices } from './lullaby.ts'
import type { Lullaby } from './lullaby.ts'
import { renderLullaby } from './tunefile.ts'
import { download } from './files.ts'
import type { Tank } from './tank.ts'

const button = (action: string, inner: string, style = '', id = 0, name = '') => `<button type="button"
 class="game-btn ${style}" data-tone="${action}" data-num="${id}" ${name ? 'aria-label="' + name + '"' : ''}>${inner}</button>`
const direction = (a: string, desc: string) => button(a, icon('ChevronRight', 20), 'singer-arrow', 0, desc)
const group = (a: string, list: readonly (string | number)[], tag: string) =>
  `<div class="sound-set"><strong>${tag}</strong>${list.map((n, i) => button(a, String(n), '', i)).join('')}</div>`
export function musicPage() {
  const names = rowNames.slice(1).reverse()
  const clef = `<div class="clef">${names.map((it) => `<b>${it}</b>`).join('')}</div>`
  const slots = Array.from(
    { length: 16 },
    (_, i) => `<button class="note-strip" data-tone="step" data-num="${i}" type="button">
  ${names.map((key, n) => `<i data-row="${8 - n}" title="${key}"></i>`).join('')}</button>`
  )
  return `<section class="music-paper">
   <div class="melody-top">
    <div class="singer">
      ${direction('before', 'Previous fish')}
      <div class="solo" aria-live="polite"></div>
      ${direction('after', 'Next fish')}
    </div>
    <div class="song-actions">
     ${button('listen', motif('notes') + '<span>Play song</span>', 'mint')}
     ${button('save', 'Save WAV', 'gold')}
    </div>
   </div>
   <div class="music-lines">
    ${button('part', 'Opening · Visible', '', 0)}
    ${button('part', 'Reply · Hidden', '', 1)}
   </div>
   <div class="roll" role="group" aria-label="Set a note or a rest. Use up and down to change pitch.">
    ${[0, 8].map((at) => `<div class="measure">${clef}${slots.slice(at, at + 8).join('')}</div>`).join('')}
   </div>
   <div class="sound-options">${group('voice', voices, 'Voice')}${group('speed', tempos, 'BPM')}</div>
   <p class="tip-tune">Tap to place a note. Tap again for a rest. Edits never change genes.</p>
   <div class="music-tools">
    ${button('undo', 'Undo')}
    ${button('clear', 'Clear phrase')}
    ${button('reset', motif('dna') + 'Reset to genes')}
   </div>
   <p class="tune-status" role="status"></p>
   <div class="song-story">
    <strong class="cue-heading"></strong>
    <p class="song-genes"></p>
    <div class="listen-kin"></div>
   </div>
 </section>`
}

type Controls = {
  start: () => void
  pluck: (pitch: number) => void
  changed: () => void
}
export class SongEditor {
  private root: HTMLElement
  private t: Tank
  private controller: Controls
  private id: number
  private source: number
  private side: 0 | 1 = 0
  private backups = new Map<number, (Lullaby | undefined)[]>()
  private last = -1
  private heard = false
  private busy = false
  private strips: HTMLButtonElement[]
  private find<T extends HTMLElement = HTMLElement>(query: string) {
    return this.root.querySelector<T>(query)!
  }
  constructor(box: HTMLElement, t: Tank, id: number, controller: Controls) {
    this.root = box.querySelector<HTMLElement>('.music-paper')!
    this.t = t
    this.id = id
    this.source = id
    this.controller = controller
    this.strips = Array.from(this.root.querySelectorAll<HTMLButtonElement>('.note-strip'))
    this.sync()
  }
  private get fish() {
    return this.t.roster[this.id]
  }
  private get song() {
    return songFor(this.fish)
  }
  private get pref() {
    return this.t.eco.prefs
  }
  private get selected() {
    return this.pref.music === 'Fish' && this.pref.singer === this.id
  }
  private get listening() {
    return this.selected && this.pref.sound && this.pref.melody > 0 && this.pref.volume > 0
  }
  private get history() {
    if (!this.backups.has(this.id)) this.backups.set(this.id, [])
    return this.backups.get(this.id)!
  }
  private info(text: string) {
    this.find('.tune-status').textContent = text
  }
  private activate(group: string, value: number) {
    for (const b of this.root.querySelectorAll<HTMLButtonElement>('[data-tone=' + group + ']'))
      b.setAttribute('aria-pressed', String(Number(b.dataset.num) === value))
  }
  private toggle() {
    this.heard = this.listening
    const b = this.find('[data-tone=listen]')
    b.setAttribute('aria-pressed', String(this.heard))
    b.querySelector('span')!.textContent = this.heard ? 'Stop song' : 'Play song'
    this.root.classList.toggle('playing', this.heard)
  }
  private profile() {
    const f = this.fish,
      g = f.profile.genes
    const [a, b, c, d, e] = genes.map((key) => word(key, g[key][this.side], f.kind))
    this.find('.solo').innerHTML = `${portrait(f)}<div><h3>${nameOf(f)}</h3>
    <small>Gen ${f.profile.generation} · <span class="sheet-name"></span></small></div>`
    this.find('.cue-heading').textContent = this.side
      ? 'Hidden cards shape the reply'
      : 'Visible cards shape the opening'
    this.find('.song-genes').textContent =
      `${a} notes · ${b} rhythm · ${c} ending · ${d} accents · ${g.glow[this.side] ? e + ' chime' : 'No chime'}`
    const parents: number[] = f.profile.parents ?? []
    const links = parents.map((id) => button('relative', 'Parent · ' + nameOf(this.t.roster[id]), '', id))
    if (f.id !== this.source && !parents.includes(this.source))
      links.push(button('relative', 'Back to ' + nameOf(this.t.roster[this.source]), 'mint', this.source))
    else if (f.id === this.source) {
      const baby = this.t.roster
        .slice()
        .reverse()
        .find((r) => r.profile.parents?.includes(f.id))
      if (baby) links.push(button('relative', 'Child · ' + nameOf(baby), '', baby.id))
    }
    this.find('.listen-kin').innerHTML = links.join('')
  }
  private sync(full = true) {
    const score = this.song
    if (full) {
      this.profile()
      this.activate('part', this.side)
      this.toggle()
    }
    this.activate('voice', score.voice)
    this.activate(
      'speed',
      tempos.findIndex((n) => n === score.tempo)
    )
    this.find('.sheet-name').textContent = this.fish.profile.song ? 'Edited' : 'Inherited'
    this.find<HTMLButtonElement>('[data-tone=undo]').disabled = !this.history.length
    this.find<HTMLButtonElement>('[data-tone=reset]').disabled = !this.fish.profile.song
    const phrase = score.line.slice(16 * this.side, 16 * (this.side + 1))
    this.find<HTMLButtonElement>('[data-tone=clear]').disabled = !Number(phrase)
    for (const [i, b] of this.strips.entries()) {
      const note = +phrase[i]
      b.setAttribute('aria-label', 'Step ' + (i + 1) + ' · ' + rowNames[note])
      b.querySelector('.key-on')?.classList.remove('key-on')
      if (note) b.children[8 - note].classList.add('key-on')
    }
    this.tick(this.last)
  }
  private edit(score: Lullaby) {
    const p = this.fish.profile,
      genetic = bornSong(this.fish.kind, p.genes)
    const same = (a: Lullaby, b: Lullaby) => a.line === b.line && a.voice === b.voice && a.tempo === b.tempo
    if (same(score, this.song)) return
    this.history.push(p.song)
    if (this.history.length > 48) this.history.shift()
    if (same(score, genetic)) delete p.song
    else {
      p.song = score
      remember(this.t, this.fish, 'song')
    }
    this.saved()
  }
  private saved() {
    this.t.keeper.version++
    this.controller.changed()
    this.sync(false)
  }
  private choose(id: number) {
    const playing = this.selected
    this.id = id
    if (playing) {
      this.pref.singer = id
      this.controller.changed()
    }
    this.tick(-1)
    this.sync()
  }
  private set(i: number, next: number) {
    const score = this.song,
      at = this.side * 16 + i
    this.edit({ ...score, line: score.line.slice(0, at) + next + score.line.slice(at + 1) })
    if (next && this.pref.sound) this.controller.pluck(pitches[next])
  }
  arrows(key: string, b: HTMLButtonElement) {
    const i = Number(b.dataset.num)
    if (key === 'arrowup' || key === 'arrowdown') {
      this.set(i, (+this.song.line[i + 16 * this.side] + (key === 'arrowup' ? 1 : 8)) % 9)
    } else this.strips[(i + (key === 'arrowright' ? 1 : 15)) % 16].focus()
  }
  private async save() {
    if (this.busy) return
    const name = this.fish.profile.name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '')
    const file = 'Coral-Haven-Song-' + (this.id + 1) + (name ? '-' + name : '') + '.wav'
    this.busy = true
    const b = this.find<HTMLButtonElement>('[data-tone=save]')
    b.disabled = true
    this.info('Making a stereo recording of two loops…')
    try {
      const audio = await renderLullaby(this.song)
      download(audio, file)
      this.info('WAV ready · ' + file)
    } catch {
      this.info('This browser couldn’t render the song. Try a recent desktop browser.')
    } finally {
      this.busy = false
      b.disabled = false
    }
  }
  press(b: HTMLButtonElement, e: MouseEvent) {
    const n = Number(b.dataset.num),
      song = this.song
    if (!this.busy) this.info('')
    switch (b.dataset.tone) {
      case 'listen': {
        if (this.listening) this.pref.music = 'Off'
        else {
          this.pref.singer = this.id
          this.pref.music = 'Fish'
          this.pref.melody ||= 0.7
          this.controller.start()
        }
        this.controller.changed()
        this.toggle()
        break
      }
      case 'save':
        void this.save()
        break
      case 'before':
        this.choose((this.id + this.t.roster.length - 1) % this.t.roster.length)
        break
      case 'after':
        this.choose((this.id + 1) % this.t.roster.length)
        break
      case 'relative':
        this.choose(n)
        break
      case 'voice':
        this.edit({ ...song, voice: n })
        break
      case 'speed':
        this.edit({ ...song, tempo: tempos[n] })
        break
      case 'part':
        this.side = n ? 1 : 0
        this.sync()
        break
      case 'step': {
        const old = +song.line[this.side * 16 + n]
        if (e.detail === 0) this.set(n, (old + 1) % 9)
        else {
          const rect = b.getBoundingClientRect()
          const note =
            Number((e.target as HTMLElement).dataset.row) ||
            Math.max(1, Math.min(8, 8 - Math.floor(((e.clientY - rect.top) * 8) / rect.height)))
          this.set(n, old === note ? 0 : note)
        }
        break
      }
      case 'undo': {
        if (!this.history.length) return
        const previous = this.history.pop()
        if (previous) this.fish.profile.song = previous
        else delete this.fish.profile.song
        this.saved()
        break
      }
      case 'reset':
        this.edit(bornSong(this.fish.kind, this.fish.profile.genes))
        break
      case 'clear': {
        const rest = '0'.repeat(16)
        this.edit({ ...song, line: this.side ? song.line.slice(0, 16) + rest : rest + song.line.slice(16) })
        break
      }
    }
  }
  tick(cursor: number) {
    if (this.heard !== this.listening) this.toggle()
    const next = this.heard ? cursor : -1
    const page = next < 0 ? -1 : next >= 16 ? 1 : 0
    const view = this.side === page ? next % 16 : -1
    if (next === this.last && this.root.dataset.side === String(this.side)) return
    this.root.dataset.side = String(this.side)
    this.last = next
    for (const [i, slot] of this.strips.entries()) slot.classList.toggle('on-beat', i === view)
    this.root
      .querySelectorAll('[data-tone=part]')
      .forEach((part, i) => part.classList.toggle('sounding', i === page))
  }
}
