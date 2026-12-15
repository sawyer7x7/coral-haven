import { cameraFee, frameInfo, photograph, takePhoto, type Exposure } from './study.ts'
import { Bank, animalLocation } from './waterside.ts'
import { animalAt, settled, sites, sizeText } from './shallows.ts'
import { artHeight } from './coastline.ts'
import { vessels } from './journey.ts'
import { icon } from './icons.ts'
import { btn } from './cards.ts'
import { download } from './files.ts'
import { clamp } from './math.ts'
import type { Tank } from './tank.ts'

export type FieldView = { id: number; print?: boolean; earned?: number; complete?: boolean }
const pad = (n: number) => String(n).padStart(2, '0')
const hints = [
  'Look in the grass on the left',
  'Look just left of the shell bank',
  'Look among the lights on the right',
  'Look just below the surface'
]
export function finderPage(t: Tank, v: FieldView) {
  const i = v.id,
    h = i >> 2,
    site = i % 4,
    p = t.keeper.life!.places[h],
    a = animalAt(i)
  const shot = photograph(p, site)
  if (v.print && shot) {
    const note = v.complete
      ? 'A heron has settled on the pier.'
      : v.earned
        ? 'New entry in your wildlife journal.'
        : 'This photograph is saved in your wildlife journal.'
    return `<div class="negative">
      <canvas width="1440" height="1080" class="field-print" data-photo="${i}" aria-label="${a.name} at ${vessels[h].name}"></canvas>
      <p>${v.earned ? '<b>+' + v.earned + ' shells</b> · ' : ''}${note}</p>
      <div class="btn-row">${btn('back', 'Journal', '', 'game-btn')}
        ${btn('look-for', 'Take another', i, 'game-btn mint')}
        ${btn('film-save', icon('Camera', 17) + ' Save print', i, 'game-btn gold')}</div>
    </div>`
  }
  return `<div class="all-glass field-camera" data-request="${i}">
    <button type="button" class="lens" data-act="film" aria-label="Aim with the arrow keys. Press space to photograph wildlife.">
      <canvas aria-hidden="true"></canvas>
      <span class="finder-edges"></span>
      <span class="finder-aim" aria-hidden="true"><i></i><i></i><i></i><i></i><b></b></span>
    </button>
    <div class="finder-stats">${icon('Camera', 20)} ${vessels[h].name} <i></i> ${p.album?.length ?? 0} / 4</div>
    <div class="finder-tip"><strong aria-live="polite">${a.name} · ${hints[site]}</strong>
      <span>Tap a visitor or aim with arrows and press Space</span></div>
    ${btn('back', icon('ArrowLeft', 17) + ' Journal', '', 'return-wall')}
  </div>`
}

