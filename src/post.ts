import { seasonMap } from './seasons.ts'
import { rosettes } from './rosettes.ts'
import { activities, neighbors, spotNames } from './comfort.ts'
import type { Moment } from './comfort.ts'
import { friendArt } from './trinkets.ts'
import { decorSprites } from './keepsakes.ts'
import { buddyOf } from './buddies.ts'
import { seal } from './parcels.ts'
import { visitors } from './guests.ts'
import type { Memory } from './guests.ts'
import { btn, nameOf, pushed, safe } from './cards.ts'
import { icon } from './icons.ts'
import { motif } from './keepsakes.ts'
import { download } from './files.ts'
import { backdrop } from './landscape.ts'
import { glowArt } from './auras.ts'
import { personalSprite } from './anatomy.ts'
import { hats, motifs } from './keepsakes.ts'
import { letter } from './letters.ts'
import { word, options, growingTime } from './genetics.ts'
import { recipes, dishes, favoriteDish } from './tea.ts'
import { species, isTiny } from './species.ts'
import { places } from './scenery.ts'
import { bondMax } from './keeper.ts'
import type { Tile } from './pixels.ts'
import type { Fish, Tank } from './tank.ts'

export type Print = 'Portrait' | 'Family' | 'Letter' | 'Buddies' | 'Story'
const ink = '#262055',
  berry = '#ac3961',
  plum = '#604367',
  blue = '#244f88',
  cream = '#fff5d9',
  edge = '#e9c398'
const tileImages = new WeakMap<Tile, HTMLCanvasElement>()
function tiny(tile: Tile) {
  let img = tileImages.get(tile)
  if (!img) {
    img = tile.canvas()
    tileImages.set(tile, img)
  }
  return img
}

