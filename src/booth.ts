import { touchSurface } from './navigation.ts'
import { Clip, clipFormat } from './clips.ts'
import { Composer } from './frames.ts'
import { newShot, shapes, edges, grid, inset, center, magnify, shift, printScale } from './framing.ts'
import type { Shot } from './framing.ts'
import { motif } from './keepsakes.ts'
import { icon } from './icons.ts'
import { download } from './files.ts'
import { safe } from './cards.ts'
import type { Tank } from './tank.ts'

const control = (id: string, label: string, classes = '', name = '') =>
  `<button type="button" data-booth="${id}" class="game-btn ${classes}" ${name ? 'aria-label="' + name + '"' : ''}>${label}</button>`
function options(list: readonly string[]) {
  return `<div class="booth-options">${list.map((s) => control(s, s, 'film-choice')).join('')}</div>`
}
export function boothPage(t: Tank) {
  const format = clipFormat()
  return `<section class="camera-sheet">
  <div class="viewfinder">
    <div class="shot-stage"><canvas id="shot" width="640" height="360" role="img" aria-label="Aquarium photo preview"></canvas></div>
    <div class="shot-pad">
     ${control('minus', icon('Minus', 17), '', 'Zoom out')}
     ${control('fit', '1.0×', '', 'Reset crop')}
     ${control('plus', icon('Plus', 17), '', 'Zoom in')}
     <i></i>
     ${['left', 'up', 'down', 'right'].map((dir) => control(dir, icon('ArrowLeft', 16), 'pan-' + dir, 'Move view ' + dir)).join('')}
    </div>
    <p class="shot-tip">Drag to frame · Pinch or scroll to zoom</p>
  </div>
  <div class="camera-looks">
   <div class="film-mode"><strong id="shutter">Live</strong>${control('freeze', 'Freeze picture', 'mint')}</div>
   <div class="film-label">Format <small id="print-size"></small></div>
   ${options(shapes)}
   <div class="film-label">Frame</div>
   ${options(edges)}
   <input maxlength="24" type="text" autocomplete="off" id="inscription" aria-label="Frame caption" value="${safe(t.aquarium)}">
   <div class="shot-actions">
    ${control('save', motif('spark') + 'Save PNG', 'gold')}
    ${format ? control('record', 'Record 10s', 'pink') : ''}
   </div>
   <div class="clip-actions" hidden>
     ${control('finish', 'Stop & save', 'pink')}
     ${control('discard', 'Cancel')}
   </div>
   <p class="film-status" role="status" aria-live="polite"></p>
  </div>
 </section>`
}
type Point = { x: number; y: number }
interface Surface {
  readonly frame: HTMLCanvasElement
  render: (dt: number) => void
}

