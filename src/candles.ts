import { Tile, hex } from './pixels.ts'
import { clamp } from './math.ts'
import { backdrop } from './landscape.ts'
import { seasonMap, seasons } from './seasons.ts'
import { places } from './scenery.ts'
import { flavorArt } from './tea.ts'
import { nameOf, btn, pushed, portrait } from './cards.ts'
import { motif, motifs } from './keepsakes.ts'
import { personalSprite } from './anatomy.ts'
import { icon } from './icons.ts'
import { download } from './files.ts'
import { Press } from './post.ts'
import { partyHats, frosting, backdropParty, board, partyWidth as w, partyHeight as h } from './partyart.ts'
import { anniversary, occasion, canHost, type Invitation, type Party } from './party.ts'
import type { Fish, Tank } from './tank.ts'

const colors = ['Honey', 'Vanilla', 'Mint', 'Berry']
const { sin, cos, round } = Math
class Picture {
  tile = new Tile(w, h)
  layer = document.createElement('canvas')
  brush = this.layer.getContext('2d')!
  image = this.brush.createImageData(w, h)
  p: Press
  frame = -1
  constructor(canvas: HTMLCanvasElement) {
    this.layer.width = w
    this.layer.height = h
    this.p = new Press(canvas, w, h, 1)
  }
  show() {
    this.tile.rgba(this.image.data)
    this.brush.putImageData(this.image, 0, 0)
    this.p.c.drawImage(this.layer, 0, 0)
  }
  paint(t: Tank, f: Fish, photo: Party, time: number, seconds: number) {
    const p = this.p
    p.c.drawImage(backdrop(seasonMap(photo.place, photo.season)), 0, 0, 480, 232, 0, 0, w, h)
    p.fill(0, 0, w, h, '#25205b23')
    backdropParty(this.tile, time)
    this.show()
    const cut = seconds >= 0
    const jump = cut ? clamp(1 - seconds * 0.46) : 0
    for (const [i, id] of [...photo.guests, f.id].entries()) {
      const target = t.roster[id],
        star = i === 2
      const a = time * 1.68 + i * 1.6
      const x = round((star ? 180 : i ? 280 : 80) + cos(a * 0.67) * (star ? 4 : 6)),
        y = round((star ? 67 : 85) + sin(a) * 3 - jump * (5 + 4 * sin(a * 3)))
      const shape = personalSprite(target.kind, target.profile.genes).normal
      const scale = Math.min(star ? 80 : 71, ((star ? 61 : 55) * shape.w) / shape.h)
      const flip = star ? target.id % 2 !== 0 : i === 0
      const happy = (seconds > 0.11 && seconds < 1.82) || (cut && Math.cos(a * 0.64) > 0.977)
      p.fish(
        { ...target, profile: { ...target.profile, hat: -1, ribbon: undefined } },
        x,
        y,
        round(scale),
        happy,
        flip
      )
      const top = y - (scale * 0.358 * shape.h) / shape.w
      p.sprite(
        partyHats[star ? 0 : i + 1],
        x + (flip ? 1 : -1) * scale * 0.107,
        top - (star ? 7 : 6),
        star ? 26 : 21
      )
      if (cut)
        p.sprite(
          motifs.heart,
          x + (star ? 52 : i ? -35 : 35),
          y - (star ? 21 : 27) + 3 * cos(a),
          round(13 + sin(a))
        )
    }
    board(this.tile, time, photo.icing, seconds)
    this.show()
  }
}
const pictures = new WeakMap<HTMLCanvasElement, Picture>()
export function partyFrame(root: HTMLElement, t: Tank, f: Fish, d: Invitation) {
  const canvas = root.querySelector<HTMLCanvasElement>('.cake-view canvas')
  if (!canvas) return
  let picture = pictures.get(canvas)
  if (!picture) {
    picture = new Picture(canvas)
    pictures.set(canvas, picture)
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const seconds = d.open ? -1 : reduced ? 2.65 : t.frameTime - d.start
  const frame = reduced ? 0 : Math.floor(t.frameTime * (seconds >= 0 && seconds < 5 ? 15 : 7))
  if (frame === picture.frame) return
  picture.frame = frame
  picture.paint(t, f, d.photo, reduced ? 0 : t.frameTime, seconds)
}
function mini(t: Tank, id: number, seat: number) {
  const g = t.roster[id]
  return btn(
    'seat',
    portrait(g) + '<span>' + nameOf(g) + '</span>' + motif('pen'),
    seat,
    'game-btn',
    false,
    'aria-label="Choose guest ' + (seat + 1) + ' · ' + nameOf(g) + '"'
  )
}
function guestList(t: Tank, p: Party) {
  return p.guests.map((id) => t.roster[id].profile.name).join(' & ')
}
export function partyRoom(t: Tank, f: Fish, d: Invitation) {
  const p = d.photo
  const list = f.profile.parties ?? []
  const day = t.eco.day
  const index = list.findIndex((g) => g.day === p.day)
  const ready = canHost(f, day)
  const cake = colors[p.icing] + ' cake'
  const option = colors
    .map((label, i) =>
      btn(
        'icing',
        flavorArt[i].svg('charm') + '<span>' + label + '</span>',
        i,
        'game-btn',
        false,
        pushed(p.icing === i)
      )
    )
    .join('')
  const status = d.open
    ? 'Choose two guests and a cake. Tap the candle to make a wish.'
    : 'Next reef birthday · Day ' + anniversary(f, day)
  const photo = `<canvas aria-hidden="true" width="${w}" height="${h}"></canvas>`
  const cast = `<div class="party-names">${p.guests.map((id) => btn('profile', nameOf(t.roster[id]), id, 'game-btn')).join('')}</div>`
  const where = `${places[p.place].name} · ${seasons[p.season]} · Day ${p.day}`
  const past =
    list.length === 0
      ? ''
      : d.open
        ? btn('party-photo', 'Party photos', list.length - 1, 'game-btn')
        : `<div class="photo-steps">
   ${btn('party-photo', icon('ArrowLeft', 16), index - 1, 'small-sq', index < 1, 'aria-label="Previous party"')}
   <span>${index + 1} / ${list.length}</span>
   ${btn('party-photo', icon('ChevronRight', 16), index + 1, 'small-sq', index + 1 >= list.length, 'aria-label="Next party"')}
 </div>`
  const banner = occasion(f, d.open ? day : p.day)
  return `<div class="party-head"><h3>${nameOf(f)}</h3><b>${banner}</b></div>
 ${d.open ? btn('wish-party', photo, '', 'cake-view', false, 'aria-label="Blow out the candle"') : `<div class="cake-view">${photo}</div>`}
 <p class="party-info">${d.open ? status : where}</p>
 ${
   d.open
     ? `<div class="party-picks">${p.guests.map((id, i) => mini(t, id, i)).join('')}</div>
 <div class="party-flavors">${option}</div>`
     : `<div class="party-date"><span>${flavorArt[p.icing].svg('charm')}${cake} with</span>${cast}</div>`
 }
 <div class="btn-row party-row">
   ${past}
   ${
     d.open
       ? btn('wish-party', motif('spark') + 'Make a wish', '', 'game-btn gold')
       : btn('party-save', motif('album') + 'Save photo', '', 'game-btn mint') +
         (ready
           ? btn('party', 'New party', f.id, 'game-btn gold')
           : btn('party-replay', 'Replay', '', 'game-btn'))
   }
 </div>
 <p class="book-note">${d.open ? 'Free party · Three friendship points for the host and one per guest.' : ready ? 'Ready for another celebration!' : status}</p>`
}

export async function saveParty(t: Tank, f: Fish, d: Invitation) {
  if (d.open) return
  const canvas = document.createElement('canvas')
  const shot = document.createElement('canvas')
  const photo = d.photo,
    icing = hex(frosting(photo.icing))
  const p = new Press(canvas, 800, 562, 3)
  const ink = '#342551',
    honey = '#e98e46',
    berry = '#952c56'
  p.fill(0, 0, 800, 562, ink)
  p.fill(6, 6, 788, 550, icing)
  p.fill(14, 14, 772, 534, '#fff7e2')
  for (const edge of [0, 1]) {
    for (let n = 0; n < 32; n++) p.fill(26 + 24 * n, 22 + edge * 514, 6, 5, n % 2 ? icing : honey)
    for (let n = 0; n < 20; n++) p.fill(21 + 751 * edge, 36 + 26 * n, 6, 5, n % 2 ? icing : honey)
  }
  p.sprite(partyHats[0], 62, 58, 36)
  p.text(occasion(f, photo.day), 97, 60, 37, berry, 'left', 290)
  p.text(f.profile.name, 706, 60, 42, ink, 'right', 294)
  p.sprite(motifs.heart, 738, 60, 31)
  p.fill(36, 86, 728, 356, ink)
  new Picture(shot).paint(t, f, photo, 1.6, 2.65)
  p.c.drawImage(shot, 40, 90, 720, 348)
  p.sprite(flavorArt[photo.icing], 63, 472, 36)
  p.text(colors[photo.icing] + ' cake with ' + guestList(t, photo), 90, 476, 34, ink, 'left', 665)
  p.text(
    places[photo.place].name + ' · ' + seasons[photo.season] + ' · Day ' + photo.day,
    45,
    514,
    25,
    '#34598e',
    'left',
    540
  )
  p.text('CORAL HAVEN', 756, 514, 25, berry, 'right', 150)
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'))
  canvas.width = canvas.height = shot.width = shot.height = 0
  if (!blob) throw Error()
  download(blob, 'Coral-Haven-Party-' + (f.id + 1) + '-Day-' + photo.day + '.png')
}
