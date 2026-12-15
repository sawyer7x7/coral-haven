import { btn, bookNote, pushed } from './cards.ts'
import { clockText } from './chrome.ts'
import { nextTides, phases, moonAt, tideNames } from './lunar.ts'
import { lunarIcon } from './moonart.ts'
import { life } from './sunroom.ts'
import { poolWidth, poolHeight, tidepool } from './tidepool.ts'
import { Tile } from './pixels.ts'
import type { Tank } from './tank.ts'

export function almanac(t: Tank) {
  const { phase, clock } = t.eco.prefs
  const choices = phases
    .map((name, i) =>
      btn('phase', lunarIcon(i) + '<span>' + name + '</span>', i, 'game-btn', false, pushed(phase === i))
    )
    .join('')
  const auto = phase < 0
  return `<div class="shore-top">
   <figure class="shore-card"><canvas width="${poolWidth}" height="${poolHeight}" aria-hidden="true"></canvas>
   <figcaption><span id="tidal-day"></span><span id="tidal-hour"></span></figcaption></figure>
   <div class="sea-times">
    <h3 id="phase-now"></h3>
    <p id="tide-now"></p>
    <div class="turns"><span>Next high</span><b id="next-high"></b><span>Next low</span><b id="next-low"></b></div>
    <div id="bloom-sign"></div>
   </div>
 </div>
 <div class="phase-options">${choices}</div>
 <div class="btn-row lunar-actions">
    ${btn('phase', 'Auto moon', -1, 'game-btn', false, pushed(auto))}
    ${btn('bloom-night', 'Full moon · 10 PM', '', 'game-btn pink')}
    ${clock === 'Cycle' && auto ? '' : btn('moon-cycle', 'Start cycle', '', 'game-btn mint')}
 </div>
 ${bookNote('Auto follows an eight-day reef month. Tap a moon to hold its phase. Full moon at 10 PM fixes the clock so you can watch the coral bloom.')}`
}
const frames = new WeakMap<HTMLCanvasElement, { tile: Tile; frame: number; minute: number }>()
const time = (h: number) => clockText(Math.round(h * 60) / 60)
export function refreshShore(root: HTMLElement, t: Tank) {
  const canvas = root.querySelector<HTMLCanvasElement>('.shore-card canvas')!
  let model = frames.get(canvas)
  if (!model) {
    model = { tile: new Tile(poolWidth, poolHeight), frame: -1, minute: -1 }
    frames.set(canvas, model)
  }
  const frame = Math.round(t.frameTime * 6)
  if (model.frame === frame) return
  model.frame = frame
  const e = t.eco,
    p = e.prefs
  const m = life(t, t.kittenPat)
  m.moon = moonAt(e.day, e.hour, p.phase)
  tidepool(model.tile, m)
  const c = canvas.getContext('2d')!
  const image = c.createImageData(canvas.width, canvas.height)
  model.tile.rgba(image.data)
  c.putImageData(image, 0, 0)
  const minute = e.day * 1440 + Math.floor(e.hour * 60)
  const set = (id: string, text: string) => {
    const el = root.querySelector<HTMLElement>('#' + id)!
    if (el.textContent !== text) el.textContent = text
  }
  const { index, height, state } = m.moon
  set(
    'bloom-sign',
    e.bloom > 0.12
      ? 'Moon bloom · Coral is spawning'
      : m.moon.lit > 0.96
        ? 'Bloom after dark'
        : 'Bloom at full moon'
  )
  if (model.minute === minute) return
  model.minute = minute
  set('phase-now', phases[index])
  set('tide-now', tideNames[state] + ' tide · ' + Math.round(height * 100) + '% full')
  set('tidal-day', 'Day ' + e.day + ' · ' + e.sky)
  set('tidal-hour', time(e.hour) + (p.clock === 'Fixed' ? ' · Fixed' : p.clock === 'Local' ? ' · Local' : ''))
  const turns = nextTides(e.day, e.hour, p.phase)
  for (const turn of turns) set(turn.high ? 'next-high' : 'next-low', time(turn.at))
}