export class Booth {
  private shot: Shot
  private root: HTMLElement
  private display: Surface
  private tank: Tank
  private tell: (msg: string) => void
  private preview: HTMLCanvasElement
  private still = document.createElement('canvas')
  private brush = new Composer()
  private frozen = false
  private next = 0
  private clip?: Clip
  private lastTick = -1
  private ended = false
  constructor(box: HTMLElement, display: Surface, t: Tank, tell: (msg: string) => void) {
    this.tank = t
    this.display = display
    this.tell = tell
    this.root = box.querySelector<HTMLElement>('.camera-sheet')!
    this.preview = this.find<HTMLCanvasElement>('#shot')
    display.render(0)
    this.shot = newShot(t.aquarium, t.eco.day, display.frame.width, display.frame.height)
    this.sample()
    this.gestures()
    this.find<HTMLInputElement>('#inscription').addEventListener('input', (event) => {
      this.shot.caption = (event.target as HTMLInputElement).value
      this.paint()
    })
    this.refresh()
  }
  snapshot(caption: string) {
    this.shot.shape = 'Screen'
    this.shot.edge = 'Picnic'
    this.shot.caption =
      caption.length <= 24 ? caption : caption.slice(0, 22).replace(/[\ud800-\udbff]$/, '') + '…'
    this.frozen = true
    this.refresh('Picture frozen. Change the frame or caption, then save.')
  }
  private find<E extends HTMLElement = HTMLElement>(selector: string) {
    return this.root.querySelector<E>(selector)!
  }
  private sample() {
    const source = this.display.frame,
      s = this.shot
    // Save a tiny native pixel frame in the same task as the WebGL draw.
    // A later click may arrive after the driver discards its drawing buffer.
    if (source.width !== this.still.width || source.height !== this.still.height) {
      s.width = this.still.width = source.width
      s.height = this.still.height = source.height
      this.dimensions()
    }
    s.day = this.tank.eco.day
    this.still.getContext('2d', { alpha: false })!.drawImage(source, 0, 0)
  }
  private dimensions() {
    const { w, h } = grid(this.shot),
      k = printScale(this.shot)
    this.find('#print-size').textContent = w * k + ' × ' + h * k
    this.preview.style.aspectRatio = w + ' / ' + h
    this.root.style.setProperty('--frame-ratio', String(w / h))
  }
  private paint() {
    if (this.ended) return
    this.brush.paint(this.preview, this.still, this.shot, 2)
    const value = this.shot.zoom.toFixed(1) + '×'
    const reset = this.find('[data-booth=fit]')
    if (reset.textContent !== value) reset.textContent = value
  }
  private get help() {
    if (!clipFormat()) return 'This browser can save still pictures.'
    return 'Clips save 10 seconds of live reef without sound.'
  }
  private refresh(msg = '') {
    if (this.ended) return
    const recording = !!this.clip
    for (const b of this.root.querySelectorAll<HTMLButtonElement>('[data-booth]')) {
      const id = b.dataset.booth!
      if (b.classList.contains('film-choice'))
        b.setAttribute('aria-pressed', String(id === this.shot.shape || id === this.shot.edge))
      b.disabled = recording && id !== 'finish' && id !== 'discard'
    }
    const input = this.find<HTMLInputElement>('#inscription')
    input.disabled = recording || this.shot.edge === 'Clean'
    input.placeholder = this.shot.edge === 'Clean' ? 'Add a frame for a caption' : 'Add a caption'
    input.value = this.shot.edge === 'Clean' ? '' : this.shot.caption
    this.find('[data-booth=freeze]').textContent = this.frozen ? 'Return to live' : 'Freeze picture'
    this.find('#shutter').textContent = recording ? 'Recording' : this.frozen ? 'Frozen' : 'Live'
    this.find('.clip-actions').hidden = !recording
    this.find('.shot-actions').hidden = recording
    this.root.classList.toggle('on-air', recording)
    this.root.classList.toggle('frozen', this.frozen)
    this.dimensions()
    this.paint()
    this.message(msg || this.help)
  }
  private message(msg: string) {
    if (this.ended) {
      this.tell(msg)
      return
    }
    this.find('.film-status').textContent = msg
  }
  press(action: string) {
    if (this.clip) {
      if (action === 'finish' || action === 'discard') this.clip.finish(action === 'finish')
      return
    }
    const s = this.shot
    const shape = shapes.find((f) => f === action)
    const edge = edges.find((f) => f === action)
    if (shape) s.shape = shape
    if (edge) s.edge = edge
    if (shape || edge) {
      this.refresh()
      return
    }
    switch (action) {
      case 'freeze':
        this.frozen = !this.frozen
        this.refresh()
        return
      case 'fit':
        center(s)
        break
      case 'minus':
        magnify(s, 0.8)
        break
      case 'plus':
        magnify(s, 1.25)
        break
      case 'left':
        shift(s, 0.08, 0)
        break
      case 'right':
        shift(s, -0.08, 0)
        break
      case 'up':
        shift(s, 0, 0.08)
        break
      case 'down':
        shift(s, 0, -0.08)
        break
      case 'save':
        void this.save()
        return
      case 'record':
        this.record()
        return
    }
    this.paint()
  }
  private filename() {
    return (
      'Coral-Haven-' +
      this.shot.edge +
      '-' +
      this.shot.shape +
      '-Day-' +
      this.shot.day +
      '-' +
      Math.floor(this.tank.eco.elapsed)
    )
  }
  private async save() {
    const canvas = document.createElement('canvas')
    const name = this.filename()
    try {
      // Use the last displayed frame so a passing fish stays in the shot.
      new Composer().paint(canvas, this.still, this.shot, printScale(this.shot))
      const file = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'))
      if (!file) throw Error()
      download(file, name + '.png')
      this.message('Photo ready · ' + canvas.width + ' × ' + canvas.height + ' PNG')
    } catch {
      this.message('The photo could not be saved.')
    } finally {
      canvas.width = canvas.height = 0
    }
  }
  private record() {
    const format = clipFormat()
    if (!format) return
    this.frozen = false
    this.lastTick = -1
    const clip = (this.clip = new Clip()),
      name = this.filename()
    this.refresh('Closing early saves the clip so far.')
    const brush = new Composer()
    this.shot.screenRatio = this.shot.width / this.shot.height
    this.drawClip = () => brush.paint(clip.output, this.still, this.shot, 4)
    this.drawClip()
    clip.start(10, format, (file, error) => {
      this.shot.screenRatio = undefined
      this.clip = undefined
      this.drawClip = undefined
      const type = file?.type.includes('mp4') ? 'mp4' : 'webm'
      if (file) download(file, name + '.' + type)
      const message = file
        ? 'Clip ready · ' + type.toUpperCase()
        : error
          ? 'Could not record. You can still save a PNG.'
          : 'Recording canceled.'
      if (this.ended) this.tell(message)
      else this.refresh(message)
    })
  }
  private drawClip?: () => void
  tick(now: number) {
    if (this.ended || this.frozen || now < this.next) return
    this.next = now + 1000 / 36
    this.sample()
    this.paint()
    if (!this.clip) return
    this.drawClip?.()
    const tick = Math.ceil(this.clip.left)
    if (tick !== this.lastTick) {
      this.find('#shutter').textContent = 'Rec · ' + tick + 's'
      this.lastTick = tick
    }
  }
  close() {
    this.ended = true
    this.clip?.finish(true)
    this.still.width = this.still.height = 0
  }
  private gestures() {
    const canvas = this.preview,
      pressed = new Map<number, Point>(),
      s = this.shot
    const at = (x: number, y: number) => {
      const r = canvas.getBoundingClientRect(),
        b = inset(s),
        { w, h } = grid(s)
      return { x: (((x - r.x) * w) / r.width - b.x) / b.w, y: (((y - r.y) * h) / r.height - b.y) / b.h }
    }
    const span = () => {
      const [a, b] = Array.from(pressed.values())
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }
    }
    touchSurface(canvas)
    canvas.addEventListener('pointerdown', (e) => {
      if (this.clip || pressed.size >= 2 || e.button !== 0) return
      pressed.set(e.pointerId, { x: e.clientX, y: e.clientY })
      canvas.setPointerCapture(e.pointerId)
    })
    canvas.addEventListener('pointermove', (e) => {
      const old = pressed.get(e.pointerId)
      if (!old || this.clip) return
      const before = pressed.size > 1 ? span() : null
      const next = { x: e.clientX, y: e.clientY }
      pressed.set(e.pointerId, next)
      const a = before ?? old,
        b = before ? span() : next
      const from = at(a.x, a.y),
        to = at(b.x, b.y)
      if (before && before.d > 1) magnify(s, span().d / before.d, from.x, from.y)
      shift(s, to.x - from.x, to.y - from.y)
      this.paint()
    })
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
      canvas.addEventListener(type, (e) => pressed.delete(e.pointerId))
    canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault()
        if (this.clip) return
        const { x, y } = at(e.clientX, e.clientY)
        magnify(s, Math.exp(Math.max(-0.4, Math.min(0.4, -e.deltaY * (e.deltaMode ? 0.043 : 0.0024)))), x, y)
        this.paint()
      },
      { passive: false }
    )
  }
}