// Use the same coordinate system on a phone and a large display. All
// fonts, fish, fabric and stamp artwork are embedded in the game.
export class Press {
  c: CanvasRenderingContext2D
  constructor(owner: HTMLCanvasElement, width = 800, height = 500, resolution = 2) {
    owner.width = width * resolution
    owner.height = height * resolution
    this.c = owner.getContext('2d', { alpha: false })!
    this.c.imageSmoothingEnabled = false
    this.c.scale(resolution, resolution)
  }
  fill(x: number, y: number, w: number, h: number, color: string) {
    const c = this.c
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  border() {
    this.fill(0, 0, 800, 500, ink)
    this.fill(5, 5, 790, 490, '#f6cb85')
    this.fill(9, 9, 782, 482, cream)
    for (const edge of [0, 1]) {
      for (let i = 0; i < 30; i++)
        for (let j = 0; j < 3; j++)
          this.fill(12 + 26 * i + j * 3, 12 + edge * 467 + j * 3, 17, 3, (i + edge) % 2 ? '#68becb' : '#fd8092')
      for (let i = 0; i < 17; i++)
        for (let j = 0; j < 3; j++)
          this.fill(12 + edge * 767 + j * 3, 30 + i * 26 + j * 3, 3, 17, (i + edge) % 2 ? '#68becb' : '#fd8092')
    }
  }
  text(
    value: string,
    x: number,
    y: number,
    size: number,
    color = ink,
    align: CanvasTextAlign = 'left',
    w = 770,
    face = 'Jersey'
  ) {
    const c = this.c
    c.fillStyle = color
    c.textAlign = align
    c.textBaseline = 'middle'
    c.font = (face === 'Pixel' ? '500 ' : '400 ') + size + 'px ' + face + ', monospace'
    const span = c.measureText(value).width
    if (span > w)
      c.font =
        (face === 'Pixel' ? '500 ' : '400 ') +
        Math.max(12, Math.floor((size * w) / span)) +
        'px ' +
        face +
        ', monospace'
    c.fillText(value, x, y, w)
  }
  lines(s: string, x: number, y: number, width: number, size: number, gap: number) {
    const c = this.c
    c.font = '500 ' + size + 'px Pixel, monospace'
    let row = ''
    for (const word of s.split(' ')) {
      const next = row ? row + ' ' + word : word
      if (c.measureText(next).width <= width) row = next
      else {
        this.text(row, x, y, size, ink, 'left', width, 'Pixel')
        y += gap
        row = word
      }
    }
    if (row) {
      this.text(row, x, y, size, ink, 'left', width, 'Pixel')
      y += gap
    }
    return y
  }
  sprite(tile: Tile, x: number, y: number, width: number, flip = false) {
    const c = this.c
    const h = Math.round((width * tile.h) / tile.w)
    c.save()
    c.translate(Math.round(x), Math.round(y))
    if (flip) c.scale(-1, 1)
    c.drawImage(tiny(tile), -Math.round(width / 2), -Math.round(h / 2), width, h)
    c.restore()
  }
  fish(
    f: Fish,
    x: number,
    y: number,
    width: number,
    happy = false,
    flip = false,
    hat = f.profile.hat,
    ribbon = f.profile.ribbon
  ) {
    if (flip) {
      this.c.save()
      this.c.translate(x * 2, 0)
      this.c.scale(-1, 1)
    }
    const { genes: g } = f.profile
    const body = personalSprite(f.kind, g)
    const h = (width * body.normal.h) / body.normal.w
    const yy = y + (hat >= 0 ? width * 0.095 : 0)
    this.sprite(happy ? body.closed : body.normal, x, yy, width)
    const top = yy - h * (!isTiny(f.kind) ? 0.473 : 0.414)
    if (ribbon !== undefined)
      this.sprite(rosettes[ribbon], x + width * 0.178, yy + width * 0.068, Math.round(width * 0.215))
    if (hat >= 0) this.sprite(hats[hat], x - width * 0.171, top, Math.round(width * 0.386))
    if (g.glow[0])
      this.sprite(glowArt[g.glow[0] - 1], x + width * 0.427, top + width * 0.084, Math.round(width * 0.244))
    if (flip) this.c.restore()
  }
  stamp(day: number, guest?: Memory) {
    if (guest) this.sprite(seal(guest), 712, 75, 72)
    else {
      for (let j = 0; j < 6; j++) {
        this.fill(676 + j * 12, 39, 9, 73, edge)
        this.fill(674, 41 + j * 12, 73, 9, edge)
      }
      this.fill(680, 45, 61, 61, berry)
      this.fill(683, 48, 55, 55, '#ffb6ae')
      this.sprite(motifs.shell, 711, 75, 40)
    }
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 18; i++) {
        this.fill(626 + 4 * i, 80 + j * 7 + Math.round(2 * Math.cos(i * 0.59)), 4, 2, '#744078a8')
      }
    this.text('Day ' + day, 620, 58, 24, plum, 'right', 120)
  }
  printPhoto(f: Fish, place: number, happy: boolean, season: number) {
    this.fill(52, 58, 306, 396, edge)
    this.fill(46, 51, 306, 396, ink)
    this.fill(50, 55, 298, 388, '#fffef0')
    this.fill(61, 66, 276, 306, ink)
    const c = this.c
    c.drawImage(backdrop(seasonMap(place, season)), 60, 0, 280, 270, 65, 70, 268, 298)
    const a = !isTiny(f.kind) ? 204 : 187
    this.fish(f, 199, 217, a, happy)
    for (const [x, y, w] of [
      [90, 142, 21],
      [288, 122, 14],
      [306, 263, 20],
      [111, 302, 13]
    ]) {
      this.sprite(motifs.spark, x, y, w)
    }
    this.text(places[place].name, 199, 403, 33, blue, 'center', 251)
    this.fill(153, 40, 94, 26, '#ffaa7abe')
    this.fill(153, 43, 94, 3, '#ffce9a')
    this.fill(153, 59, 94, 3, '#f28173b0')
  }
  portrait(t: Tank, f: Fish) {
    const p = f.profile,
      g = p.genes
    this.text('CORAL HAVEN', 389, 60, 28, berry)
    this.text(p.name, 389, 120, 59, ink, 'left', 354)
    this.text(species[f.kind].name + ' · Gen ' + p.generation, 390, 165, 28, blue, 'left', 358)
    this.fill(390, 189, 354, 3, edge)
    const facts = [
      ['Personality', options.nature[g.nature[0]]],
      ['Scales', word('color', g.color[0], f.kind) + ' · ' + word('pattern', g.pattern[0], f.kind)],
      [p.mutation ? 'Mutation' : 'Glow', g.glow[0] ? word('glow', g.glow[0], f.kind) : 'None'],
      ['Favorite', recipes[favoriteDish(g)].name],
      [
        p.parents ? 'Parents' : 'Home since',
        p.parents ? p.parents.map((id) => t.roster[id].profile.name).join(' & ') : 'Day ' + p.born
      ]
    ]
    facts.forEach(([label, value], i) => {
      const y = 216 + i * 38
      this.text(label, 390, y, 22, plum)
      if (label === 'Parents' && value.length > 20) {
        p.parents!.forEach((id, j) =>
          this.text(t.roster[id].profile.name, 744, y - 9 + j * 17, 19, ink, 'right', 235)
        )
      } else this.text(value, 744, y, 25, ink, 'right', 235)
      this.fill(390, y + 19, 354, 2, edge)
    })
    const dish = dishes[favoriteDish(g)]
    this.sprite(dish, 719, 430, 62)
    this.text(p.bond === bondMax ? 'Best friends' : 'Friendship', 390, 427, 24, berry, 'left', 104)
    for (let i = 0; i < 5; i++) {
      const x = 520 + i * 32
      this.c.save()
      this.c.globalAlpha = 0.26
      this.sprite(motifs.heart, x, 426, 28)
      this.c.restore()
      this.c.save()
      this.c.beginPath()
      this.c.rect(x - 14, 407, Math.min(28, Math.max(0, p.bond - 4 * i) * 7), 39)
      this.c.clip()
      this.sprite(motifs.heart, x, 426, 28)
      this.c.restore()
    }
  }
  dear(f: Fish) {
    const l = letter(f)
    this.text('CORAL HAVEN', 389, 60, 28, berry)
    this.text('Dear keeper,', 389, 117, 42, blue)
    this.sprite(motifs.heart, 598, 116, 28)
    const y = this.lines(l.note, 390, 169, 360, 19, 25)
    const end = this.lines(l.closing, 390, y + 13, 360, 19, 25)
    this.text('Love, ' + f.profile.name, 390, Math.max(350, end + 16), 36, berry, 'left', 353)
    this.text(l.ps, 390, 424, 18, plum, 'left', 360, 'Pixel')
  }

