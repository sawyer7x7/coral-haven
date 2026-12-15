import { mascot } from './art.ts'
import { motifs } from './keepsakes.ts'
import { Press } from './post.ts'
import { download } from './files.ts'
import { Tile, tint, snow, ink } from './pixels.ts'
import { anatomy, personalSprite } from './anatomy.ts'
import { fieldArt, habitatArt } from './fieldart.ts'
import { fieldTitles } from './fishwatch.ts'
import type { FieldNote } from './keeper.ts'
import type { Tank } from './tank.ts'
import { random } from './math.ts'
import { catalog } from './catalog.ts'
import { skies } from './ecology.ts'
import { places } from './scenery.ts'
import { species, isTiny } from './species.ts'
import { motif } from './keepsakes.ts'
import { btn, bookNote, pushed, nameOf, proceed, cost } from './cards.ts'

const palette = [
  [0x9af7ff, 0x359ddd, 0x284db7, 0x11225f, 0x29d9be, 0xfec38a],
  [0xffefa3, 0xff9b88, 0x944393, 0x39296f, 0xdd55a5, 0xffca84],
  [0x717fea, 0x424ca8, 0x242361, 0x15123b, 0x40aaac, 0x9681df],
  [0xa7ffe0, 0x33c5c2, 0x1265ab, 0x132759, 0xa1dd34, 0xffdc7b],
  [0xe4ccff, 0x8b8deb, 0x5350bb, 0x242261, 0xf873a0, 0xffc17e]
]
// An illustrated entry follows the first witness through name changes,
// school moves and new families. Its water is lit by the time of the sighting.
export function fieldPicture(t: Tank, kind: number, n?: FieldNote) {
  const page = new Tile(104, 52)
  const tone = !n
    ? [3, 2, 0, 4, 1, 3, 1, 0, 4, 2, 3, 0, 1, 4, 3, 0, 1, 4, 3][kind]
    : n.minute < 326 || n.minute >= 1170
      ? 2
      : n.minute < 434 || n.minute >= 1020
        ? 1
        : n.season !== undefined
          ? [4, 3, 1, 0][n.season]
          : [0, 3, 4, 4, 1, 2, 0, 3, 1, 3][n.place]
  const [light, sea, depth, shade, leaf, sand] = palette[tone]
  const rng = random(4082 + kind * 5013)
  const paint = n ? personalSprite(kind, t.roster[n.fish].profile.genes) : anatomy[kind]
  for (let y = 0; y < 52; y++) {
    const c = y < 17 ? tint(light, sea, y / 17) : tint(sea, depth, (y - 17) / 35)
    page.span(0, 103, y, c)
    for (const [u, w] of [
      [15, 13],
      [32, 3],
      [74, 7],
      [83, 3]
    ]) {
      const dx = Math.floor(y * 0.52)
      page.span(u - dx, u + w - dx, y, tint(c, light, 0.19))
    }
  }
  for (let i = 0; i < 50; i++) {
    const x = Math.floor(104 * rng()),
      y = Math.floor(35 * rng())
    const c = tint(page.get(x, y), snow, 0.25 + rng() * 0.62)
    page.pixel(x, y, c)
    if (y < 5) page.span(x, x + rng() * 8, y, c)
  }
  for (let i = 0; i < 18; i++) {
    const x = Math.floor(rng() * 104)
    const y = 45 - Math.floor(rng() * 9)
    page.line(x, y, x, 45, tint(depth, shade, 0.3), 2)
    page.line(x, y + 5, x + 3, y + 2, tint(depth, shade, 0.3), 1)
  }
  page.poly([0, 38, 20, 41, 44, 45, 68, 44, 96, 40, 103, 41, 103, 51, 0, 51], sand)
  for (let i = 0; i < 80; i++) {
    const x = Math.floor(rng() * 104),
      y = 41 + Math.floor(rng() * 10)
    if (page.get(x, y) === sand) page.span(x, x + rng() * 4, y, tint(sand, rng() < 0.45 ? snow : shade, 0.31))
  }
  function fern(x: number, w: number) {
    for (let j = 0; j < 6; j++) {
      const yaw = rng() - 0.5,
        base = 45 + Math.floor(rng() * 6)
      const height = 8 + Math.floor(rng() * w)
      const shape = [x, base, x + yaw * 13, base - height * 0.53, x + yaw * 10 - 2, base - height]
      page.path(shape, shade, 2)
      page.path(shape, tint(leaf, shade, (j % 3) * 0.22), 1)
      page.line(shape[2] - 1, shape[3], shape[4] - 1, shape[5], tint(leaf, snow, 0.48))
    }
    page.oval(x, 51, 10, 4, shade)
  }
  fern(4, 21)
  fern(100, 27)
  if (kind % 3 !== 0) fern(86, 9)
  function bubble(x: number, y: number, r: number) {
    page.oval(x, y, r, r, snow)
    if (r > 1) page.oval(x, y, r - 1, r - 1, tint(sea, light, 0.44))
    page.pixel(x - r + 1, y - 1, 0xffffff)
  }
  for (const [x, y] of [
    [19, 9],
    [81, 16],
    [77, 9],
    [39, 16]
  ]) {
    const r = 1 + Math.floor(rng() * 2)
    if (kind === 13) {
      page.line(x - 2, y, x + 2, y, snow)
      page.line(x, y - 2, x, y + 2, snow)
    } else bubble(x, y, r)
  }
  const art = habitatArt[kind]
  if (isTiny(kind)) {
    for (let i = 0; i < 6; i++) page.paste(fieldArt[art], 16 + rng() * 19, 16 + rng() * 21)
  } else if (art >= 0) {
    const tile = fieldArt[art]
    if (kind === 14 || kind === 17) {
      page.paste(tile, 27 - Math.floor(tile.w / 2), 1)
      if (kind === 17)
        for (let i = 0; i < 9; i++) bubble(21 + (i % 4) * 4, 13 + Math.floor(i / 4) * 4, 1 + (i % 2))
    } else {
      page.oval(kind === 18 ? 55 : 30, 46, 11, 1, tint(sand, shade, 0.45))
      page.paste(tile, (kind === 18 ? 55 : 29) - Math.floor(tile.w / 2), 47 - tile.h)
    }
  } else if (kind !== 13) {
    for (let i = 0; i < 6; i++) bubble(25 + Math.floor(rng() * 8), 11 + i * 6, 1 + Math.floor(rng() * 3))
  }
  const swimmer = kind === 1 ? paint.closed : paint.normal
  if (isTiny(kind)) {
    page.paste(swimmer, 60, 10)
    page.paste(swimmer, 67, 29)
    page.paste(swimmer, 44, 21)
  } else page.paste(swimmer, 56 - Math.floor(swimmer.w / 2), 23 - Math.floor(swimmer.h / 2))
  if (kind === 1) {
    page.stamp(69, 6, ['xxxxx', '...x.', '..x..', '.x...', 'xxxxx'], { x: ink })
  }
  return page
}
const preview = new Map<number, string>()
const saved = new WeakMap<FieldNote, string>()
function picture(t: Tank, kind: number, n?: FieldNote) {
  let url = n ? saved.get(n) : preview.get(kind)
  if (!url) {
    url = fieldPicture(t, kind, n).canvas().toDataURL('image/png')
    if (n) saved.set(n, url)
    else preview.set(kind, url)
  }
  return `<img class="field-pic" width="104" height="52" alt="" src="${url}" draggable="false">`
}

