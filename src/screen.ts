import { TankWall, arrangement } from './gallery.ts'
import { vessels } from './journey.ts'
import { RoomView } from './roomview.ts'
import type { Tank } from './tank.ts'
import { DeskOverlay } from './desk.ts'
// A display window mirrors only completed aquarium frames, never private
// menus, the file picker or text input. Both windows share a single solver,
// audio context and save writer. There is no external screen capture.
import { MiniBar, displayPoint, miniApi } from './floating.ts'
import type { DisplayKey } from './floating.ts'
export class ReefScreen {
  overlay: DeskOverlay | null = null
  beforeInput = () => false
  private frame: () => HTMLCanvasElement
  private get source() {
    return this.frame()
  }
  private child: Window | null = null
  private sink: CanvasRenderingContext2D | null = null
  private tip: HTMLElement | null = null
  private clear = 0
  private fill = false
  private request = 0
  pending = false
  bar: MiniBar | null = null
  onTreasure = (_id: number) => {}
  onWater = (_u: number, _v: number) => {}
  onSweep = (_u: number, _v: number, _x: number, _y: number) => {}
  private lock?: WakeLockSentinel
  private locking = false
  keepAwake = false
  onChange = () => {}
  onResize = () => {}
  onFrame = (_host: Window) => {}
  onKey = (_name: DisplayKey) => {}
  private tank: Tank
  private room?: RoomView
  private inRoom = false
  private collection?: TankWall
  private spotlight = -1
  private nextView = 0
  private get count() {
    return this.tank.keeper.life?.places.length ?? 0
  }
  get watching() {
    return !!this.collection
  }
  get featuredHome() {
    return this.watching && this.visible && this.spotlight >= 0 && this.spotlight < this.count
      ? this.spotlight
      : undefined
  }
  get roomFrame() {
    return this.inRoom || this.watching ? this.sink?.canvas : undefined
  }
  constructor(frame: () => HTMLCanvasElement, tank: Tank) {
    this.tank = tank
    this.frame = frame
    window.addEventListener('pagehide', () => this.close())
  }
  get open() {
    return !!this.child && !this.child.closed
  }
  get visible() {
    try {
      return this.open && !this.child!.document.hidden
    } catch {
      return false
    }
  }
  get active() {
    return !document.hidden || this.visible
  }
  async float() {
    const api = miniApi()
    if (this.pending || this.open || !api) return false
    const request = ++this.request
    this.pending = true
    try {
      const w = 480,
        h = Math.round((w * this.source.height) / Math.max(1, this.source.width))
      const next = await api.requestWindow({ width: w, height: Math.max(225, Math.min(520, h)) })
      if (request !== this.request || this.open || next.closed) {
        next.close()
        return false
      }
      return this.connect(next, true)
    } catch {
      return false
    } finally {
      this.pending = false
    }
  }
  launch() {
    if (this.pending) return false
    if (this.open) {
      this.child!.focus()
      return true
    }
    const aspect = this.source.width / this.source.height
    const h = Math.min(880, Math.max(320, Math.floor(screen.availHeight * 0.7)), Math.round(1480 / aspect))
    const w = Math.max(330, Math.round(h * aspect))
    const next = window.open('', '_blank', 'popup,width=' + w + ',height=' + h)
    return !!next && this.connect(next, false)
  }
  allTanks() {
    if (!this.count || !this.launch()) return false
    this.switchCollection(true)
    return true
  }
  private switchCollection(on: boolean) {
    this.collection = on && this.count ? new TankWall() : undefined
    this.spotlight = -1
    this.nextView = 0
    this.hint(
      this.watching ? 'Watch all · Click a tank for a closer view · T to tour · E to return' : 'Live aquarium',
      3600
    )
    this.present()
    this.onChange()
  }
  private showTank(id: number, tour = false) {
    if (id >= this.count) return
    this.spotlight = id
    this.nextView = tour ? this.tank.keeper.time + 45 : 0
    this.hint(id < 0 ? 'Watch all tanks' : vessels[id].name + (tour ? ' · Touring' : ' · Click to see all'))
    this.present()
  }
  private connect(next: Window, floating: boolean) {
    try {
      const doc = next.document
      doc.title = floating ? 'Coral Haven · Mini reef' : 'Coral Haven · Display'
      doc.documentElement.lang = 'en'
      const style = doc.createElement('style')
      const fonts = document.querySelector('style')?.textContent?.match(/@font-face\s*\{[^}]+\}/g)
      style.textContent =
        (fonts?.join('') || '') +
        `
        html,body{width:100%;height:100%;margin:0;overflow:hidden;background:#0d1741;user-select:none}
        body.quiet{cursor:none}
        canvas{display:block;touch-action:none;width:100%;height:100%;object-fit:contain;image-rendering:pixelated}
        body.scan:before{content:'';position:fixed;inset:0;z-index:1;pointer-events:none;
          background:repeating-linear-gradient(transparent 0 2px,#09032b1e 2px 3px)}
        #hint{pointer-events:none;position:fixed;bottom:5%;left:50%;transform:translateX(-50%);
          z-index:2;font:400 clamp(18px,2vw,26px)/1 Jersey,monospace;
          background:#23336dfc;color:#fff7dd;width:max-content;max-width:86%;text-align:center;
          padding:11px 14px;border:3px solid #211a4b;box-shadow:inset 0 0 0 2px #6998d5,0 4px #211a4b}
        body.quiet #hint,#hint:empty{display:none}
      `
      doc.head.appendChild(style)
      const canvas = doc.createElement('canvas')
      canvas.setAttribute('aria-label', 'Coral Haven aquarium display')
      const sink = canvas.getContext('2d', { alpha: false })
      if (!sink) throw new Error('Canvas unavailable')
      const tip = doc.createElement('div')
      tip.id = 'hint'
      tip.setAttribute('role', 'status')
      doc.body.replaceChildren(canvas, tip)
      this.overlay = new DeskOverlay(doc)
      this.child = next
      this.tip = tip
      this.sink = sink
      this.fill = false
      if (floating) {
        this.bar = new MiniBar(doc, (key) => {
          if (!this.beforeInput()) this.onKey(key)
          this.startFade(2300)
        })
        this.startFade(2700)
      } else
        this.hint(
          'Move to your other display · Double-click for full screen' +
            (this.count > 1 ? ' · E for all tanks' : ' · T for a tour'),
          5200
        )
      const shortcuts = () =>
        this.hint(
          this.watching
            ? 'Enter · Full screen    E · Live tank    T · Tour    1–6 · Select    H · Hide    C · Photo'
            : 'Enter · Full screen     T · Tour' +
                (this.count > 1 ? '     E · All tanks' : '') +
                '     F · Feed     W · Room     Z · Fit     R · Scene     X · School     C · Photo     M · Sound',
          3100
        )
      if (!floating) next.addEventListener('dblclick', () => void this.full())
      const aim = (x: number, y: number) => {
        if (this.watching) return null
        if (this.inRoom && this.room) {
          const p = this.room.pick(x / next.innerWidth, y / next.innerHeight)
          return p && typeof p === 'object' ? p : null
        }
        return displayPoint(
          x,
          y,
          next.innerWidth,
          next.innerHeight,
          canvas.width / Math.max(canvas.height, 1),
          canvas.style.objectFit === 'cover'
        )
      }
      let drag: { id: number; x: number; y: number; last: ReturnType<typeof aim> } | null = null
      let stirred = false
      canvas.addEventListener('pointerdown', (event) => {
        if (event.button !== 0 || !event.isPrimary) return
        stirred = false
        const { clientX: x, clientY: y } = event
        const point = aim(x, y)
        if (point) {
          drag = { id: event.pointerId, x, y, last: point }
          canvas.setPointerCapture(event.pointerId)
        }
      })
      canvas.addEventListener('pointermove', (event) => {
        if (!drag || drag.id !== event.pointerId) return
        const x = event.clientX,
          y = event.clientY
        if (!stirred && Math.hypot(drag.x - x, drag.y - y) < 6) return
        if (!stirred && this.beforeInput()) {
          drag = null
          stirred = true
          return
        }
        stirred = true
        const q = aim(x, y)
        if (q && drag.last) this.onSweep(drag.last.u, drag.last.v, q.u, q.v)
        drag.last = q
      })
      canvas.addEventListener('lostpointercapture', (event) => {
        if (drag?.id === event.pointerId) {
          drag = null
          this.tank.water.eddy.finish()
        }
      })
      next.addEventListener('click', (event) => {
        if (event.target === canvas && stirred) {
          stirred = false
          return
        }
        if (this.beforeInput()) return
        if (event.target === canvas && this.watching) {
          if (event.detail > 1) return
          if (this.spotlight >= 0) this.showTank(-1)
          else {
            const x = event.clientX,
              y = event.clientY
            const id = arrangement(this.count, next.innerWidth, next.innerHeight).findIndex(
              (r) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h
            )
            if (id >= 0) this.showTank(id)
          }
          return
        }
        if (event.target === canvas && event.detail <= 1) {
          if (this.inRoom && this.room) {
            const p = this.room.pick(event.clientX / next.innerWidth, event.clientY / next.innerHeight)
            if (p === 'cat') this.onKey('cat')
            else if (typeof p === 'number') this.onTreasure(p)
            else if (p) this.onWater(p.u, p.v)
            this.startFade(1700)
            return
          }
          const p = displayPoint(
            event.clientX,
            event.clientY,
            next.innerWidth,
            next.innerHeight,
            canvas.width / Math.max(canvas.height, 1),
            canvas.style.objectFit === 'cover'
          )
          if (p) this.onWater(p.u, p.v)
        }
        if (!floating) shortcuts()
      })
      const reveal = () => {
        doc.body.classList.remove('quiet')
        if (!floating && this.tip && !this.tip.textContent) shortcuts()
        else this.startFade(3000)
      }
      next.addEventListener('pointermove', reveal)
      if (floating) {
        next.addEventListener('pointerenter', reveal)
        next.addEventListener('pointerdown', reveal)
      }
      next.addEventListener(
        'pagehide',
        () => {
          if (this.child === next) this.detach()
        },
        { once: true }
      )
      doc.addEventListener('visibilitychange', () => {
        this.onChange()
        void this.syncLock()
      })
      doc.addEventListener('fullscreenchange', () => {
        void this.syncLock()
        if (doc.fullscreenElement) this.hint('Esc to leave full screen', 1800)
      })
      next.addEventListener('resize', () => this.onResize())
      next.addEventListener('keydown', (event) => {
        if (event.altKey || event.metaKey || event.ctrlKey || event.repeat) return
        if (floating) {
          if (event.key === 'Tab') {
            doc.body.classList.remove('quiet')
            this.startFade(2400)
            return
          }
          if ((event.key === 'Enter' || event.key === ' ') && doc.activeElement?.tagName === 'BUTTON') return
        }
        if (this.beforeInput()) {
          event.preventDefault()
          return
        }
        const key = event.key.toLowerCase()
        if (key === 'e' && this.count) {
          this.switchCollection(!this.watching)
          event.preventDefault()
          return
        }
        if (this.watching && this.count) {
          if (key === 'w') this.switchCollection(false)
          if (/^[1-6]$/.test(key)) {
            this.showTank(this.spotlight === +key - 1 ? -1 : +key - 1)
            return
          }
          if (key === 't' || key === ' ' || key === 'arrowright' || key === 'arrowleft') {
            event.preventDefault()
            const tour = key === 't' || key === ' ' ? !this.nextView : !!this.nextView
            const on = Math.max(0, this.spotlight)
            const id =
              key === 'arrowright'
                ? (on + 1) % this.count
                : key === 'arrowleft'
                  ? (on + this.count - 1) % this.count
                  : on
            this.showTank(id, tour)
            return
          }
          if (['f', 'x', 'r', 'z'].includes(key)) {
            this.hint('Press E to return to your aquarium')
            return
          }
        }
        switch (key) {
          case 'enter':
            if (!floating) void this.full()
            break
          case ' ':
            this.onKey('hold')
            break
          case 'arrowright':
            this.onKey('next')
            break
          case 'x':
            this.onKey('parade')
            break
          case 'r':
            this.onKey('scene')
            break
          case 'w':
            this.onKey('room')
            break
          case 'f':
            this.onKey('feed')
            break
          case 't':
            this.onKey('tour')
            break
          case 'm':
            this.onKey('sound')
            break
          case 'c':
            this.onKey('photo')
            break
          case 'z':
            this.fill = !this.fill
            this.hint(this.fill ? 'Fill display' : 'Fit whole reef')
            break
          case 'h':
          case 'escape':
            doc.body.classList.add('quiet')
            break
          case '?':
            if (floating) this.hint('F · Feed   T · Tour   R · Scene   M · Sound   Z · Fit')
            else shortcuts()
            break
          default:
            return
        }
        if (key !== 'escape') event.preventDefault()
      })
      const draw = () => {
        if (this.child !== next || next.closed) return
        next.requestAnimationFrame(draw)
        if (document.hidden && !doc.hidden) this.onFrame(next)
      }
      next.requestAnimationFrame(draw)
      this.onChange()
      return true
    } catch {
      this.detach()
      next.close()
      return false
    }
  }
  private async full() {
    const doc = this.child?.document
    if (!doc) return
    try {
      if (doc.fullscreenElement) await doc.exitFullscreen()
      else await doc.documentElement.requestFullscreen()
    } catch {
      this.hint('Full screen unavailable · Maximize this window instead')
    }
  }
  private startFade(ms: number) {
    if (!this.child) return
    this.child.clearTimeout(this.clear)
    this.clear = this.child.setTimeout(() => {
      if (!this.open) return
      this.child!.document.body.classList.add('quiet')
      if (this.tip) this.tip.textContent = ''
    }, ms)
  }
  hint(text: string, ms = 2100) {
    if (!this.tip || !this.open) return
    this.child!.document.body.classList.remove('quiet')
    this.tip.textContent = text
    this.startFade(ms)
  }
  private get wantsLock() {
    return this.keepAwake && this.visible && !!this.child?.document.fullscreenElement
  }
  async syncLock() {
    if (!this.wantsLock) {
      await this.lock?.release().catch(() => {})
      this.lock = undefined
      return
    }
    if (this.lock || this.locking) return
    this.locking = true
    try {
      const owner = this.child
      const handle = await owner!.navigator.wakeLock.request('screen')
      if (!this.wantsLock || owner !== this.child) {
        await handle.release()
        return
      }
      this.lock = handle
      handle.addEventListener(
        'release',
        () => {
          if (this.lock === handle) this.lock = undefined
        },
        { once: true }
      )
    } catch {
      this.hint('The browser declined the screen wake lock.')
    } finally {
      this.locking = false
    }
  }
  present() {
    if (!this.child) return
    if (this.child.closed) {
      this.detach()
      return
    }
    if (!this.visible || !this.sink) return
    const dst = this.sink.canvas,
      src = this.source
    const screenRatio = Math.max(1, this.child.innerWidth) / Math.max(1, this.child.innerHeight)
    const body = dst.ownerDocument.body
    const scan = document.body.classList.contains('scan')
    if (body.classList.contains('scan') !== scan) body.classList.toggle('scan', scan)
    if (this.collection && this.count) {
      this.inRoom = false
      if (this.spotlight >= this.count) {
        this.spotlight = -1
        this.nextView = 0
      }
      if (this.nextView && this.nextView <= this.tank.keeper.time) {
        this.spotlight = (this.spotlight + 1) % this.count
        this.nextView = this.tank.keeper.time + 45
      }
      if (dst.style.objectFit !== 'fill') dst.style.objectFit = 'fill'
      this.collection.show(
        this.sink,
        this.tank,
        this.child.innerWidth,
        this.child.innerHeight,
        !body.classList.contains('quiet'),
        this.spotlight
      )
      return
    }
    this.collection = undefined
    this.inRoom = this.tank.eco.prefs.sunroom
    if (this.inRoom) {
      this.room ??= new RoomView()
      if (dst.style.objectFit !== 'fill') dst.style.objectFit = 'fill'
      this.room.show(this.sink, src, this.tank, screenRatio, this.fill)
      return
    }
    if (dst.width !== src.width || dst.height !== src.height) {
      dst.width = src.width
      dst.height = src.height
      this.sink.imageSmoothingEnabled = false
    }
    const match = Math.abs(screenRatio / (src.width / src.height) - 1) < 0.013
    const fit = this.fill || match ? 'cover' : 'contain'
    if (dst.style.objectFit !== fit) dst.style.objectFit = fit
    this.sink.drawImage(src, 0, 0)
  }
  private detach() {
    if (!this.child) return
    if (!this.child.closed) this.child.clearTimeout(this.clear)
    this.overlay = null
    this.bar = null
    this.child = null
    this.sink = null
    this.inRoom = false
    this.room = undefined
    this.collection = undefined
    this.nextView = 0
    this.spotlight = -1
    this.tip = null
    void this.syncLock()
    this.onChange()
  }
  close() {
    this.request++
    const win = this.child
    this.detach()
    if (win && !win.closed) win.close()
  }
}
