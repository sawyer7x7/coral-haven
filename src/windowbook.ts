import { unlocked, windowLevels, vessels } from './journey.ts'
import { RoomView, type WindowDraft } from './roomview.ts'
import { windows, windowId, viewNames, life, coats } from './sunroom.ts'
import { catPortrait } from './kitten.ts'
import { btn, pushed } from './cards.ts'
import { motif } from './keepsakes.ts'
import { Tile } from './pixels.ts'
import { seascape } from './seaside.ts'
import { seasons } from './seasons.ts'
import type { Tank } from './tank.ts'
import type { Preferences } from './ecology.ts'

const stories = [
  'A sailboat passes the lighthouse.',
  'Two koi swim by the tea house.',
  'Watch the night train under the northern lights.',
  'A little airship sails over the Ferris wheel.'
]
export function roomDraft(p: Preferences): WindowDraft {
  return { windowView: p.windowView, wideRoom: p.wideRoom, coat: p.coat }
}
export function windowBook(t: Tank, draft: WindowDraft) {
  const { windowView: view, wideRoom: wide, coat } = draft
  const seasonal = view === 'Seasonal'
  const known = unlocked(view, t.keeper.journey)
  const id = windowId(view, t.keeper.season)
  const choices = windows
    .slice(0, 4)
    .map((value, i) => {
      const thumbnail = `<canvas data-pane="${i}" width="148" height="65" aria-hidden="true"></canvas>`
      return btn(
        'room-pick',
        thumbnail +
          (unlocked(value, t.keeper.journey) ? '' : motif('lock')) +
          '<span>' +
          viewNames[i] +
          '</span>',
        value,
        'room-option',
        false,
        pushed(!seasonal && i === id)
      )
    })
    .join('')
  const cats = coats
    .map((value, i) =>
      btn(
        'room-cat',
        catPortrait(i) + '<span>' + value + '</span>',
        value,
        'room-cat',
        false,
        pushed(coat === value)
      )
    )
    .join('')
  const toggle = (label: string, value: boolean) =>
    btn('room-size', label, +value, 'game-btn', false, pushed(value === wide))
  return `<div class="room-book">
    <div class="room-top">
      <div class="room-mat">
        <canvas id="room-trial" width="480" height="270" aria-label="Live preview of ${viewNames[id]} with ${coat}"></canvas>
      </div>
      <div class="room-options">
        <h3>${viewNames[id]}</h3>
        <p>${seasonal ? seasons[t.keeper.season] + ' · Changes with the season.' : stories[id]}</p>
        <div class="room-fit">${toggle('Close-up', false)}${toggle('Wide', true)}</div>
        ${btn('room-pick', motif('sprig') + 'Follow seasons', 'Seasonal', 'game-btn season-room', false, pushed(seasonal))}
        ${
          known
            ? btn('room-start', motif('heart') + 'Use room', '', 'game-btn mint use-room')
            : btn(
                'room-lock',
                motif('lock') + 'Unlock with ' + vessels[windowLevels[view]].name,
                windowLevels[view],
                'game-btn gold use-room',
                false,
                'aria-label="Unlock with ' + vessels[windowLevels[view]].name + '"'
              )
        }
      </div>
    </div>
    <div class="choose-rooms" role="group" aria-label="Window views">${choices}</div>
    <div class="choose-cat" role="group" aria-label="Cat">${cats}</div>
  </div>`
}

// Only the large preview is live. The miniature landscapes use a fixed
// clear sky so each stays recognizable when the current reef is stormy.
export class WindowPreview {
  private scene = new RoomView()
  private c: CanvasRenderingContext2D
  private t: Tank
  private draft: WindowDraft
  private next = -1
  constructor(root: HTMLElement, t: Tank, draft: WindowDraft) {
    this.t = t
    this.draft = draft
    this.c = root.querySelector<HTMLCanvasElement>('#room-trial')!.getContext('2d', { alpha: false })!
    for (const c of root.querySelectorAll<HTMLCanvasElement>('[data-pane]')) {
      const id = Number(c.dataset.pane)
      const b = new Tile(c.width, c.height)
      const view = { width: b.w, height: b.h, desk: b.h * 2 - 5, water: { x: 70, y: 35 } }
      const m = {
        ...life(t, -40),
        hour: id === 3 ? 21 : 11,
        ambient: 0,
        rain: 0,
        dusk: 0,
        sun: +(id !== 3),
        time: id === 2 ? 1 : 4,
        night: +(id === 3),
        season: [1, 0, 3, 2][id]
      }
      seascape(b, view, m, id)
      const brush = c.getContext('2d')!
      brush.putImageData(new ImageData(b.rgba(), b.w, b.h), 0, 0)
    }
  }
  tick(src: HTMLCanvasElement) {
    if (this.t.frameTime < this.next) return
    this.next = this.t.frameTime + 1 / 16
    const aspect = src.width / Math.max(1, src.height)
    this.scene.show(this.c, src, this.t, aspect, false, this.draft)
  }
}