export function allNotes(t: Tank) {
  const notes = t.keeper.fieldNotes
  const cells = species
    .map((s, i) => {
      const n = notes.find((e) => e.kind === i)
      const owned = t.roster.some((f) => f.kind === i)
      const badge = n?.watched ? 'Watched' : n ? 'Spotted' : owned ? 'Look closer' : 'In shop'
      return btn(
        'field-kind',
        `<span class="field-image">${picture(t, i, n)}<span>${n?.watched ? motif('level') : n ? motif('tick') : String(i + 1).padStart(2, '0')}</span></span>
    <strong>${fieldTitles[i]}</strong><span>${s.name}</span><small>${badge}</small>`,
        i,
        'field-tile' + (n?.watched ? ' studied' : n ? ' seen' : owned ? '' : ' unknown')
      )
    })
    .join('')
  return `<div class="goal-summary"><span>Spotted · ${notes.length} / ${species.length}</span><span>Watched · ${notes.filter((q) => q.watched).length} / ${species.length}</span></div>
   ${bookNote('Your reef records the first sighting of each habit. Watch one up close to earn 5 shells for that species.')}
   <div class="field-grid">${cells}</div>`
}
function clock(m: number) {
  const hour = Math.floor(m / 60)
  return (hour % 12 || 12) + ':' + String(m % 60).padStart(2, '0') + (hour < 12 ? ' AM' : ' PM')
}
export function entry(t: Tank, i: number) {
  const s = species[i],
    n = t.keeper.fieldNotes.find((e) => e.kind === i)
  const record = n ? t.roster[n.fish] : null
  const hero = record?.swimming ? record : t.fish.find((f) => f.kind === i)
  const known = record ?? hero ?? t.roster.find((f) => f.kind === i)
  const offer = catalog.find((p) => p.fish?.kind === i)!
  const found =
    record && n
      ? `<div class="field-found"><strong>${motif('album')}First spotted · ${nameOf(record)}</strong>
    <p>Day ${n.day} · ${clock(n.minute)} · ${skies[n.sky]} · ${places[n.place].name}</p></div>`
      : bookNote(
          known
            ? 'Try a close-up or let your reef record this habit over time.'
            : 'Meet this species in the shell shop.'
        )
  const action = hero
    ? btn('watch-habit', motif('spark') + 'Watch ' + nameOf(hero), hero.id, 'game-btn mint')
    : known
      ? btn('profile', 'Visit ' + nameOf(known), known.id, 'game-btn mint')
      : btn('item', 'See in shop ' + cost(offer.price), offer.id, 'game-btn gold')
  return `<div class="field-entry">
  <div class="field-plate">${picture(t, i, n)}<h3>${fieldTitles[i]}</h3></div>
  <div class="field-text">
  <h4>${s.name}</h4>
  <p>${s.habit}</p>
  <div class="guide-fact"><b>${s.latin}</b> · ${s.diet}<p>${s.fact}</p></div></div>
  </div>${found}
  <div class="btn-row field-links">
  ${action}
  ${hero || !known ? '' : bookNote('Move this fish to the reef for a close-up.')}
  ${hero && known ? btn('profile', proceed('Fish profile'), known.id, 'game-btn') : ''}
  </div>
  ${n?.watched ? `<div class="field-stamp">${motif('level')}Watched · 5 shells earned</div>` : hero ? bookNote('Watch until the habit begins for 5 shells. Feeding ends a close-up.') : ''}`
}

