import { btn, nameOf, safe, fishArt, portrait, bookNote, pushed } from './cards.ts'
import { icon } from './icons.ts'
import { motif } from './keepsakes.ts'
import { trinkets, options } from './genetics.ts'
import { spotNames } from './comfort.ts'
import { recipes } from './tea.ts'
import { fabrics, symbol } from './quilt.ts'
import {
  quiltNumber,
  oldestQuilt,
  keptQuilts,
  patchesPerQuilt,
  patchShells,
  patchXp,
  pagePatches
} from './patchwork.ts'
import type { Note } from './patchwork.ts'
import type { Tank } from './tank.ts'

function words(t: Tank, n: Note) {
  const { kind, target } = n
  const p = t.roster[n.fish].profile
  const pat = [
    'Can I have a pat before I explore?',
    'A little pat before my nap?',
    'A pat for a bubble?',
    'Could I have a gentle pat?',
    'Come a little closer for a pat?',
    'How about a pat for good luck?'
  ]
  switch (kind) {
    case 'pat':
      return [pat[p.genes.nature[0]], 'Pat', 'That felt like a little sunbeam.']
    case 'taste':
      return [
        'Could we make ' + recipes[target].name.toLowerCase() + '?',
        'Café',
        'I saved you the very best bite.'
      ]
    case 'visit':
      return [
        'Come see the ' + spotNames[target].toLowerCase() + ' with me.',
        'Visit',
        'I love having a little place to go.'
      ]
    case 'play':
      return ['Toss me three stars to catch?', 'Play', 'Did you see that last catch?']
    case 'hat':
      return ['I’d love to try the ' + trinkets[target].toLowerCase() + '.', 'Try on', 'I think it suits me!']
    case 'swim':
      return [
        'Watch me swim with ' + nameOf(t.roster[target]) + '.',
        'Watch',
        'We’ve been practicing our turns.'
      ]
  }
}
export function requests(t: Tank) {
  const b = t.keeper.patchwork
  const filled = b.made % patchesPerQuilt
  const top = `<div class="stitch-header">
   <div><h3>Friendship quilt</h3><p>Help a friend and stitch their patch.</p></div>
   ${btn('quilts', motif('quilt') + 'My quilts', '', 'game-btn gold')}
 </div>
 <div class="ribbon"><span>${filled} / ${patchesPerQuilt}</span>
    <div class="thread">${Array.from({ length: patchesPerQuilt }, (_, i) => `<b class="${i < filled ? 'sewn' : ''}"></b>`).join('')}</div>
    <span>${motif('spark')}Star charm</span></div>`
  const row = (n: Note, i: number) => {
    const f = t.roster[n.fish],
      p = f.profile
    const [request, action, thanks] = words(t, n)
    const name = n.done ? safe(n.done.name) : nameOf(f)
    const shown = n.done ? fishArt(f.kind, p.genes, n.done.hat, true) : portrait(f)
    const controls = n.done
      ? btn(
          'stitch',
          motif('quilt') + 'Stitch',
          i,
          'game-btn gold',
          false,
          `aria-label="Stitch ${name}’s patch"`
        )
      : btn(
          'favor',
          symbol(n).svg('charm') + action,
          i,
          'game-btn mint',
          false,
          `aria-label="${action} · ${name}"`
        ) +
        btn(
          'skip-note',
          'Another idea',
          i,
          'new-idea',
          false,
          `aria-label="Another idea instead of ${name}’s request"`
        )
    return `<article class="fish-note${n.done ? ' thank-you' : ''}">
    ${btn('profile', shown, f.id, 'tank-tile tint-' + ((p.genes.nature[0] + 4) % 6), false, `aria-label="Visit ${nameOf(f)}"`)}
    <div class="from-fish"><h3>${name}</h3><small>${n.done ? 'Patch ready' : options.nature[p.genes.nature[0]]}</small>
     <p>${n.done ? thanks : request}</p></div>
    <div class="note-reply">${controls}</div>
   </article>`
  }
  return (
    top +
    `<div class="swim-post">${b.notes.map(row).join('')}</div>` +
    bookNote(
      `Each patch earns ${patchShells} shells and ${patchXp} XP. Finish a quilt for a star charm. Come back with Q anytime. You can skip a request for free.`
    )
  )
}

export function quiltPage(t: Tank, number: number, fabric: number) {
  const b = t.keeper.patchwork
  const list = pagePatches(b, number),
    first = oldestQuilt(b),
    last = quiltNumber(b)
  const step = (n: number, iconName: 'ArrowLeft' | 'ChevronRight') =>
    btn(
      'change-quilt',
      icon(iconName, 18),
      n,
      'small-sq',
      n > 0 ? number >= last : number <= first,
      `aria-label="${n > 0 ? 'Next' : 'Previous'} quilt"`
    )
  const named = list.map((p) => safe(p.name)).join(', ')
  const save = btn('save-quilt', motif('album') + 'Save PNG', '', 'game-btn mint', !list.length)
  return `<div class="quilt-top"><div>${step(-1, 'ArrowLeft')}<span>Quilt ${number}</span>${step(1, 'ChevronRight')}</div>
   <span>${list.length} / ${patchesPerQuilt}</span>${save}</div>
    <img id="quilt" width="1920" height="1080" alt="Friendship quilt ${number}. ${named || 'No patches yet'}">
    <div class="book-tabs fabrics">${fabrics.map((f, i) => btn('fabric', `<i style="background:${f.edge}"></i>${f.name}`, i, 'tab', false, pushed(fabric === i))).join('')}</div>
    ${list.length ? `<div class="seams">${list.map((n) => btn('profile', symbol(n).svg('charm') + `<span>${safe(n.name)}</span><small>Day ${n.day}</small>`, n.fish, 'quilt-tag')).join('')}</div>` : ''}
    ${bookNote(list.length ? `${b.made} patches stitched in all. Keep your last ${keptQuilts} finished quilts here. Save favorites as a 1920 × 1080 wallpaper.` : 'Choose a fish request and stitch your first patch to start a quilt.')}`
}
