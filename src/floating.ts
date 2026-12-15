import { art } from './art.ts'
import { icon } from './icons.ts'

export type DisplayKey =
  | 'parade'
  | 'room'
  | 'cat'
  | 'next'
  | 'hold'
  | 'scene'
  | 'tour'
  | 'photo'
  | 'feed'
  | 'sound'
type MiniApi = { requestWindow: (options: { width: number; height: number }) => Promise<Window> }

// A floating display uses native Document Picture-in-Picture. Never request
// a window on page load. Its lifetime and position belong to the browser.
export function miniApi() {
  if (window.top !== window || !window.isSecureContext) return
  const api = (window as Window & { documentPictureInPicture?: MiniApi }).documentPictureInPicture
  if (typeof api?.requestWindow === 'function') return api
}

// Invert the child canvas's centred object-fit, accounting for letterboxing
// and crop. Ripples and harp keys should land where the fish are drawn.
export function displayPoint(x: number, y: number, w: number, h: number, aspect: number, fill: boolean) {
  if (!(w > 0 && h > 0 && aspect > 0)) return null
  const height = (fill ? Math.max : Math.min)(h, w / aspect)
  const u = 0.5 + (x - w * 0.5) / (aspect * height),
    v = 0.5 + (y - h * 0.5) / height
  return u >= 0 && u <= 1 && v >= 0 && v <= 1 ? { u, v } : null
}

const css = `
  .mini-tools{
    --size:clamp(28px,min(19vw,15vh),43px);
    position:fixed;bottom:max(7px,4vh);left:50%;display:flex;gap:clamp(3px,1vw,7px);z-index:3;
    transform:translateX(-50%);transition:opacity .18s;
  }
  .mini-tools button{
    width:var(--size);height:var(--size);display:grid;place-items:center;cursor:pointer;
    font-family:Jersey,monospace;font-size:18px;line-height:1;color:#231c51;
    border-radius:3px;outline:none;border:2px solid #241e56;
    background:#fffbeb;box-shadow:inset 0 -3px #8dbaf6,0 3px #22164b;
    padding:0 0 2px;
  }
  .mini-tools button:first-child{background:#ffe576;box-shadow:inset 0 -3px #fa9650,0 3px #22164b}
  .mini-tools button[aria-pressed=true]{background:#94ffe4;box-shadow:inset 0 -3px #2ebebc,0 3px #22164b}
  .mini-tools button svg{width:67%;height:69%;shape-rendering:crispEdges;pointer-events:none}
  .mini-tools button:focus-visible,.mini-tools button:hover{outline:2px solid #fff7b7;outline-offset:1px;transform:translateY(-2px)}
  .mini-tools button:active{transform:translateY(2px)}
  body.quiet .mini-tools:not(:has(:focus-visible)){opacity:0;pointer-events:none}
  body.quiet:has(.mini-tools :focus-visible){cursor:default}
  body.mini #hint{bottom:calc(max(7px,4vh) + clamp(28px,min(19vw,15vh),43px) + 10px);
    padding:5px 9px;font-size:clamp(14px,4.4vw,21px);border-width:2px;text-align:center;
    max-width:85%;line-height:1.05}
  @media(max-height:126px){body.mini #hint{padding:3px 5px;font-size:13px}}
  @media(prefers-reduced-motion:reduce){.mini-tools{transition:none}}
`
export class MiniBar {
  private audio: HTMLButtonElement
  private tour: HTMLButtonElement
  constructor(doc: Document, press: (action: DisplayKey) => void) {
    doc.body.classList.add('mini')
    const style = doc.createElement('style')
    style.textContent = css
    doc.head.appendChild(style)
    const bar = doc.createElement('div')
    bar.setAttribute('role', 'group')
    bar.setAttribute('aria-label', 'Aquarium controls')
    bar.className = 'mini-tools'
    const add = (action: DisplayKey, title: string, shortcut: string, image: string) => {
      const b = doc.createElement('button')
      b.type = 'button'
      b.title = title + ' · ' + shortcut
      b.dataset.action = action
      b.setAttribute('aria-label', title)
      b.setAttribute('aria-keyshortcuts', shortcut)
      b.innerHTML = image
      b.addEventListener('click', (e) => {
        e.stopPropagation()
        press(action)
      })
      bar.appendChild(b)
      return b
    }
    add('feed', 'Feed fish', 'F', art('feed'))
    this.tour = add('tour', 'Camera tour', 'T', icon('Focus'))
    add('scene', 'Next scene', 'R', icon('Waves'))
    this.audio = add('sound', 'Sound', 'M', icon('VolumeX'))
    doc.body.appendChild(bar)
    this.sync(false, false)
  }
  sync(sound: boolean, tour: boolean) {
    if (this.tour.getAttribute('aria-pressed') !== String(tour))
      this.tour.setAttribute('aria-pressed', String(tour))
    if (this.audio.getAttribute('aria-pressed') !== String(sound)) {
      this.audio.setAttribute('aria-pressed', String(sound))
      this.audio.innerHTML = icon(sound ? 'Volume2' : 'VolumeX')
    }
  }
}