  friends(t: Tank, f: Fish, b: Fish, place: number, happy: boolean, postage: number) {
    this.text('CORAL HAVEN', 56, 72, 30, berry)
    this.text('Swim buddies', 375, 72, 46, ink, 'center', 258)
    this.stamp(
      t.eco.day,
      t.keeper.stamps.find((m) => m.id === postage)
    )
    this.fill(45, 117, 710, 253, ink)
    this.c.drawImage(backdrop(seasonMap(place, t.eco.season)), 0, 48, 480, 168, 49, 121, 702, 245)
    this.fill(49, 121, 702, 245, '#33338c27')
    const width = (r: Fish) =>
      Math.round((!isTiny(r.kind) ? 218 : 154) * (0.64 + 0.36 * Math.min(1, r.age / growingTime)))
    this.fish(f, 239, 245, width(f), happy, true)
    this.fish(b, 561, 245, width(b), happy)
    this.sprite(motifs.heart, 400, 202, 47)
    for (const [x, y, s] of [
      [93, 197, 26],
      [335, 155, 18],
      [463, 296, 19],
      [713, 245, 21]
    ])
      this.sprite(motifs.spark, x, y, s)
    this.sprite(motifs.notes, 400, 422, 44)
    for (const [i, friend] of [f, b].entries()) {
      const x = i === 0 ? 213 : 587
      this.text(friend.profile.name, x, 402, 38, ink, 'center', 302)
      this.text(
        options.nature[friend.profile.genes.nature[0]] + ' · ' + species[friend.kind].name,
        x,
        441,
        24,
        blue,
        'center',
        298
      )
    }
  }
  moment(t: Tank, record: Moment, smile: boolean, postage: number) {
    const { spot, fish, place, day } = record
    const f = t.roster[fish],
      a = activities[spot]
    const item = spot < neighbors ? friendArt[spot] : decorSprites[spot - neighbors][0]
    this.stamp(
      day,
      t.keeper.stamps.find((m) => m.id === postage)
    )
    this.sprite(motifs.album, 69, 64, 42)
    this.text('COZY MOMENTS', 101, 62, 29, berry)
    this.text(spotNames[spot], 46, 119, 43, ink, 'left', 375)
    this.text(places[place].name, 747, 142, 27, blue, 'right', 270)
    this.fill(45, 156, 710, 192, ink)
    this.c.drawImage(backdrop(seasonMap(place, record.season ?? 0)), 0, 78, 480, 127, 49, 160, 702, 184)
    this.fill(49, 160, 702, 184, '#26214b24')
    this.fish(f, 264, 251, !isTiny(f.kind) ? 158 : 132, smile, true)
    this.sprite(item, 537, 255, Math.min(150, Math.floor((152 * item.w) / item.h)))
    this.sprite(
      a.motion === 'nap' ? glowArt[4] : a.motion === 'dance' ? motifs.notes : motifs.heart,
      401,
      220,
      38
    )
    for (const [x, y, s] of [
      [101, 218, 20],
      [382, 295, 17],
      [452, 205, 13],
      [677, 273, 26]
    ])
      this.sprite(motifs.spark, x, y, s)
    this.lines(f.profile.name + ' ' + a.line, 53, 379, 691, 20, 26)
  }
  family(t: Tank, f: Fish, place: number) {
    const center = 400,
      stem = '#8b5580'
    this.sprite(motifs.family, 68, 57, 43)
    this.text('CORAL HAVEN', 101, 57, 29, berry)
    this.text('Family of ' + f.profile.name, 752, 57, 37, ink, 'right', 452)
    this.fill(46, 87, 708, 323, ink)
    this.c.drawImage(backdrop(seasonMap(place, t.eco.season)), 0, 8, 480, 217, 50, 91, 700, 315)
    this.fill(50, 91, 700, 315, '#24225649')
    const frame = (r: Fish, x: number, y: number, main = false) => {
      const w = main ? 184 : 148
      this.fill(x - w / 2, y - 42, w, 91, ink)
      this.fill(x - w / 2 + 3, y - 39, w - 6, 84, main ? '#ffdc70' : cream)
      this.fish(r, x, y - 9, r.profile.hat >= 0 ? 56 : 65)
      this.text(r.profile.name, x, y + 29, 23, ink, 'center', w - 14)
    }
    const branch = (r: Fish, x: number, y: number, offset: number, depth: number) => {
      const parents = r.profile.parents
      const reach = depth === 0 ? 0 : offset
      if (parents && depth > 0) {
        this.fill(x - 3, y - 54, 6, 18, stem)
        this.fill(x - reach - 3, y - 54, reach * 2 + 6, 6, '#fff6bf')
        this.fill(x - 3, y - 51, 6, 17, '#fff6bf')
        parents.forEach((id, i) => {
          const xx = x + (i ? reach : -reach)
          this.fill(xx - 3, y - 64, 6, 13, '#fff6bf')
          branch(t.roster[id], xx, y - 104, offset / 2, depth - 1)
        })
      }
      frame(r, x, y, r === f)
    }
    const grandparents = f.profile.parents?.some((id) => t.roster[id].profile.parents)
    branch(f, center, grandparents ? 350 : 301, 168, 2)
    this.sprite(motifs.sprig, 68, 442, 35)
    this.text(species[f.kind].name + ' · Generation ' + f.profile.generation, 100, 442, 27, ink, 'left', 392)
    this.text(places[place].name + ' · Day ' + t.eco.day, 751, 442, 25, blue, 'right', 237)
  }
}
export function printCard(
  canvas: HTMLCanvasElement,
  t: Tank,
  f: Fish,
  place: number,
  kind: Print,
  happy = false,
  postage = -1,
  spot = -1
) {
  const press = new Press(canvas)
  press.border()
  if (kind === 'Story') {
    const record = t.keeper.moments.find((m) => m.spot === spot)
    if (record) {
      press.moment(t, record, happy, postage)
      return
    }
  }
  const friend = buddyOf(t, f)
  if (kind === 'Buddies' && friend) {
    press.friends(t, f, friend, place, happy, postage)
    return
  }
  if (kind === 'Family') {
    press.family(t, f, place)
    return
  }
  press.printPhoto(f, place, happy, t.eco.season)
  press.stamp(
    t.eco.day,
    t.keeper.stamps.find((m) => m.id === postage)
  )
  if (kind === 'Letter') press.dear(f)
  else press.portrait(t, f)
}

