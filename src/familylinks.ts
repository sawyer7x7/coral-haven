import { linkIndex, kinName, lineBetween, sharedParents, traceCard, passedOn } from './kin.ts'
import type { Link, History } from './kin.ts'
import { btn, nameOf, portrait, pushed, geneName, bookNote } from './cards.ts'
import { motif } from './keepsakes.ts'
import { icon } from './icons.ts'
import { genes } from './genetics.ts'
import type { Gene } from './genetics.ts'
import type { Tank, Fish } from './tank.ts'

export const kinGroups = ['All', 'Family', 'Children', 'Siblings', 'Unrelated']
export function includeKin(group: string, link: Link | null) {
  switch (group) {
    case 'Children':
      return link?.up === 0 && link.down === 1
    case 'Siblings':
      return link?.up === 1 && link.down === 1
    case 'Family':
      return !!link
    case 'Unrelated':
      return !link
    default:
      return true
  }
}
export function orderKin(a: Link | null, b: Link | null) {
  return (a ? a.up + a.down : Infinity) - (b ? b.up + b.down : Infinity) || 0
}

const stepSize = 9
function pager(page: number, total: number) {
  const last = Math.ceil(total / stepSize) - 1
  return last < 1
    ? ''
    : `<div class="pager kin-pager">
  ${btn('slide', icon('ArrowLeft', 15) + 'Prev', -1, 'game-btn', page <= 0)}
  <span>${page + 1} / ${last + 1}</span>
  ${btn('slide', 'Next' + icon('ChevronRight', 15), 1, 'game-btn', page >= last)}
 </div>`
}
function row(f: Fish, label: string, note: string, highlight: boolean, slot?: number) {
  const linking = slot === undefined
  const title = linking ? 'See family of ' : 'Trace card from '
  return btn(
    linking ? 'branch' : 'continue-trace',
    `<span class="tank-tile tint-${f.kind % 6}">${portrait(f)}</span>
    <span class="kin-name">${nameOf(f)}<small>Gen ${f.profile.generation} · Day ${f.profile.born}</small></span>
    <span class="kin-side">${label}${note ? '<small>' + note + '</small>' : ''}</span>${icon('ChevronRight', 17)}`,
    linking ? f.id : f.id + '-' + slot,
    'kin-row' + (highlight ? ' marked' : ''),
    false,
    `aria-label="${title}${nameOf(f)} · Gen ${f.profile.generation} · ${label} ${note}"`
  )
}
function pair(a: Fish, b: Fish) {
  return `<div class="kin-pair">${[a, b].map((f) => btn('branch', portrait(f) + `<span>${nameOf(f)}<small>Gen ${f.profile.generation} · Family tree</small></span>`, f.id, 'kin-pick')).join('')}</div>`
}

export function relationship(t: Tank, a: Fish, b: Fish, page: number) {
  const index = linkIndex(t.roster, a.id),
    link = index[b.id]
  const label = kinName(a, b, link)
  const k = t.keeper
  if (!link) {
    const busy = !!k.egg || k.newborn !== null
    return (
      pair(a, b) +
      `<div class="kin-description"><strong>Unrelated</strong>
    <p>${nameOf(a)} and ${nameOf(b)} have no shared ancestors in your album. They can pair when both are grown and rested.</p>
   </div>
   <div class="btn-row">${btn('back', 'Compare another', '', 'game-btn')}${
     busy
       ? btn('go', motif('egg') + 'Visit nursery', 'nursery', 'game-btn mint')
       : btn('kin-pair', motif('egg') + 'Review pair', b.id, 'game-btn mint')
   }</div>`
    )
  }
  const ids = lineBetween(index, b.id)
  const nodes = ids.slice(page * stepSize, (page + 1) * stepSize)
  const common = sharedParents(a, b)
  const note =
    common.length === 2
      ? 'Both share the parents ' + common.map((id) => nameOf(t.roster[id])).join(' and ') + '.'
      : !link.down || !link.up
        ? 'These fish are on the same direct line.'
        : 'They share ' + nameOf(t.roster[link.join]) + ' as an ancestor.'
  const path = nodes
    .map((id, i) => {
      const j = page * stepSize + i
      const name = !j
        ? 'Starting fish'
        : j === link.up && link.down
          ? 'Shared ancestor'
          : j <= link.up
            ? 'Parent'
            : 'Child'
      return row(t.roster[id], name, j && j !== link.up ? 'of the fish above' : '', id === link.join)
    })
    .join('')
  return `<div class="kin-description"><strong>${label}</strong>
   <p>${nameOf(b)}’s link to ${nameOf(a)} · ${note} Fish in the same family can’t form a nursery pair.</p></div>
  ${pager(page, ids.length)}
  <div class="kin-list">${path}</div>${pager(page, ids.length)}
  <div class="btn-row below">${btn('back', 'Compare another', '', 'game-btn')}
   ${btn('go', motif('family') + 'Family tree', 'family', 'game-btn mint')}</div>`
}