function position(f: Exposure, i: number) {
  return animalLocation(f.width, f.home, f.t, i, f.pin === i)
}
function backwater(f: Exposure) {
  const [daylight, night, sunset, wind, cloud, rain, lunarLight, turns] = f.light
  return {
    ecosystem: { daylight, night, sunset, wind, cloud, rain, lunarLight, moon: { turns }, flash: 0 },
    aurora: f.aurora,
    heron: f.heron
  }
}
function scene(bank: Bank, f: Exposure) {
  return bank.draw(f.t, { age: f.age, pin: f.pin, focus: f.focus, friend: [-1, -1, -1] }, backwater(f))
}
function lensFor(f: Exposure) {
  return new Bank(f.width / artHeight, f.home, f.built, false, f.exhibit)
}
// This is a side view into the same bank, behind the main school so that
// passing fish cannot obscure the guest. Only draw when the finder is open.
class Finder {
  bank?: Bank
  frame?: Exposure
  private image: HTMLCanvasElement
  private aim: HTMLElement
  private tip: HTMLElement
  private tip2: HTMLElement
  private lastSize = -1
  private pending = 0
  private u = 0.5
  private v = 0.49
  private lastFrame = -1
  private site = -1
  private tried = false
  private target: number
  private keyMode = true
  constructor(
    private root: HTMLElement,
    private t: Tank
  ) {
    this.target = Number(root.dataset.request)
    this.image = root.querySelector('canvas')!
    this.aim = root.querySelector('.finder-aim')!
    this.tip = root.querySelector('.finder-tip strong')!
    this.tip2 = root.querySelector('.finder-tip span')!
    const glass = root.querySelector<HTMLButtonElement>('.lens')!
    const move = (ev: PointerEvent) => {
      const r = glass.getBoundingClientRect()
      if (!r.width || !r.height) return
      this.u = clamp((ev.clientX - r.x) / r.width)
      this.v = clamp((ev.clientY - r.y) / r.height)
      this.keyMode = false
      this.align()
    }
    glass.onpointermove = move
    glass.onpointerdown = move
    glass.onkeydown = (event) => {
      const key = event.key
      if (!['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(key)) return
      event.preventDefault()
      event.stopPropagation()
      const step = event.shiftKey ? 0.018 : 0.044
      const h = Math.max(1, this.image.height),
        w = Math.max(1, this.image.width)
      this.u = clamp(
        this.u + (key === 'ArrowRight' ? 1 : key === 'ArrowLeft' ? -1 : 0) * step * Math.min(h / w, 1.17),
        0.02,
        0.98
      )
      this.v = clamp(this.v + (key === 'ArrowDown' ? 1 : key === 'ArrowUp' ? -1 : 0) * step, 0.04, 0.96)
      this.keyMode = true
      this.align()
    }
    glass.focus({ preventScroll: true })
  }
  shoot() {
    this.tried = true
    const f = this.frame
    if (!f || this.site < 0) {
      this.align()
      return
    }
    const award = takePhoto(this.t, f, this.site)
    if (award) return { id: f.home * 4 + this.site, print: true, ...award }
  }
  private align() {
    if (!this.frame) return
    const f = this.frame,
      p = this.t.keeper.life!.places[f.home]
    const { style } = this.aim
    const sx = this.root.clientWidth / f.width,
      sy = this.root.clientHeight / artHeight
    // Target the visible animal, using a small margin for touch and for a
    // guest that moves a few pixels between screen refreshes.
    const distance = Math.max(26, Math.min(48, 26 / sy))
    let near = -1,
      d = Infinity
    for (let i = 0; i < 4; i++) {
      if (!settled(f.home, { ...p, age: f.age }, i)) continue
      const { x, y, size } = position(f, i)
      const measure = Math.hypot(this.u * f.width - x, (this.v * artHeight - y) * 1.12) / (distance + 9 * size)
      if (measure <= 1 && measure < d) {
        d = measure
        near = i
      }
    }
    const on = near >= 0
    this.site = near
    this.root.classList.toggle('has-target', on)
    const at = on ? position(f, near) : null
    const a = Math.round((on ? at!.x : this.u * f.width) * sx)
    const b = Math.round((on ? at!.y : this.v * artHeight) * sy)
    const width = Math.max(32, Math.round((on ? Math.max(34, 32 * at!.size) : distance * 1.6) * sx))
    const height = Math.max(25, Math.round(width * 0.73))
    style.transform = 'translate(' + (a - width) + 'px,' + (b - height) + 'px)'
    style.width = width * 2 + 'px'
    style.height = height * 2 + 'px'
    const act = this.keyMode ? 'Space' : 'Tap'
    const title = on
      ? animalAt(4 * f.home + near).name
      : animalAt(this.target).name + ' · ' + hints[this.target % 4]
    const hint = on
      ? act +
        ' to photograph · ' +
        (photograph(p, near) ? 'Replaces journal photo' : 'Earn ' + cameraFee[near] + ' shells')
      : this.tried
        ? 'Try a little closer. Aim at any visitor.'
        : 'Tap a visitor or aim with arrows and press Space'
    if (this.tip.textContent !== title) this.tip.textContent = title
    if (this.tip2.textContent !== hint) this.tip2.textContent = hint
  }
  paint() {
    const root = this.root,
      t = this.t,
      w = root.clientWidth,
      h = root.clientHeight
    if (!w || !h) return
    const width = clamp(Math.round((w / h) * artHeight), 190, 2180)
    if (this.pending !== width) {
      this.lastSize = performance.now()
      this.pending = width
    }
    const fresh = !this.bank || (this.bank.width !== width && performance.now() - this.lastSize > 220)
    const now = Math.floor(t.keeper.time * (t.eco.prefs.quality === 'Eco' ? 6 : 12))
    if (!fresh && now === this.lastFrame) return
    this.lastFrame = now
    const f = frameInfo(t, this.target >> 2, fresh ? width : this.bank!.width)
    this.frame = f
    if (fresh) {
      this.bank = lensFor(f)
      this.image.width = f.width
      this.image.height = artHeight
    }
    const c = this.image.getContext('2d', { alpha: false })!
    c.drawImage(scene(this.bank!, f), 0, 0)
    this.align()
  }
}
const cameras = new WeakMap<HTMLElement, Finder>()
export function fieldShutter(root: HTMLElement) {
  const frame = root.querySelector<HTMLElement>('.field-camera')
  if (frame) return cameras.get(frame)?.shoot()
}
export function paintField(root: HTMLElement, t: Tank) {
  const glass = root.querySelector<HTMLElement>('.field-camera')
  if (glass) {
    let lens = cameras.get(glass)
    if (!lens) cameras.set(glass, (lens = new Finder(glass, t)))
    lens.paint()
    return true
  }
  const image = root.querySelector<HTMLCanvasElement>('.field-print')
  if (!image) return false
  if (!image.dataset.ready) {
    const i = Number(image.dataset.photo),
      f = photograph(t.keeper.life?.places[i >> 2], i % 4)
    if (f) {
      develop(image, f)
      image.dataset.ready = 'true'
    }
  }
  return true
}

export function develop(image: HTMLCanvasElement, f: Exposure) {
  const { home, site, minute } = f
  const id = home * 4 + site
  const g = image.getContext('2d', { alpha: false })!
  const landscape = scene(lensFor(f), f)
  const { x, y, size } = position(f, site)
  const w = Math.min(f.width, Math.max(116, Math.round((195 * size) / 8) * 8)),
    h = Math.round(w * 0.625)
  const left = clamp(x - Math.round(w * 0.5), 0, f.width - w)
  const top = clamp(y - Math.round(h * 0.51), 0, artHeight - h)
  g.imageSmoothingEnabled = false
  for (const [m, color] of [
    [0, '#112633'],
    [11, '#cdad76'],
    [15, '#204047'],
    [20, '#eee1bf']
  ] as const) {
    g.fillStyle = color
    g.fillRect(m, m, 1440 - 2 * m, 1080 - 2 * m)
  }
  g.drawImage(landscape, left, top, w, h, 40, 40, 1360, 850)
  g.fillStyle = '#163a40'
  g.textAlign = 'left'
  g.font = '400 74px Jersey, monospace'
  g.fillText(animalAt(id).name, 55, 965, 730)
  g.fillStyle = '#555f3c'
  g.font = '400 46px Jersey, monospace'
  g.fillText(vessels[home].name + '   /   ' + sites[site] + '   /   ' + sizeText(f.size), 58, 1025, 790)
  g.textAlign = 'right'
  g.fillStyle = '#204346'
  g.font = '400 55px Jersey, monospace'
  g.fillText(
    'Day ' + pad(f.day) + '   ' + pad(Math.floor(minute / 60)) + ':' + pad(minute % 60),
    1380,
    962,
    558
  )
  g.fillStyle = '#875036'
  g.font = '400 38px Jersey, monospace'
  g.fillText('CORAL HAVEN    /    WILDLIFE   ' + pad(id + 1), 1380, 1023, 526)
}
export async function saveWildlife(root: HTMLElement) {
  const image = root.querySelector<HTMLCanvasElement>('.field-print[data-ready]')
  if (!image) return false
  const name = animalAt(Number(image.dataset.photo)).name
  const file = await new Promise<Blob | null>((done) => image.toBlob(done, 'image/png'))
  if (!file) return false
  download(file, 'Coral-Haven-' + name.replaceAll(' ', '-') + '.png')
  return true
}