export function postPage(
  t: Tank,
  f: Fish,
  place: number,
  kind: Print,
  happy: boolean,
  postage = -1,
  spot = -1
) {
  const p = f.profile,
    l = letter(f)
  const modes: Print[] = ['Portrait', 'Family', 'Letter']
  const friend = buddyOf(t, f)
  if (friend) modes.push('Buddies')
  const locked = (kind === 'Family' && !p.parents) || (kind === 'Letter' && p.bond < bondMax)
  const title =
    kind === 'Story'
      ? ''
      : `<div class="book-tabs print-tabs">${modes
          .map((style) =>
            btn(
              'print-mode',
              (style === 'Letter' && p.bond < bondMax ? motif('lock') : '') + style,
              style,
              'tab',
              false,
              pushed(kind === style)
            )
          )
          .join('')}</div>`
  if (locked) {
    const child = t.roster
      .slice()
      .reverse()
      .find((h) => h.profile.parents?.includes(f.id))
    return (
      title +
      `<div class="empty post-locked">${motif(kind === 'Family' ? 'family' : 'heart')}
      ${
        kind === 'Family'
          ? `<p>${nameOf(f)} starts this family line. A hatchling’s card will show its parents and grandparents.</p>
        ${child ? btn('child-print', 'View ' + nameOf(child) + '’s card', child.id, 'game-btn gold') : btn('breed-with', motif('egg') + 'Nursery', '', 'game-btn mint')}`
          : `<p>Fill five friendship hearts to get a letter from ${nameOf(f)}. Give pats, play star toss or visit the reef café.</p>
        <h3>${p.bond} / ${bondMax}</h3>${btn('go', 'Visit café', 'cafe', 'game-btn gold')}`
      }</div>`
    )
  }
  const label =
    kind === 'Story'
      ? p.name + ' ' + activities[spot].line
      : kind === 'Buddies' && friend
        ? 'Swim buddies ' + p.name + ' and ' + friend.profile.name
        : kind === 'Letter'
          ? 'Letter from ' + p.name + '. ' + l.note + ' ' + l.closing + ' ' + l.ps
          : kind === 'Family'
            ? 'Family of ' +
              p.name +
              '. Parents ' +
              p.parents!.map((id) => t.roster[id].profile.name).join(' and ')
            : 'Portrait of ' + p.name + ', ' + species[f.kind].name
  const choose =
    t.keeper.places.length > 1 && kind !== 'Story'
      ? `<div class="place-choices">
    ${btn('paper', icon('ArrowLeft', 16), -1, 'small-sq', false, 'aria-label="Previous scene"')}<span>${places[place].name}</span>
    ${btn('paper', icon('ChevronRight', 16), 1, 'small-sq', false, 'aria-label="Next scene"')}</div>`
      : ''
  const guest = t.keeper.stamps.find((m) => m.id === postage)
  const current = guest ? visitors[guest.id][0] : 'Shell'
  const changeStamp =
    t.keeper.stamps.length && kind !== 'Family'
      ? btn(
          'stamp',
          (guest ? seal(guest).svg('charm') : motif('post')) + 'Stamp',
          '',
          'game-btn',
          false,
          'aria-label="Change stamp. Current stamp is ' + current + '"'
        )
      : ''
  return (
    title +
    `<img id="proof" width="1600" height="1000" alt="${safe(label)}">
     <div class="btn-row print-actions">${choose}
       ${kind === 'Letter' ? btn('go', 'Read', 'message', 'game-btn gold') : ''}
       ${kind !== 'Family' ? btn('pose', motif('heart') + (happy ? 'Smiling' : 'Smile'), '', 'game-btn', false, pushed(happy)) : ''}
       ${changeStamp}
       ${btn('print', motif('album') + 'Save PNG', '', 'game-btn mint')}</div>`
  )
}

