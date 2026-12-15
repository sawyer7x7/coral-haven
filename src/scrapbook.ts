import { canHost } from './party.ts'
import { clockText } from './chrome.ts'
import { nameOf, safe, btn, pushed } from './cards.ts'
import { skies } from './ecology.ts'
import { trinkets, options } from './genetics.ts'
import { motifs, motif, hats, decorSprites, supplyTiles } from './keepsakes.ts'
import { friendArt } from './trinkets.ts'
import { neighbors, spotNames } from './comfort.ts'
import { dishes, recipes, favoriteDish } from './tea.ts'
import { rosettes } from './rosettes.ts'
import { themes } from './ribbons.ts'
import { backdrop } from './landscape.ts'
import { places } from './scenery.ts'
import { species } from './species.ts'
import { seasonMap, seasons } from './seasons.ts'
import { Press } from './post.ts'
import { download } from './files.ts'
import { memories, noteLimit, type EventId, type Memory } from './milestones.ts'
import type { Fish, Tank } from './tank.ts'

function label(m: Memory, f: Fish) {
  switch (m.event) {
    case 'welcome':
      return f.profile.origin === 'Hatched'
        ? 'Hatch day'
        : f.profile.origin === 'Adopted'
          ? 'Adoption day'
          : 'Welcome home'
    case 'meal':
      return 'A little bite'
    case 'pat':
      return 'A gentle pat'
    case 'snack':
      return recipes[m.detail].name
    case 'game':
      return 'Star toss'
    case 'hat':
      return trinkets[m.hat!]
    case 'buddy':
      return 'Swim buddies'
    case 'duet':
      return 'First duet'
    case 'child':
      return 'A new baby'
    case 'grown':
      return 'All grown up'
    case 'ribbon':
      return themes[m.detail].name
    case 'friend':
      return 'Best friends'
    case 'spot':
      return spotNames[m.detail]
    case 'habit':
      return 'Field trip'
    case 'family':
      return 'Family swim'
    case 'song':
      return 'Our song'
  }
}
function emblem(m: Memory) {
  switch (m.event) {
    case 'welcome':
      return motifs.egg
    case 'meal':
      return supplyTiles[0]
    case 'pat':
    case 'friend':
      return motifs.heart
    case 'snack':
      return dishes[m.detail]
    case 'game':
      return motifs.level
    case 'hat':
      return hats[m.hat!]
    case 'duet':
    case 'song':
      return motifs.notes
    case 'buddy':
    case 'family':
      return motifs.family
    case 'child':
      return motifs.crack
    case 'grown':
      return motifs.sprig
    case 'ribbon':
      return rosettes[m.detail]
    case 'spot':
      return m.detail < neighbors ? friendArt[m.detail] : decorSprites[m.detail - neighbors][0]
    case 'habit':
      return motifs.album
  }
}
function company(t: Tank, f: Fish, m: Memory): Fish[] {
  if (m.event === 'duet' || m.event === 'buddy' || m.event === 'child') return [t.roster[m.detail]]
  if (m.event === 'family' || (m.event === 'welcome' && f.profile.origin === 'Hatched'))
    return (f.profile.parents ?? []).map((id) => t.roster[id])
  return []
}
function caption(t: Tank, f: Fish, m: Memory) {
  const p = f.profile,
    name = p.name
  const friends = company(t, f, m)
    .map((g) => g.profile.name)
    .join(' and ')
  switch (m.event) {
    case 'welcome':
      if (friends)
        return `${friends} welcomed little ${name}.${p.mutation ? ' A ' + options.glow[p.genes.glow[0]] + ' glow appeared!' : ''}`
      if (p.origin === 'Drifted in')
        return `A current brought ${name} to the reef. There was just enough room in the school.`
      return p.origin === 'Adopted'
        ? `${name} came home from the shell shop and joined the family.`
        : `${name} was here when we opened our aquarium. One of our very first friends!`
    case 'meal':
      return `I spotted ${name} chasing a bite of food as it drifted through the water.`
    case 'pat':
      return `One tiny pat for ${name}. I could almost feel the little fins tickle my hand.`
    case 'snack':
      return `I made ${recipes[m.detail].name.toLowerCase()} for ${name}. ${m.detail === favoriteDish(p.genes) ? 'It turned out to be a favorite!' : 'We shared a quiet moment in the café.'}`
    case 'game':
      return `${name} and I played a round of star toss. Those little fins are quick!`
    case 'hat':
      return `${name} tried on the ${trinkets[m.hat!].toLowerCase()}. A perfect fit.`
    case 'buddy':
      return `${name} and ${friends} became swim buddies. Two sets of fins, ready for a big adventure.`
    case 'duet':
      return `I saw ${name} and ${friends} meet for a dance. They came nose to nose in the water.`
    case 'child':
      return `A baby named ${friends} hatched today. ${name} became a parent!`
    case 'grown':
      return `${name} has grown into those fins. I still remember the little face peeking out of the egg.`
    case 'ribbon':
      return `${name} earned a ribbon at the reef show. We saved a spot for it right here.`
    case 'friend':
      return `${name} and I filled all five hearts. We’re best friends now!`
    case 'spot':
      return `I caught ${name} taking a little detour. The ${spotNames[m.detail].toLowerCase()} was too tempting to swim past.`
    case 'habit':
      return `I followed ${name} to watch a little bit of reef life up close. ${species[f.kind].habit}`
    case 'family':
      return `${name} swam between ${friends}. Three little faces together at once.`
    case 'song':
      return `We changed a few notes of ${name}’s own song. The original tune is still tucked safely away.`
  }
}
function where(m: Memory) {
  return [
    m.place === undefined ? '' : places[m.place].name,
    m.season === undefined ? '' : seasons[m.season],
    m.sky === undefined ? '' : skies[m.sky]
  ]
    .filter(Boolean)
    .join(' · ')
}
function when(m: Memory) {
  return 'Day ' + m.day + (m.minute === undefined ? '' : ' · ' + clockText(m.minute / 60))
}
export function scrapbook(t: Tank, f: Fish, shown?: EventId, edit = false) {
  const list = memories(t, f)
  const m = list.find((s) => s.event === shown) ?? list[0]
  const page = list
    .map((record) =>
      btn(
        'kept',
        emblem(record).svg('charm') + `<span>${label(record, f)}<small>Day ${record.day}</small></span>`,
        record.event,
        'memory-slip',
        false,
        pushed(record === m)
      )
    )
    .join('')
  const note = f.profile.note ?? ''
  const pencil = edit
    ? `<div class="edit-name"><input type="text" id="new-name" autocomplete="off" placeholder="Write a note for this fish" maxlength="${noteLimit}" aria-label="Scrapbook note" value="${safe(note)}">
   ${btn('save-name', 'Save', '', 'game-btn mint')}${btn('edit', 'Cancel', '', 'game-btn')}</div>`
    : btn(
        'edit',
        motif('pen') +
          '<span id="pinned-note">' +
          safe(note || 'Write a note for ' + f.profile.name + '…') +
          '</span>',
        '',
        'scrap-pencil',
        false,
        'aria-label="Edit scrapbook note" aria-describedby="pinned-note"'
      )
  const friends = company(t, f, m)
    .map((g) => btn('profile', nameOf(g), g.id, 'game-btn mint'))
    .join('')
  const rel = friends ? `<div class="btn-row friends-kept">${friends}</div>` : ''
  return `<div class="scrap-highlight">
   <figure class="fish-snapshot"><img alt="Illustration of ${nameOf(f)}" id="milestone-photo" data-event="${m.event}" width="480" height="240"><figcaption>${where(m) || species[f.kind].name}</figcaption></figure>
   <div class="scrap-copy" aria-live="polite">
     <div class="scrap-who">${nameOf(f)} · Gen ${f.profile.generation}</div>
     <h3>${label(m, f)}</h3>
     <b>${when(m)}</b>
     <p>${safe(caption(t, f, m))}</p>${rel}
   </div>
 </div>
 <div class="scrap-note">${pencil}</div>
 <div class="scrap-head"><span>Milestones · ${list.length}</span>${btn('party', canHost(f, t.eco.day) ? 'Celebrate' : 'Party photos', f.id, 'game-btn gold') + btn('profile', 'Fish profile', f.id, 'game-btn') + btn('go', 'Family tree', 'family', 'game-btn')}</div>
 <div class="memory-cards"${edit ? ' inert' : ''}>${page}</div>
 ${list.length < 3 ? '<p class="book-note">Try a pat, a café recipe or a family swim. New moments appear here on their own.</p>' : ''}`
}