export type PrintSize = 'Card' | 'Wide' | 'Tall'
const inkBlue = '#262055',
  cream = '#fff5d7',
  seaBlue = '#215682',
  rose = '#a3345e'
export function fieldPress(size: PrintSize, i: number) {
  const action = (label: PrintSize) =>
    btn('field-size', label, label, 'game-btn', false, pushed(label === size))
  const card = size === 'Card',
    tall = size === 'Tall'
  return `<div class="field-print"><div class="btn-row">${i >= 0 ? action('Card') : ''}${action('Wide')}${action('Tall')}</div>
  <img alt="${card ? fieldTitles[i] + ' card' : 'Species poster'}" class="field-proof ${tall ? 'tall' : ''}" width="${tall ? 1080 : card ? 800 : 1920}" height="${tall ? 1920 : card ? 500 : 1080}">
  <div class="btn-row">${btn('save-field', motif('album') + 'Save PNG', '', 'game-btn mint')}
  <span>${card ? '1600 × 1000' : tall ? '2160 × 3840' : '3840 × 2160'}</span></div>
  ${bookNote(card ? 'First sighting details appear on your card once your reef has a record.' : 'A star marks each habit you’ve watched up close.')}</div>`
}
export function fieldSheet(c: HTMLCanvasElement, t: Tank, size: PrintSize, i: number, preview = false) {
  const notes = t.keeper.fieldNotes
  if (size === 'Card') {
    const p = new Press(c),
      s = species[i],
      n = notes.find((q) => q.kind === i)
    p.border()
    p.text('FIELD NOTES    /    ' + String(i + 1).padStart(2, '0'), 54, 62, 28, rose)
    p.text(t.aquarium, 744, 62, 28, seaBlue, 'right', 435)
    p.fill(52, 99, 424, 216, inkBlue)
    p.sprite(fieldPicture(t, i, n), 264, 207, 416)
    p.text(fieldTitles[i], 264, 352, 54, inkBlue, 'center', 426)
    p.text(s.name, 502, 122, 34, inkBlue, 'left', 246)
    p.text(s.latin, 502, 157, 17, rose, 'left', 250, 'Pixel')
    const end = p.lines(s.habit, 502, 194, 246, 17, 21)
    p.fill(502, end + 5, 242, 3, '#f3bd82')
    p.lines(s.fact, 502, end + 27, 246, 16, 19)
    p.fill(50, 413, 702, 4, '#ecbb89')
    if (n) {
      p.sprite(n.watched ? motifs.level : motifs.album, 72, 447, 31)
      p.text(t.roster[n.fish].profile.name, 104, 448, 29, inkBlue, 'left', 193)
      p.text(
        'Day ' + n.day + ' · ' + clock(n.minute) + ' · ' + skies[n.sky] + ' · ' + places[n.place].name,
        744,
        448,
        21,
        seaBlue,
        'right',
        432,
        'Pixel'
      )
    } else {
      p.sprite(mascot(), 70, 447, 39)
      p.text('Coral Haven', 102, 448, 31, seaBlue)
      p.text(s.diet, 745, 448, 29, rose, 'right', 400)
    }
    return
  }
  const tall = size === 'Tall',
    w = tall ? 1080 : 1920,
    h = tall ? 1920 : 1080
  const p = new Press(c, w, h, preview ? 1 : 2)
  const cols = tall ? 4 : 5
  const width = tall ? 240 : 352,
    height = tall ? 352 : 240
  p.fill(0, 0, w, h, inkBlue)
  p.fill(7, 7, w - 14, h - 14, '#eeab77')
  p.fill(12, 12, w - 24, h - 24, '#ffdb9e')
  // The ruled paper and stamped stars are part of the picture.
  for (let j = 30; j < h - 12; j += 26) p.fill(13, j, w - 26, 2, '#f6c58b')
  for (let j = 0; j <= species.length; j++) {
    const x = (tall ? 24 : 32) + (j % cols) * (width + 24),
      y = (tall ? 32 : 21) + Math.floor(j / cols) * (height + 24)
    const mid = x + width / 2
    p.fill(x, y + 7, width, height, inkBlue)
    p.fill(x - 4, y + 6, width + 8, height - 12, inkBlue)
    p.fill(x, y, width, height, inkBlue)
    p.fill(x + 1, y + 5, width - 2, height - 10, cream)
    p.fill(x + 6, y + 1, width - 12, height - 2, cream)
    p.fill(x + 6, y + height - 6, width - 12, 5, '#eeaa80')
    if (!j) {
      p.sprite(mascot(), mid, y + (tall ? 65 : 46), tall ? 94 : 68)
      for (const d of [-1, 1]) p.sprite(motifs.level, mid + d * 85, y + (tall ? 62 : 43), tall ? 32 : 33)
      p.text('Field notes', mid, y + (tall ? 148 : 104), tall ? 61 : 65, inkBlue, 'center', width - 26)
      p.text(t.aquarium, mid, y + (tall ? 194 : 142), tall ? 27 : 26, rose, 'center', width - 40, 'Pixel')
      p.fill(x + 24, y + (tall ? 231 : 166), width - 48, 3, '#ecbb89')
      p.text(
        'Spotted  ' + notes.length + '     Watched  ' + notes.filter((q) => q.watched).length,
        mid,
        y + (tall ? 260 : 183),
        tall ? 26 : 25,
        seaBlue,
        'center',
        width - 40
      )
      p.text('CORAL HAVEN', mid, y + height - 24, 22, rose, 'center')
      continue
    }
    const kind = j - 1,
      n = notes.find((v) => v.kind === kind)
    const pictureWidth = tall ? 212 : 272,
      top = y + (tall ? 32 : 12),
      bottom = top + pictureWidth / 2
    p.fill(mid - pictureWidth / 2 - 3, top - 3, pictureWidth + 6, pictureWidth / 2 + 6, inkBlue)
    p.sprite(fieldPicture(t, kind, n), mid, top + pictureWidth / 4, pictureWidth)
    p.text(fieldTitles[kind], mid, bottom + (tall ? 42 : 21), tall ? 41 : 35, inkBlue, 'center', width - 30)
    p.text(
      species[kind].name,
      mid,
      bottom + (tall ? 85 : 46),
      tall ? 20 : 18,
      rose,
      'center',
      width - 27,
      'Pixel'
    )
    p.fill(x + 20, y + height - (tall ? 86 : 36), width - 40, 3, '#f1c189')
    if (n) {
      p.sprite(n.watched ? motifs.level : motifs.album, x + (tall ? 29 : 35), y + height - (tall ? 61 : 21), 22)
      p.text(
        t.roster[n.fish].profile.name,
        x + (tall ? 50 : 55),
        y + height - (tall ? 59 : 20),
        tall ? 26 : 22,
        seaBlue,
        'left',
        width - (tall ? 68 : 160)
      )
      p.text(
        'Day ' + n.day,
        tall ? mid : x + width - 24,
        y + height - (tall ? 29 : 20),
        tall ? 23 : 22,
        seaBlue,
        tall ? 'center' : 'right',
        91
      )
    } else
      p.text(
        species[kind].latin,
        mid,
        y + height - (tall ? 49 : 21),
        tall ? 18 : 15,
        '#885572',
        'center',
        width - 40,
        'Pixel'
      )
  }
}
export async function saveField(t: Tank, size: PrintSize, i: number) {
  const c = document.createElement('canvas')
  fieldSheet(c, t, size, i)
  const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/png'))
  c.width = c.height = 0
  if (!blob) throw Error()
  download(blob, 'Coral-Haven-Field-' + (size === 'Card' ? 'Note-' + (i + 1) : size) + '.png')
}