export function proof(
  node: HTMLImageElement,
  t: Tank,
  f: Fish,
  place: number,
  kind: Print,
  happy: boolean,
  postage = -1,
  spot = -1
) {
  renderProof(node, (canvas) => printCard(canvas, t, f, place, kind, happy, postage, spot))
}
export function renderProof(node: HTMLImageElement, paint: (canvas: HTMLCanvasElement) => void) {
  const canvas = document.createElement('canvas')
  const draw = () => {
    if (!node.isConnected) return
    paint(canvas)
    node.src = canvas.toDataURL('image/png')
  }
  if (document.fonts.status === 'loading') void document.fonts.ready.then(draw)
  else draw()
}
export function downloadPrint(node: HTMLImageElement, f: Fish, kind: Print) {
  return downloadProof(node, `Coral-Haven-${kind}-${f.id + 1}.png`)
}
export function downloadProof(node: HTMLImageElement, filename: string) {
  if (!node?.src) return false
  const url = node.src.split(',')[1]
  if (!url) return false
  const bytes = Uint8Array.from(atob(url), (c) => c.charCodeAt(0))
  download(new Blob([bytes], { type: 'image/png' }), filename)
  return true
}

export function messagePage(f: Fish) {
  if (f.profile.bond < bondMax) return ''
  const l = letter(f)
  return `<article class="stationery">
    <div class="frank">${motif('shell')}</div>
    <h3>Dear keeper,</h3><p>${safe(l.note)}</p><p>${safe(l.closing)}</p>
    <h3>Love, ${nameOf(f)} ${motif('heart')}</h3>
    <p>${safe(l.ps)}</p>
  </article><div class="btn-row below">${btn('back', 'Back to keepsakes', '', 'game-btn mint')}</div>`
}