function origin(t: Tank, history: History) {
  const first = t.roster[history.path.at(-1)!.fish]
  switch (history.origin) {
    case 'first':
      return 'The first record of this card is ' + nameOf(first) + ' on day ' + first.profile.born + '.'
    case 'mutation':
      return 'This glow first appeared as a mutation in ' + nameOf(first) + '.'
    case 'either':
      return 'Either parent could have passed on this card. This earlier save did not record which one.'
    case 'unclear':
      return (
        'The card came from ' +
        nameOf(t.roster[history.unclear!]) +
        '. The earlier save did not say whether it was visible or hidden.'
      )
    case 'unknown':
      return 'The earlier save has no record of the previous card.'
  }
}
export type Trace = { key: Gene; slot: 0 | 1; forward: boolean }
export const startTrace = (f: Fish): Trace => ({
  key: f.profile.genes.glow[0] ? 'glow' : 'color',
  slot: 0,
  forward: false
})
const title = ['Color', 'Marks', 'Tail', 'Nature', 'Glow']
export function traceView(t: Tank, f: Fish, trace: Trace, page: number) {
  const { key, slot, forward } = trace
  const history = traceCard(t.roster, f.id, key, slot)
  const heirs = passedOn(t.roster, f.id, key, slot)
  const list = forward ? heirs : history.path
  const cards = list.slice(page * stepSize, (page + 1) * stepSize)
  const intro = `<div class="book-tabs path-genes">${genes.map((g, i) => btn('trace-key', title[i], g, 'tab', false, pushed(key === g))).join('')}</div>
 <div class="trace-cards">${f.profile.genes[key].map((value, i) => btn('trace-side', `<small>${i ? 'Hidden' : 'Visible'}</small>${geneName(key, value, f.kind)}`, i, 'game-btn', false, pushed(slot === i))).join('')}</div>
 <div class="trace-subject">${portrait(f)}<strong>${nameOf(f)}</strong></div>
 <div class="book-tabs direction">${btn('trace-dir', 'Origins', 0, 'tab', false, pushed(!forward))}${btn('trace-dir', 'Passed on · ' + heirs.length, 1, 'tab', false, pushed(forward))}</div>`
  const traceText = !forward
    ? origin(t, history)
    : heirs.length
      ? 'Each fish below inherited this exact card through ' + nameOf(f) + '.'
      : 'No fish have a recorded copy of this card from ' +
        nameOf(f) +
        ' yet. Either card can travel to a new generation.'
  const steps = cards
    .map(({ fish, side }, i) => {
      const r = t.roster[fish]
      const mutation = r.profile.mutation && key === 'glow' && side === 0
      const label = side ? 'Hidden' : 'Visible'
      const from = mutation
        ? 'New mutation'
        : !forward && page * stepSize + i === history.path.length - 1
          ? 'First record'
          : side
            ? 'Carried'
            : 'Expressed'
      return row(r, label, from, fish === f.id || mutation, side)
    })
    .join('')
  return (
    intro +
    `<p class="trace-notice">${traceText}</p>${pager(page, list.length)}
  <div class="kin-list ${forward ? 'heirs' : ''}">${steps}</div>${pager(page, list.length)}
  <div class="btn-row below">${btn('go', motif('dna') + 'Traits', 'traits', 'game-btn')}
  ${btn('go', motif('family') + 'Family tree', 'family', 'game-btn')}</div>` +
    (cards.length ? bookNote('Choose a fish to follow the card from there.') : '')
  )
}
