import { Tile } from './pixels.ts'
import { icon } from './icons.ts'
import { Press } from './post.ts'
import { motif, motifs, hats } from './keepsakes.ts'
import { backdrop } from './landscape.ts'
import { island } from './isles.ts'
import { places } from './scenery.ts'
import { seasonMap, seasons } from './seasons.ts'
import { islandHat, souvenirs } from './genetics.ts'
import { stamp, waitingAt, markAt, upcoming, tasks } from './passport.ts'
import { btn, nameOf, bookNote } from './cards.ts'
import { download } from './files.ts'
import type { Tank, Fish } from './tank.ts'
import type { Keeper } from './keeper.ts'
import { paintMap, coordinates, chartW as w, chartH as h, type MapStatus } from './atlasart.ts'

export { stamp, upcoming, markAt }
const marks = (k: Keeper) =>
  places.map((_, i): MapStatus => (markAt(k, i) ? 'done' : waitingAt(k, i) ? 'ready' : 'open'))
export const firstIsland = (k: Keeper) => {
  const next = upcoming(k)
  return next >= 0 ? next : k.passport.length ? k.place : 0
}

class Chart {
  c: CanvasRenderingContext2D
  image: ImageData
  canvas = new Tile(w, h)
  at = -1
  status: MapStatus[]
  constructor(element: HTMLCanvasElement, k: Keeper) {
    this.c = element.getContext('2d', { alpha: false })!
    this.image = this.c.createImageData(w, h)
    this.status = marks(k)
  }
  draw(selected: number, time: number) {
    const frame = Math.floor(time * 7)
    if (this.at === frame) return
    this.at = frame
    paintMap(this.canvas, selected, this.status, frame / 7)
    this.canvas.rgba(this.image.data)
    this.c.putImageData(this.image, 0, 0)
  }
}
const charts = new WeakMap<HTMLCanvasElement, Chart>()
export function refreshMap(root: HTMLElement, t: Tank, selected: number) {
  const canvas = root.querySelector<HTMLCanvasElement>('.sea-chart canvas')
  if (!canvas) return
  let map = charts.get(canvas)
  if (!map) {
    map = new Chart(canvas, t.keeper)
    charts.set(canvas, map)
  }
  map.draw(selected, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0.5 : t.frameTime)
}
function sign(k: Keeper, i: number) {
  if (markAt(k, i)) return 'Stamped'
  if (waitingAt(k, i)) return 'Collect hat'
  return tasks(k, i).filter((n) => n.total >= n.target).length + ' / 2 tasks'
}
const hatArt = (i: number) => hats[islandHat(i)].svg('travel-hat')
export function atlas(t: Tank, selected: number) {
  const k = t.keeper
  const { name } = places[selected]
  const controls = coordinates
    .map(([x, y], i) => {
      const label = places[i].name + ' · ' + sign(k, i)
      return btn(
        'chart-pin',
        '',
        i,
        'islet',
        false,
        `style="--x:${(100 * x) / w}%;--y:${(100 * y) / h}%" aria-label="${label}" title="${label}" ${i === selected ? 'aria-current="location"' : ''}`
      )
    })
    .join('')
  const status = markAt(k, selected) ? 'stamped' : waitingAt(k, selected) ? 'ready' : ''
  const activities = tasks(k, selected)
    .map((a) => {
      const done = a.total >= a.target
      return btn(
        'challenge',
        `<span>${a.label}</span>${done ? motif('tick') : '<b>' + a.total + ' / ' + a.target + '</b>' + icon('ChevronRight', 14)}`,
        a.to,
        'trail-step' + (done ? ' yours' : ''),
        false,
        done ? 'aria-label="' + a.label + ' · Done"' : ''
      )
    })
    .join('')
  const prize = status === 'stamped' ? 'Postcard' : status === 'ready' ? 'Collect hat' : 'Preview hat'
  const shop = k.places.includes(selected)
    ? btn('travel', motif('spark') + 'Visit', selected, 'game-btn')
    : btn('item', motif('shop') + 'See scene', 'scene' + selected, 'game-btn')
  const arrow = (dir: number) =>
    btn(
      'chart-next',
      icon(dir > 0 ? 'ChevronRight' : 'ArrowLeft', 16),
      dir,
      'small-sq',
      false,
      'aria-label="' + (dir > 0 ? 'Next' : 'Previous') + ' island"'
    )
  const note =
    status === 'stamped'
      ? 'The hat is yours. Choose Hats on any fish to wear it.'
      : status
        ? 'Choose a guide to stamp your passport and keep the hat.'
        : 'Tap a task to get started. Finish both to earn the travel hat.'
  return `<div class="sea-chart" role="group" aria-label="Choose an island">
    <canvas width="${w}" height="${h}" aria-hidden="true"></canvas>${controls}
   </div>
   <div class="port-sign">${arrow(-1)}<h3 aria-live="polite">${name}</h3>${arrow(1)}${shop}</div>
   <div class="port-tasks">
     <div class="trail-tasks">${activities}</div>
     ${btn('souvenir', hatArt(selected) + '<span>' + souvenirs[selected] + '<small>' + prize + '</small></span>' + icon('ChevronRight', 14), selected, 'game-btn travel-prize ' + status)}
   </div>
   ${bookNote(note)}`
}