const ink = '#292153',
  paper = '#fffbea',
  coffee = '#714972',
  berry = '#af385e',
  ocean = '#1e537f'
function photograph(p: Press, t: Tank, f: Fish, m: Memory) {
  const c = p.c
  if (m.place !== undefined) {
    c.drawImage(backdrop(seasonMap(m.place, m.season ?? 0)), 0, 15, 480, 240, 0, 0, 480, 240)
    if (m.minute !== undefined) {
      const h = m.minute / 60
      if (h < 5.5 || h > 19.5) p.fill(0, 0, 480, 240, '#25115b73')
      else if (h < 7.5 || h > 16.9) p.fill(0, 0, 480, 240, '#e05a5840')
    }
    if (m.sky !== undefined && m.sky > 0) p.fill(0, 0, 480, 240, '#34448439')
  } else {
    for (let i = 0; i < 12; i++) p.fill(0, i * 20, 480, 20, i % 2 ? '#99e5de' : '#92deda')
  }
  // A hand-drawn memory uses the hat at the time of the event. Ribbons
  // only appear in an award portrait, so a new prize never rewrites a hatch.
  const draw = (g: Fish, x: number, y: number, width: number, flip = false) => {
    const main = g === f
    const ribbon = main && m.event === 'ribbon' ? m.detail : undefined
    const hat = main ? (m.hat ?? -1) : -1
    const copy = { ...g, profile: { ...g.profile, ribbon, hat } }
    p.fish(copy, x, y, width, main && ['friend', 'pat', 'grown'].includes(m.event), !flip)
  }
  const friends = company(t, f, m)
  if (friends.length === 2) {
    draw(friends[0], 119, 100, 155)
    draw(friends[1], 361, 100, 155, true)
    draw(f, 240, 163, 112)
    p.sprite(motifs.heart, 240, 66, 35)
  } else if (friends.length) {
    draw(f, 129, 127, 182)
    draw(friends[0], 359, 129, m.event === 'child' ? 122 : 178, true)
    p.sprite(m.event === 'duet' ? motifs.notes : motifs.heart, 246, 84, 37)
  } else if (m.event === 'snack' || m.event === 'game' || m.event === 'spot') {
    draw(f, 158, 124, 202)
    p.sprite(emblem(m), 353, 131, Math.min(113, Math.round((116 * emblem(m).w) / emblem(m).h)))
    p.sprite(motifs.heart, 271, 57, 31)
  } else {
    draw(f, 236, 120, 208)
    p.sprite(emblem(m), 384, 69, Math.round(51 * Math.min(1, emblem(m).w / emblem(m).h)))
  }
  for (const [x, y, size] of [
    [38, 175, 26],
    [58, 41, 18],
    [417, 183, 21],
    [454, 160, 11],
    [33, 54, 11],
    [324, 36, 12]
  ])
    p.sprite(motifs.spark, x, y, size)
}
export function snapshot(canvas: HTMLCanvasElement, t: Tank, f: Fish, event: EventId) {
  const m = memories(t, f).find((s) => s.event === event)
  if (m) photograph(new Press(canvas, 480, 240, 1), t, f, m)
}

