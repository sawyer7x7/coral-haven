import { btn, bookNote, pushed, clock } from './cards.ts'
import { motif } from './keepsakes.ts'
import { intervals, following } from './rotation.ts'
import { places } from './scenery.ts'
import { seasonMap } from './seasons.ts'
import { postcard } from './landscape.ts'
import type { Keeper } from './keeper.ts'

export function itinerary(k: Keeper) {
  const r = k.rotation,
    list = k.route,
    ready = list.length >= 2
  const next = following(k.places, r, k.place)
  const options = intervals
    .map((n) => btn('every', n ? n / 60 + 'm' : 'Off', n, 'tab', !!n && !ready, pushed(n === r.interval)))
    .join('')
  const route = places
    .map(({ name }, i) => {
      const locked = !k.places.includes(i)
      return btn(
        'include',
        `<span class="tank-tile">${postcard(seasonMap(i, k.season))}${i === k.place ? '<small>Here</small>' : ''}</span>
     <span class="product-label"><span>${name}</span>${locked ? motif('lock') : list.includes(i) ? motif('tick') : ''}</span>`,
        i,
        'merch',
        locked,
        `aria-label="Include ${name}" ${pushed(list.includes(i))}`
      )
    })
    .join('')
  const msg =
    k.places.length < 2
      ? 'Unlock a second scene in the shell shop to rotate locations.'
      : !ready
        ? 'Select two or more scenes to start a rotation.'
        : r.interval
          ? 'Only display time counts. The timer pauses while you browse your album, shop or decorate.'
          : 'Choose how often to change scenery with controls hidden or a display window open.'
  const after = r.interval ? ' in ' + clock(Math.ceil(r.interval - r.elapsed)) : ''
  return `<div class="goal-summary"><span>${list.length} selected</span>${next !== null ? '<span>Next · ' + places[next].name + after + '</span>' : ''}</div>
   <div class="book-tabs">${options}</div>
   <div class="shop-grid scenic itinerary">${route}</div>
   <div class="btn-row below">
    ${btn('show-scenes', motif('shop') + 'Scenes', '', 'game-btn')}
    ${ready ? btn('skip-scene', 'Next scene', '', 'game-btn gold') : ''}
    ${ready && r.interval ? btn('watch-route', motif('spark') + 'Watch', '', 'game-btn mint') : ''}
    ${btn('go', motif('album') + 'School parade', 'parade', 'game-btn')}
   </div>${bookNote(k.parade.home && k.parade.mode === 'Schools' ? 'Scene rotation waits while the saved schools in your parade show their own scenes.' : msg)}`
}
