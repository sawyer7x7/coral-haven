import type { TitleCard } from './tour.ts'
import { rosettes } from './rosettes.ts'
import { clamp } from './math.ts'
import { art } from './art.ts'
import { icon } from './icons.ts'
import type { Preferences } from './ecology.ts'

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const two = (n: number) => String(n).padStart(2, '0')
export function localReading(d: Date, mode: Preferences['desk']) {
  const h = d.getHours(),
    m = d.getMinutes()
  const digits = (mode === '12h' ? String(h % 12 || 12) : two(h)) + ':' + two(m)
  const suffix = mode === '12h' ? (h >= 12 ? 'PM' : 'AM') : ''
  const date = weekdays[d.getDay()] + ' · ' + months[d.getMonth()] + ' ' + d.getDate()
  return { digits, suffix, date, dark: h < 6 || h >= 19 }
}

// A timer belongs only to the current viewing session. It follows actual
// time, independent of the speed of the simulated sun or rendering rate.
export class SleepTimer {
  private end = 0
  get armed() {
    return this.end > 0
  }
  arm(minutes: number, now = Date.now()) {
    this.end = Number.isFinite(minutes) && minutes > 0 ? now + 60000 * minutes : 0
  }
  stop() {
    this.end = 0
  }
  gain(now = Date.now()) {
    return this.armed ? clamp((this.end - now) / 45000) : 1
  }
  due(now = Date.now()) {
    return this.armed && now >= this.end
  }
}

