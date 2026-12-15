import { decorateDesk, hitTest } from './treasurestand.ts'
import { tableClock } from './tableclock.ts'
import { life, seat, pointInRoom, watching, windowId } from './sunroom.ts'
import type { Coat, Seat, WindowView } from './sunroom.ts'
import { drawRoom } from './casement.ts'
import { Tile } from './pixels.ts'
import type { Tank } from './tank.ts'

// Draw one transparent pixel-art foreground, then present it over the
// live renderer at every frame. The room and tank use different rates.
export type WindowDraft = { coat: Coat; wideRoom: boolean; windowView: WindowView }
export class RoomView {
  private model?: Seat
  private surface = document.createElement('canvas')
  private brush = this.surface.getContext('2d')!
  private room?: Tile
  private combined?: Tile
  private image?: ImageData
  private next = 0
  private pet = -100
  private coat = ''
  private dial = ''
  private placed: ReturnType<typeof decorateDesk> = []
  private decor = ''
  private setting = ''
  pick(u: number, v: number) {
    if (!this.model) return null
    return hitTest(this.placed, u * this.model.width, v * this.model.height) ?? pointInRoom(this.model, u, v)
  }
  show(
    c: CanvasRenderingContext2D,
    source: HTMLCanvasElement,
    t: Tank,
    aspect: number,
    fill = false,
    draft: WindowDraft = t.eco.prefs
  ) {
    const ratio = source.width / source.height
    const setting = [aspect, ratio, fill, draft.wideRoom].join(',')
    if (!this.model || setting !== this.setting) {
      this.setting = setting
      this.model = seat(aspect, ratio, fill, draft.wideRoom)
      const { width: w, height: h } = this.model
      this.combined = new Tile(w, h)
      this.room = new Tile(w, h)
      this.surface.width = w
      this.surface.height = h
      this.image = this.brush.createImageData(w, h)
      this.next = 0
    }
    const s = this.model
    const prefs = t.eco.prefs
    const dial = prefs.position === 'Table' ? prefs.desk : 'Off'
    const o = t.keeper.ornaments
    const decor = [o.left, o.right, o.photo, t.chime.at, t.keeper.season, draft.windowView].join(',')
    if (
      this.decor !== decor ||
      t.frameTime + 1 < this.next ||
      t.frameTime >= this.next ||
      this.pet !== t.kittenPat ||
      this.coat !== draft.coat ||
      this.dial !== dial
    ) {
      this.dial = dial
      this.decor = decor
      const m = life(t, t.kittenPat)
      m.room = windowId(draft.windowView, m.season)
      m.coat = draft.coat
      this.pet = t.kittenPat
      this.coat = m.coat
      const hz = t.eco.prefs.quality === 'Eco' ? 4 : m.rain > 0.1 || m.eyes > 0 ? 10 : 7
      this.next = t.frameTime + 1 / hz - 0.001
      drawRoom(this.room!, this.combined!, s, m, m.eyes > 0 ? watching(t) : 0)
      this.placed = decorateDesk(this.combined!, s, t, m, dial !== 'Off')
      if (dial !== 'Off') tableClock(this.combined!, s, dial, m.night, new Date())
      this.combined!.rgba(this.image!.data)
      this.brush.putImageData(this.image!, 0, 0)
    }
    const output = c.canvas
    const k = t.eco.prefs.quality === 'Eco' ? 1 : 2
    if (output.width !== s.width * k || output.height !== s.height * k) {
      output.width = s.width * k
      output.height = s.height * k
    }
    c.imageSmoothingEnabled = false
    const q = s.water,
      r = s.source
    c.drawImage(
      source,
      r.x * source.width,
      r.y * source.height,
      r.w * source.width,
      r.h * source.height,
      q.x * k,
      q.y * k,
      q.w * k,
      q.h * k
    )
    c.drawImage(this.surface, 0, 0, output.width, output.height)
  }
}
export class RoomOverlay {
  private room?: RoomView
  private target?: CanvasRenderingContext2D
  get image() {
    return this.target && !this.target.canvas.hidden ? this.target.canvas : undefined
  }
  hide() {
    if (this.target && !this.target.canvas.hidden) this.target.canvas.hidden = true
  }
  pick(x: number, y: number) {
    return this.image && this.room?.pick(x / Math.max(1, innerWidth), y / Math.max(1, innerHeight))
  }
  paint(active: boolean, t: Tank, source: HTMLCanvasElement) {
    if (!active || !t.eco.prefs.sunroom) {
      this.hide()
      return
    }
    if (!this.target) {
      const layer = document.createElement('canvas')
      layer.id = 'sunroom'
      layer.ariaHidden = 'true'
      document.querySelector('main')!.before(layer)
      this.target = layer.getContext('2d', { alpha: false })!
      this.room = new RoomView()
    }
    this.target.canvas.hidden = false
    this.room!.show(this.target, source, t, Math.max(1, innerWidth) / Math.max(1, innerHeight))
  }
}