// Break very long words too, and reduce the type only when a note does
// not fit the paper. This includes CJK text and multi-byte characters.
function paragraph(
  p: Press,
  value: string,
  x: number,
  y: number,
  width: number,
  space: number,
  size: number,
  shade = ink
) {
  const ctx = p.c
  for (let pt = size; pt >= 12; pt--) {
    const rows: string[] = []
    let line = ''
    ctx.font = '500 ' + pt + 'px Pixel, monospace'
    for (const word of value.split(' ')) {
      const trial = line ? line + ' ' + word : word
      if (ctx.measureText(trial).width <= width) {
        line = trial
        continue
      }
      if (line) {
        rows.push(line)
        line = ''
      }
      for (const ch of word) {
        if (ctx.measureText(line + ch).width > width) {
          rows.push(line)
          line = ''
        }
        line += ch
      }
    }
    if (line) rows.push(line)
    const lead = Math.round(pt * 1.32)
    if (rows.length * lead > space && pt > 12) continue
    for (let i = 0; i < rows.length; i++) p.text(rows[i], x, y + i * lead, pt, shade, 'left', width, 'Pixel')
    return
  }
}
export function memoryPage(canvas: HTMLCanvasElement, t: Tank, f: Fish, event: EventId) {
  const list = memories(t, f)
  const m = list.find((row) => row.event === event) ?? list[0]
  const others = list.filter((r) => r !== m)
  const count = others.length
  const bottom = 548 + Math.ceil(count / 3) * 92
  const p = new Press(canvas, 840, bottom + 58, 2)
  p.fill(0, 0, 840, bottom + 58, ink)
  p.fill(6, 6, 828, bottom + 46, '#f5bf89')
  p.fill(12, 12, 816, bottom + 34, paper)
  for (let y = 31; y < bottom + 30; y += 25) p.fill(16, y, 808, 2, '#d9ebda')
  for (let y = 32; y < bottom + 26; y += 42) {
    p.fill(22, y, 15, 17, ink)
    p.fill(25, y + 3, 9, 11, '#957b9a')
    p.fill(10, y + 3, 20, 10, '#43325e')
    p.fill(10, y + 3, 19, 4, '#dfbdd1')
  }
  p.fill(46, 19, 2, bottom + 20, '#f6c4b3')
  p.sprite(motifs.album, 80, 67, 46)
  p.text(f.profile.name + '’s scrapbook', 119, 62, 47, ink, 'left', 484)
  p.text(species[f.kind].name + ' · Gen ' + f.profile.generation, 794, 52, 27, ocean, 'right', 193)
  p.text(t.aquarium, 794, 81, 24, coffee, 'right', 194)
  p.fill(69, 124, 473, 280, '#dda878')
  p.fill(64, 117, 473, 280, ink)
  p.fill(68, 121, 465, 272, '#fffefa')
  p.c.save()
  p.c.translate(75, 128)
  p.c.scale(451 / 480, 224 / 240)
  p.c.beginPath()
  p.c.rect(0, 0, 480, 240)
  p.c.clip()
  photograph(p, t, f, m)
  p.c.restore()
  p.text(where(m) || when(m), 301, 374, 28, ocean, 'center', 437)
  p.fill(245, 107, 106, 25, '#f6b158dd')
  for (let i = 0; i < 6; i++) p.fill(250 + i * 18, 109, 8, 20, '#ffdf98b3')
  p.sprite(emblem(m), 582, 154, Math.round(48 * Math.min(1, emblem(m).w / emblem(m).h)))
  p.text(when(m), 620, 153, 24, coffee, 'left', 178)
  p.text(label(m, f), 559, 207, 41, berry, 'left', 243)
  paragraph(p, caption(t, f, m), 559, 247, 236, 158, 18)
  p.fill(66, 423, 734, 98, '#dba66b')
  p.fill(63, 418, 734, 97, '#ffebac')
  p.sprite(motifs.pen, 97, 459, 42)
  const note =
    f.profile.note ??
    'I met ' +
      f.profile.name +
      ' on day ' +
      f.profile.born +
      '. ' +
      options.nature[f.profile.genes.nature[0]] +
      ' by nature, and completely one of a kind.'
  paragraph(p, note, 135, 442, 636, 78, 18)
  for (const [j, r] of others.entries()) {
    const x = 64 + (j % 3) * 247,
      y = 544 + Math.floor(j / 3) * 92
    p.fill(x + 3, y + 4, 235, 75, '#deaf84')
    p.fill(x, y, 235, 75, ink)
    p.fill(x + 3, y + 3, 229, 69, ['#ffdfd9', '#d7ecff', '#d7f3d1'][(j + Math.floor(j / 3)) % 3])
    const icon = emblem(r)
    p.sprite(icon, x + 37, y + 38, Math.round(41 * Math.min(1, icon.w / icon.h)))
    p.text(label(r, f), x + 69, y + 25, 27, ink, 'left', 155)
    p.text('Day ' + r.day, x + 69, y + 50, 23, ocean, 'left', 154)
  }
  p.text('CORAL HAVEN', 67, bottom + 14, 25, coffee)
  p.text(
    list.length + ' ' + (list.length === 1 ? 'milestone' : 'milestones'),
    793,
    bottom + 14,
    25,
    coffee,
    'right'
  )
  p.sprite(motifs.heart, 423, bottom + 14, 25)
}
export async function savePage(t: Tank, f: Fish, event: EventId) {
  const canvas = document.createElement('canvas')
  memoryPage(canvas, t, f, event)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  canvas.width = canvas.height = 0
  if (!blob) throw Error()
  download(blob, 'Coral-Haven-Scrapbook-' + (f.id + 1) + '.png')
}
