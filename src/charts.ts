import { icon } from './icons.ts'
import { clockText, weatherIcon } from './chrome.ts'
import { btn, pushed } from './cards.ts'
import { skies } from './ecology.ts'
import { Tile, tint } from './pixels.ts'
import { series, nearest, band, measures, readingText, spans } from './readings.ts'
import type { Chart, Reading } from './readings.ts'
import type { Tank } from './tank.ts'

const symbols = ['Thermometer', 'Bubbles', 'Droplets', 'Leaf', 'Waves', 'Fish', 'Sprout', 'Wind'] as const
const guide = [
  'Sunlight warms the water slowly. Rain and passing clouds cool it down.',
  'Algae make oxygen in daylight. The wind stirs more in at the surface.',
  'Leftover food and rain can cloud the water. The filter clears it over time.',
  'Algae grow in bright water. Tangs graze on them between feeds.',
  'Small fish and corals feed on plankton. A healthy supply can bring new swimmers.',
  'Food fills little bellies quickly. Grazing keeps fish fed on their own.',
  'This is the average maturity of all colonies. New sprouts bring the average down.',
  'Uneaten crumbs add to the waste level. Rest between meals to let the filter catch up.'
]
export function historyPage(c: Chart) {
  const periods = spans
    .map((s, i) => btn('lookback', ['5 min', '1 hour', '24 hours'][i], s, 'tab', false, pushed(s === c.span)))
    .join('')
  const cells = measures
    .map((m, i) =>
      btn(
        'measure',
        `<span>${icon(symbols[i], 16)}${m}</span><strong id="sample-${i}"></strong>`,
        i,
        'game-btn',
        false,
        pushed(c.metric === i)
      )
    )
    .join('')
  return `<div class="observatory">
   <div class="observe-top"><h3>${measures[c.metric]} <span id="current-reading"></span></h3><div class="book-tabs">${periods}</div></div>
   <div class="reading"><span id="sample-sky"></span><span id="sample-date"></span><b id="how-long"></b>${btn('now', 'Live', '', 'game-btn mint')}</div>
   <div class="graph"><canvas id="graph" width="320" height="75" aria-hidden="true"></canvas>
    <input type="range" id="cursor-time" min="0" max="1" step="1" value="1" aria-label="Inspect ${measures[c.metric].toLowerCase()} over time">
   </div>
   <div class="graph-key"><span id="extent"></span><span id="bounds"></span><span>Now</span></div>
   <div class="metrics">${cells}</div>
   <p class="under-chart">${guide[c.metric]}</p>
   <div class="chart-legend"><span>Drag to explore</span><span><i></i> Daylight</span><span><i></i> Night</span><span><i></i> Feed</span></div>
 </div>`
}

