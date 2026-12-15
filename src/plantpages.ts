import type { Tank } from './tank.ts'
import { plants, patches, cuttingRate, crossRate, canCross, canTend, careWait, together } from './meadow.ts'
import { cuttings } from './seaart.ts'
import { bookNote, btn, meter, clock } from './cards.ts'
import { motif } from './keepsakes.ts'
import { icon } from './icons.ts'

const pictures = cuttings.map((c) => c.svg('sprout'))
const colors = [2, 1, 3, 4, 0, 5, 4, 3, 0, 7]
function picture(id: number) {
  return `<span class="tank-tile tint-${colors[id]}">${pictures[id]}</span>`
}
function duration(t: Tank, id: number) {
  const m = t.keeper.meadow
  const found = m.pollen[id] === 1
  const n = found ? m.growth[id] : m.pollen[id]
  if (n === 1) return 'Mature'
  if (found && !m.slots.includes(id)) return n ? Math.floor(100 * n) + '% grown' : 'Ready to plant'
  if (!found && !canCross(m, id)) return together(m, id) ? 'Growing parents' : 'Needs parents'
  const seconds = Math.ceil((1 - n) / (found ? cuttingRate : crossRate)(t.eco, id))
  return (found ? 'Grows in ' : 'New in ') + clock(seconds)
}
function careState(t: Tank) {
  const k = t.keeper,
    m = k.meadow
  const wait = Math.ceil(m.tended + careWait - k.time - 1e-7)
  if (!canTend(m)) return { disabled: true, label: 'All grown' }
  return { disabled: wait > 0, label: wait > 0 ? 'Tend in ' + wait + 's' : 'Tend all' }
}
function slotTile(t: Tank, id: number, i: number) {
  const vacant = id < 0
  const card = vacant ? `<span class="tank-tile vacant">${icon('Sprout', 31)}</span>` : picture(id)
  const caption = vacant ? 'Plant here' : plants[id].name
  const growth = vacant ? 'Free cutting' : duration(t, id)
  const label = `${card}<span class="pot-text"><small>${patches[i]} bed</small>
   <strong>${caption}</strong>${vacant ? '' : meter(t.keeper.meadow.growth[id])}
   <span data-grow="${id}">${growth}</span></span>`
  return btn('plant-slot', label, i, 'pot', false, 'aria-label="' + patches[i] + ' bed · ' + caption + '"')
}
function nameTag(t: Tank, id: number) {
  const m = t.keeper.meadow
  if (m.news.includes(id)) return 'New!'
  const at = m.slots.indexOf(id)
  if (at >= 0) return patches[at] + ' bed'
  if (m.pollen[id] === 1) return m.growth[id] ? 'Stored' : 'Free'
  if (canCross(m, id)) return duration(t, id)
  if (together(m, id)) return 'Soon'
  return m.pollen[id] > 0 ? Math.floor(m.pollen[id] * 100) + '% crossed' : 'View mix'
}
export function meadowPage(t: Tank) {
  const k = t.keeper,
    m = k.meadow
  const empty = m.slots.every((n) => n < 0)
  const next = careState(t)
  const guide = empty
    ? 'Try three free cuttings. Grow plants together to discover new colors.'
    : 'Tap a bed to swap plants. Stored cuttings keep their size.'
  const action = empty
    ? btn('plant-first', 'Plant all three', '', 'game-btn mint')
    : btn('plant-care', `<span>${next.label}</span>`, '', 'game-btn mint', next.disabled)
  const growing = plants.filter((_, id) => canCross(m, id)).length
  return (
    `<div class="pot-grid">${m.slots.map((id, i) => slotTile(t, id, i)).join('')}</div>
    <div class="btn-row meadow-actions">${action}${btn('close', 'See reef', '', 'game-btn gold')}</div>
    <p class="plant-hint">${guide}</p>
    <div class="goal-summary"><span>Cuttings · ${m.pollen.filter((n) => n === 1).length} / ${plants.length}</span>
    <span>${growing ? growing + (growing === 1 ? ' mix growing' : ' mixes growing') : m.news.length ? m.news.length + ' new' : 'Mix guide'}</span></div>
    <div class="cutting-grid">${plants
      .map((p, id) => {
        const locked = m.pollen[id] < 1
        const mix = canCross(m, id)
        return btn(
          'cutting',
          `${picture(id)}<strong>${p.name}</strong>
       <span class="plant-label">${locked && !mix ? motif('lock') : ''}<span data-state="${id}">${nameTag(t, id)}</span></span>
       ${locked && m.pollen[id] > 0 ? meter(m.pollen[id]) : ''}`,
          id,
          'herb' + (locked ? ' locked' : '') + (mix ? ' crossing' : '') + (m.news.includes(id) ? ' fresh' : '')
        )
      })
      .join('')}</div>` +
    bookNote(
      'Sea plants clear waste, shelter plankton and add oxygen in daylight. Every new variety earns ' +
        (k.life?.single ? '4 shells and 4 XP.' : '15 shells and 10 XP.')
    )
  )
}
export function chooseBed(t: Tank, slot: number) {
  const m = t.keeper.meadow,
    old = m.slots[slot]
  const cards = plants
    .map((p, n) => {
      if (m.pollen[n] < 1) return ''
      const where = m.slots.indexOf(n)
      const action = n === old ? 'Here' : where < 0 ? 'Plant' : 'Swap · ' + patches[where]
      return btn(
        'add-cut',
        `${picture(n)}<strong>${p.name}</strong><span class="plant-label">${action}</span>`,
        n,
        'herb',
        n === old
      )
    })
    .join('')
  return (
    `<h3 class="cut-heading">${patches[slot]} bed</h3><div class="plant-choices">${cards}</div>
  ${old === -1 ? '' : '<div class="btn-row below">' + btn('add-cut', 'Store ' + plants[old].name, -1, 'game-btn') + '</div>'}` +
    bookNote('Any plant you replace returns to your collection. Growth and pollen stay safe.')
  )
}
export function cuttingPage(t: Tank, id: number) {
  const m = t.keeper.meadow
  const spec = plants[id],
    found = m.pollen[id] === 1
  const rate = found ? m.growth[id] : m.pollen[id]
  const active = canCross(m, id)
  const ready = spec.parents.every((n) => m.pollen[n] === 1)
  const grown = together(m, id)
  const label = found ? 'Growth' : 'Pollen'
  const location = m.slots.indexOf(id)
  const parents = spec.parents
    .map((n) => {
      const state = m.pollen[n] !== 1 ? 'Discover' : m.slots.includes(n) ? 'In bed' : 'Ready'
      return btn(
        'cutting',
        `${picture(n)}<strong>${plants[n].name}</strong><span class="plant-label">${state}</span>`,
        n,
        'herb'
      )
    })
    .join('')
  const detail = found
    ? spec.note
    : !ready
      ? 'Discover these parents first. Tap a parent to look up its mix.'
      : grown
        ? active
          ? 'Pollen is mixing. Keep the parents together and a new cutting will grow.'
          : 'Your plants will mix pollen as soon as every parent is mature.'
        : 'Grow these plants at the same time. Any plants they replace will stay in your collection.'
  const controls = found
    ? patches
        .map((name, i) => {
          const present = m.slots[i]
          const verb = i === location ? 'Here' : location < 0 ? 'Plant' : present < 0 ? 'Move' : 'Swap'
          return btn(
            'put-cut',
            verb + (verb === 'Here' ? ' · ' : ' ') + name,
            i,
            'game-btn' + (present < 0 ? ' mint' : ''),
            location === i
          )
        })
        .join('')
    : !grown && ready
      ? btn('start-mix', 'Grow together', id, 'game-btn mint')
      : ''
  return (
    `<div class="cutting-sheet">${picture(id)}<div><small>Likes ${{ Sun: 'daylight', Night: 'moonlight', Rain: 'rain' }[spec.likes]}</small><h3>${spec.name}</h3>
   <div class="sprout-state"><span>${label}</span><span data-grow="${id}">${duration(t, id)}</span></div>
   ${meter(rate)}</div></div>
   <p class="plant-explain">${detail}</p>
   ${parents ? '<div class="plant-parents">' + parents + '</div>' : ''}
   <div class="btn-row below">${controls}
     ${location !== -1 ? btn('put-cut', 'Store', -1, 'game-btn') : ''}
     ${!found && grown ? btn('close', 'See reef', '', 'game-btn gold') : ''}
   </div>` +
    bookNote(
      found
        ? 'Try any bed. If you swap plants they trade places. All three beds share pollen.'
        : 'A new cutting is yours to keep. ' +
            (t.keeper.life?.single ? '+4 shells and 4 XP' : '+15 shells and 10 XP') +
            ' when it blooms.'
    )
  )
}
export function refreshCuttings(root: HTMLElement, t: Tank) {
  const m = t.keeper.meadow
  const care = root.querySelector<HTMLButtonElement>('[data-act=plant-care]')
  if (care) {
    const next = careState(t)
    care.disabled = next.disabled
    const title = care.querySelector('span')!
    if (title.textContent !== next.label) title.textContent = next.label
  }
  for (const tag of root.querySelectorAll<HTMLElement>('[data-grow],[data-state]')) {
    const id = Number(tag.dataset.grow ?? tag.dataset.state)
    if (id < 0) continue
    const state = tag.dataset.grow !== undefined ? duration(t, id) : nameTag(t, id)
    if (tag.textContent !== state) tag.textContent = state
    const p = tag.closest('.pot,.cutting-sheet,.herb')?.querySelector<HTMLElement>('.meter b')
    if (p) p.style.width = (100 * (m.pollen[id] === 1 ? m.growth[id] : m.pollen[id])).toFixed(2) + '%'
  }
}