export function passport(k: Keeper) {
  const seals = places
    .map(({ name }, i) => {
      const marked = markAt(k, i)
      return btn(
        'island',
        `<span class="stamp-box tint-${i % 6}">${hatArt(i)}${marked ? motif('tick') : ''}</span><span>${name}<small>${marked ? 'Day ' + marked.day : sign(k, i)}</small></span>`,
        i,
        'souvenir-ticket' + (marked ? ' done' : waitingAt(k, i) ? ' waiting' : '')
      )
    })
    .join('')
  return `<div class="goal-summary"><h3>Travel hats</h3><span>${k.passport.length} / ${places.length} stamps</span></div>
  <div class="souvenir-row">${seals}</div>${bookNote(k.passport.length === places.length ? 'Every island has your stamp! Save the map with your guides.' : 'Choose an island to see its two tasks. A stamp earns the hat for all your fish and lets you buy the scene early.')}`
}

const stories = [
  'The crab climbed aboard as I swam past the lighthouse. He has been giving directions ever since.',
  'The water was so still I could count the petals in my reflection. Then a frog sneezed.',
  'Pink petals fell all the way to the sand. I saved the brightest two for our family.',
  'Two little lights blinked at me from the cave. I blinked back. Now we have a secret signal.',
  'A bee showed me the way to a mushroom bakery. They pack warm rolls in folded leaves.',
  'I saw a silver ring as wide as the sky. On the way home, I made a tiny one out of bubbles.',
  'I waved at the last train. A row of little paws waved back through the frosty glass.',
  'I tried to race the windmill. We tied at sunset and shared a pear on the dock.',
  'I wrote a wish on a paper lantern. Can you see it? Mine is the one shaped like a fish.',
  'The smallest duck mistook my tail for a paddle. We went around the mill three times.'
]
function guide(t: Tank, i: number, f: Fish) {
  const saved = markAt(t.keeper, i)
  return saved ? t.roster[saved.fish] : f
}
export function souvenir(t: Tank, i: number, f: Fish) {
  const k = t.keeper,
    m = markAt(k, i)
  const actor = guide(t, i, f)
  const name = nameOf(actor)
  const wearing = actor.profile.hat === islandHat(i)
  const ready = waitingAt(k, i)
  const info = m
    ? seasons[m.season] + ' · Day ' + m.day + ' · ' + name
    : ready
      ? 'Choose a fish to sign this postcard. Your stamp earns the hat for everyone.'
      : 'Finish both tasks on the map to stamp your passport and keep this hat.'
  const actions = m
    ? btn('profile', 'Meet ' + name, actor.id, 'game-btn') +
      btn('travel-hat', hatArt(i) + (wearing ? 'Take off' : 'Wear hat'), i, 'game-btn pink') +
      btn('save-port', motif('album') + 'Save card', '', 'game-btn mint')
    : btn('go', motif('family') + 'Choose guide', 'traveler', 'game-btn') +
      (ready
        ? btn('stamp-island', motif('spark') + 'Stamp passport', i, 'game-btn gold')
        : btn('back', 'See tasks', '', 'game-btn mint'))
  return `<div class="guide-title"><h3>${places[i].name}</h3><b>${souvenirs[i]}</b></div>
   <img class="island-post" width="800" height="500" alt="Postcard from ${name} at ${places[i].name}. ${m ? stories[i] : 'A preview of the ' + souvenirs[i] + ' hat.'}">
   ${m ? '<p class="little-letter" aria-hidden="true">“' + stories[i] + '”</p>' : ''}
   <p class="guide-caption">${info}</p>
   <div class="btn-row guide-buttons">${actions}</div>`
}
const ink = '#352451',
  berry = '#ac3963',
  navy = '#244981',
  paper = '#fffae4',
  teal = '#0d726f'