function relative(s: number) {
  if (!s) return 'Now'
  const mins = Math.floor(s / 60),
    hrs = Math.floor(mins / 60)
  return (
    (hrs
      ? hrs + 'h' + (mins % 60 ? ' ' + (mins % 60) + 'm' : '')
      : mins
        ? mins + 'm' + (s % 60 ? ' ' + (s % 60) + 's' : '')
        : s + 's') + ' ago'
  )
}
function plot(canvas: HTMLCanvasElement, points: Reading[], metric: number, index: number) {
  const w = canvas.width,
    h = canvas.height
  const start = points[0][0],
    end = points.at(-1)![0],
    range = end - start
  const x = (s: number) => (range ? Math.round(5 + ((w - 11) * (s - start)) / range) : w - 6)
  const { values, minimum, maximum, low, high } = band(points, metric)
  const y = (i: number) => Math.round(h - 7 - ((h - 15) * (values[i] - minimum)) / (maximum - minimum))
  const tile = new Tile(w, h)
  let last = 0
  for (let i = 0; i < points.length; i++) {
    const sample = points[i]
    const stop = i === points.length - 1 ? w : x((sample[0] + points[i + 1][0]) / 2)
    const sun = sample[4] * 0.01
    const hover = tint(0x30245f, 0x226daa, sun)
    const sky = tint(hover, 0x4b3863, sample[3] * 0.09)
    const rim = tint(0x866bd0, 0xffd96e, sun)
    for (let u = last; u < stop; u++) {
      tile.rect(u, 0, 1, h, sky)
      tile.rect(u, 0, 1, 3, rim)
    }
    last = stop
  }
  for (let i = 16; i < h; i += 19) for (let u = 0; u < w; u += 5) tile.span(u, u + 1, i, 0x548ac0)
  for (let i = 1; i < points.length; i++) {
    const a = x(points[i - 1][0]),
      b = x(points[i][0]),
      from = y(i - 1),
      to = y(i)
    for (let j = i === 1 ? a : a + 1; j <= b; j++) {
      const first = Math.round(from + ((to - from) * (j - a)) / Math.max(1, b - a))
      for (let r = first + 1; r < h; r++) {
        const tintTo = tint(0x2ce6cb, 0x2f76bc, (r - first) / h)
        tile.pixel(j, r, tint(tile.get(j, r), tintTo, 0.52))
      }
    }
    if (points[i][5] > points[i - 1][5]) {
      for (let r = 5; r < h; r += 5) tile.rect(b - 1, r, 2, 3, 0xffac5f)
      tile.poly([b - 3, 3, b + 3, 3, b, 7], 0xff9f58)
    }
  }
  for (const pass of [1, 0])
    for (let i = 1; i < points.length; i++) {
      tile.line(x(points[i - 1][0]), y(i - 1), x(points[i][0]), y(i), pass ? 0x212555 : 0x88ffdf, pass ? 1 : 0)
    }
  const u = x(points[index][0]),
    v = y(index)
  tile.rect(u, 3, 1, h - 3, 0xfff5c7)
  tile.oval(u, v, 4, 4, 0x241945)
  tile.oval(u, v, 3, 3, 0xffad36)
  tile.oval(u, v, 2, 2, 0xfffbcb)
  canvas.getContext('2d', { alpha: false })!.drawImage(tile.canvas(), 0, 0)
  return { low, high, range }
}

export function showChart(node: HTMLElement, t: Tank, c: Chart, move?: number) {
  const points = series(t, c.span),
    start = points[0][0],
    last = points.at(-1)![0]
  const find = (id: string) => node.querySelector<HTMLElement>('#' + id)!
  const range = find('cursor-time') as HTMLInputElement
  if (move !== undefined) c.at = move >= last ? null : move
  const i = nearest(points, c.at)
  const p = points[i]
  const live = c.at === null
  if (!live) c.at = p[0]
  const { low, high, range: span } = plot(find('graph') as HTMLCanvasElement, points, c.metric, i)
  const age = relative(last - p[0]),
    sky = skies[p[3]],
    date = 'Day ' + p[1] + ' · ' + clockText(p[2] / 60)
  const set = (id: string, value: string) => {
    const target = find(id)
    if (target.textContent !== value) target.textContent = value
  }
  const weather = find('sample-sky')
  if (weather.dataset.now !== sky) {
    weather.innerHTML = icon(weatherIcon[sky], 20) + `<span>${sky}</span>`
    weather.dataset.now = sky
  }
  set('sample-date', date)
  set('current-reading', readingText(c.metric, p[c.metric + 6]))
  set('how-long', live ? '' : age)
  set('extent', span ? relative(span) : 'First reading')
  set('bounds', readingText(c.metric, low) + (high > low ? ' – ' + readingText(c.metric, high) : ''))
  for (let j = 0; j < measures.length; j++) set('sample-' + j, readingText(j, p[j + 6]))
  range.min = String(start)
  range.max = String(Math.max(start + 1, last))
  range.value = String(span ? p[0] : start + 1)
  range.setAttribute('aria-valuetext', [age, date, sky, readingText(c.metric, p[c.metric + 6])].join(' · '))
  node.querySelector('button[data-act=now]')?.setAttribute('aria-pressed', String(live))
}

export function moveChart(node: HTMLElement, t: Tank, c: Chart, requested: number) {
  const points = series(t, c.span)
  const n = nearest(points, c.at)
  const origin = points[n][0],
    amount = requested - origin
  // One native arrow or controller step moves to a real observation,
  // including areas where only five-minute readings remain.
  if (Math.abs(amount) <= 1 && amount !== 0) requested = points[n + Math.sign(amount)]?.[0] ?? origin
  showChart(node, t, c, requested)
}