const style = `
.desk-overlay,.desk-shade{position:fixed;inset:0;pointer-events:none}
.desk-overlay{z-index:1;overflow:hidden;font:400 1em/1 Jersey,monospace;color:#fff8dc;font-variant-numeric:tabular-nums}
.desk-overlay[hidden],.desk-clock[hidden],.desk-hint[hidden]{display:none!important}
.desk-clock{display:flex;align-items:center;gap:.22em;position:absolute;left:max(4vw,env(safe-area-inset-left));top:max(6vh,env(safe-area-inset-top));
font-size:clamp(32px,min(8.3vh,11vw),130px);filter:drop-shadow(0 .06em #08094487);opacity:.9}
.desk-clock.east{left:auto;right:max(4vw,env(safe-area-inset-right))}
.desk-clock.south{top:auto;bottom:max(6vh,env(safe-area-inset-bottom))}
.desk-digits,.desk-date{-webkit-text-stroke:.105em #19204a;text-shadow:0 .057em #242159;paint-order:stroke fill;white-space:nowrap}
.desk-clock .desk-sky{display:flex;align-items:center;justify-content:center}
.desk-sky>svg{width:.91em;height:.91em;shape-rendering:crispEdges}
.desk-digits{display:block;line-height:.82}
.desk-digits small{font-size:.5em;margin-left:.14em}
.desk-date{font-size:.436em;line-height:1.13;color:#ffecad;letter-spacing:.015em;display:block}
.desk-shade{background:#020414;opacity:0}
.desk-chip{position:absolute;left:max(4vw,env(safe-area-inset-left));bottom:max(6vh,env(safe-area-inset-bottom));display:flex;align-items:center;gap:.59em;
 color:#fffce4;background:#132052db;border:.075em solid #12143c;box-shadow:inset 0 0 0 .075em #769ddc,0 .09em #10133dd3;
 font:400 clamp(19px,min(4.75vh,5.9vw),64px)/1 Jersey,monospace;max-width:min(23em,88vw);
 padding:.38em .66em .42em;box-sizing:border-box;border-radius:.12em;overflow-wrap:anywhere}
.desk-chip[hidden],.desk-chip p:empty,.desk-chip>span:empty{display:none!important}
.desk-chip>span{flex:none;line-height:0}
.desk-chip svg{width:1.42em;height:1.68em}
.desk-chip strong{font:inherit;display:inline;color:#ffdb71}
.desk-chip small{font-size:.76em;line-height:1;color:#b4f5ff;display:inline}
.desk-chip p{margin:.26em 0 .04em;font:500 max(14px,.515em)/1.25 Pixel,monospace}
.desk-clock.south:not([hidden])~.desk-chip{bottom:auto;top:max(6vh,env(safe-area-inset-top))}
@media(max-height:300px),(max-width:340px){
 .desk-chip p,.desk-chip>span{display:none}
 .desk-chip{max-width:92vw;padding:.35em .55em;font-size:17px}
}
.desk-hint{position:absolute;left:50%;bottom:5%;transform:translateX(-50%);color:#464969;font-size:clamp(17px,2.6vh,31px);white-space:nowrap}
`
export class DeskOverlay {
  private root: HTMLElement
  private clock: HTMLElement
  private shade: HTMLElement
  private hint: HTMLElement
  private chip: HTMLElement
  private caption = ''
  private last = ''
  constructor(doc: Document) {
    const css = doc.createElement('style')
    css.textContent = style
    doc.head.appendChild(css)
    this.root = doc.createElement('div')
    this.root.className = 'desk-overlay'
    this.root.hidden = true
    this.clock = doc.createElement('time')
    this.clock.className = 'desk-clock'
    this.shade = doc.createElement('div')
    this.shade.className = 'desk-shade'
    this.hint = doc.createElement('div')
    this.hint.className = 'desk-hint'
    this.hint.textContent = 'Tap or press a key to wake'
    this.chip = doc.createElement('div')
    this.chip.className = 'desk-chip'
    this.chip.hidden = true
    this.chip.innerHTML = '<span></span><div><strong></strong><small></small><p></p></div>'
    this.root.append(this.clock, this.chip, this.shade, this.hint)
    doc.body.appendChild(this.root)
  }
  private describe(title: TitleCard | null) {
    const key = JSON.stringify(title)
    if (key === this.caption) return
    this.caption = key
    this.chip.hidden = title === null
    if (title) {
      this.chip.querySelector('strong')!.textContent = title.name
      this.chip.querySelector('small')!.textContent = ' · ' + title.species + (title.held ? ' · Hold' : '')
      this.chip.querySelector('p')!.textContent = title.detail
      this.chip.querySelector('span')!.innerHTML =
        title.pin === undefined ? '' : rosettes[title.pin].svg('desk-medal')
    }
  }
  paint(
    prefs: Preferences,
    show: boolean,
    fade: number,
    preview = false,
    now = Date.now(),
    card: TitleCard | null = null
  ) {
    const visible = show && (prefs.desk !== 'Off' || prefs.brightness < 1 || fade < 1 || !!card)
    if (!visible) {
      if (!this.root.hidden) this.root.hidden = true
      return
    }
    if (this.root.hidden) this.root.hidden = false
    this.describe(!preview && fade > 0 ? card : null)
    const key = [
      prefs.desk,
      prefs.position,
      prefs.sunroom,
      prefs.brightness,
      Math.floor(now / 60000),
      fade,
      preview
    ].join('/')
    if (this.last === key) return
    this.last = key
    this.shade.style.opacity = String(1 - prefs.brightness * fade)
    this.hint.hidden = fade !== 0
    this.clock.hidden =
      preview || prefs.desk === 'Off' || fade === 0 || (prefs.sunroom && prefs.position === 'Table')
    if (this.clock.hidden) return
    const { digits, suffix, date, dark } = localReading(new Date(now), prefs.desk)
    const corner = prefs.position === 'Drift' ? Math.floor(now / 600000) % 4 : prefs.position === 'Left' ? 0 : 1
    this.clock.classList.toggle('east', corner === 1 || corner === 2)
    this.clock.classList.toggle('south', corner >= 2)
    const reading = digits + suffix + date
    if (this.clock.dataset.time === reading) return
    this.clock.dataset.time = reading
    this.clock.setAttribute('aria-label', date + ' ' + digits + ' ' + suffix)
    this.clock.innerHTML = `<span class="desk-sky">${dark ? icon('Moon', 45) : art('sun')}</span><span>
      <span class="desk-digits">${digits}${suffix ? '<small>' + suffix + '</small>' : ''}</span>
      <span class="desk-date">${date}</span></span>`
  }
}