const scenes: Tile[] = []
function seal(i: number) {
  if (!scenes[i]) {
    const t = new Tile(88, 78)
    t.color.fill(0x46c0e7)
    t.oval(44, 47, 42, 26, 0x43d5df)
    t.oval(44, 50, 33, 20, 0x5de3d9)
    island(t, i, 44, 57, 0.2)
    scenes[i] = t
  }
  return scenes[i]
}
export function drawPort(canvas: HTMLCanvasElement, t: Tank, i: number, f: Fish) {
  const p = new Press(canvas, 800, 500, 3)
  const m = markAt(t.keeper, i)
  const actor = guide(t, i, f)
  const season = m?.season ?? t.eco.season
  const title = places[i].name
  p.border()
  p.text('Greetings from', 46, 58, 32, navy)
  p.text(title, 46, 100, 54, berry, 'left', 560)
  p.fill(42, 140, 329, 282, ink)
  p.c.drawImage(backdrop(seasonMap(i, season)), 78, 0, 316, 270, 46, 144, 321, 274)
  p.fish(actor, 207, 292, 205, false, false, islandHat(i))
  p.text('CORAL HAVEN', 46, 451, 26, navy)
  p.sprite(motifs.heart, 350, 448, 30)
  for (let j = 0; j < 13; j++) p.fill(393, 134 + j * 25, 3, 15, '#e5bd8f')
  p.fill(626, 42, 126, 112, ink)
  p.fill(629, 45, 120, 106, paper)
  p.sprite(seal(i), 689, 98, 110)
  for (let j = 0; j < 11; j++) {
    p.fill(630 + 11 * j, 39, 5, 5, paper)
    p.fill(630 + 11 * j, 151, 5, 5, paper)
  }
  if (m) {
    p.c.save()
    p.c.translate(568, 110)
    p.c.rotate(-0.16)
    p.fill(-65, -29, 130, 58, berry)
    p.fill(-62, -26, 124, 52, paper)
    p.text(seasons[season], 0, -10, 25, berry, 'center', 112)
    p.text('Day ' + m.day, 0, 12, 24, berry, 'center', 112)
    p.c.restore()
  }
  p.lines(
    m
      ? stories[i]
      : 'I’m trying on the ' +
          souvenirs[i].toLowerCase() +
          ' hat! I’ll write to you from ' +
          title +
          ' when our passport gets a stamp.',
    425,
    192,
    322,
    21,
    29
  )
  p.fill(425, 376, 322, 2, '#ebc899')
  p.text('With love,', 425, 404, 26, navy)
  p.text(actor.profile.name, 426, 443, 42, berry, 'left', 315)
}
export async function saveMap(t: Tank) {
  const canvas = document.createElement('canvas'),
    k = t.keeper
  const p = new Press(canvas, 960, 850, 3)
  const sheet = new Tile(w, h)
  paintMap(
    sheet,
    -1,
    places.map(() => 'open'),
    0.38
  )
  p.fill(0, 0, 960, 850, ink)
  p.fill(6, 6, 948, 838, '#64c9d6')
  p.fill(14, 14, 932, 822, paper)
  p.fill(21, 21, 918, 808, '#f1c695')
  p.fill(24, 24, 912, 802, paper)
  p.text('Island passport', 63, 59, 46, navy)
  p.text(t.aquarium, 895, 59, 39, berry, 'right', 473)
  p.fill(60, 88, 840, 440, ink)
  p.c.drawImage(sheet.canvas(), 64, 92, 832, 432)
  for (const [i, [x, y]] of coordinates.entries()) {
    const mark = markAt(k, i)
    const sx = x * 2 + 9,
      sy = y * 2 + 49
    p.fill(sx - 15, sy - 15, 30, 30, ink)
    p.fill(sx - 12, sy - 12, 24, 24, mark ? '#8ef2ab' : '#fff3b6')
    p.text(String(i + 1), sx, sy + 1, 23, ink, 'center', 23)
    const u = 144 + 168 * (i % 5),
      v = 610 + 124 * Math.floor(i / 5)
    p.fill(u - 80, v - 65, 160, 114, mark ? '#b2e4cd' : '#f6dba8')
    p.fill(u - 78, v - 63, 156, 110, mark ? '#e3fbde' : '#fff1d2')
    p.text(i + 1 + '. ' + places[i].name, u, v - 48, 24, navy, 'center', 152)
    if (mark) {
      p.fish(t.roster[mark.fish], u, v - 5, 59, false, false, islandHat(i))
      p.sprite(motifs.tick, u + 58, v - 11, 27)
      p.text(t.roster[mark.fish].profile.name, u, v + 34, 22, teal, 'center', 145)
    } else {
      p.sprite(hats[islandHat(i)], u, v - 5, 53)
      p.text(souvenirs[i], u, v + 34, 22, berry, 'center', 145)
    }
  }
  p.text('CORAL HAVEN', 63, 805, 24, navy)
  p.sprite(motifs.heart, 480, 802, 24)
  p.text(k.passport.length + ' / ' + places.length + ' stamps', 897, 805, 26, berry, 'right')
  const blob = await new Promise<Blob | null>((f) => canvas.toBlob(f, 'image/png'))
  canvas.width = canvas.height = 0
  if (!blob) throw Error()
  download(blob, 'Coral-Haven-Island-Map.png')
}
