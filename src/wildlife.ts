import { wildTiles } from './wildtiles.ts'
import { shoals, sight, visitSpan } from './passage.ts'
import { btn, clock, pushed, bookNote } from './cards.ts'
import { motif } from './keepsakes.ts'
import type { Keeper } from './keeper.ts'

export function currentWildlife(k: Keeper) {
  const s = k.ocean
  if (s.mode === 'Off') return 'Quiet water'
  if (s.mode !== 'Auto') return s.mode + ' · Loop'
  const current = sight(s, k.time)
  if (!current) return 'Next in ' + clock(Math.max(0, Math.ceil(s.next - k.time)))
  return current + ' · ' + clock(Math.ceil(s.start + visitSpan - k.time))
}
const hints = [
  'Shimmer in the moonlight',
  'Part around ripples',
  'Flutter on rainy days',
  'Light up with a tap'
]
const samples = [
  [1, 12, 6],
  [25, 28, 26],
  [18, 20, 17],
  [33, 35, 34]
]
export function wildlife(k: Keeper) {
  const s = k.ocean
  const cells = shoals
    .map((name, i) => {
      const art = samples[i].map((id) => wildTiles[id].svg('wild-icon')).join('')
      const found = s.seen.includes(name) ? motif('tick') + '<span class="reader">Seen in Auto</span>' : ''
      return btn(
        'wild',
        `<span class="wild-art coast-${i}" aria-hidden="true">${art}</span>
     <strong>${name}${found}</strong><span class="wild-hint">${hints[i]}</span>`,
        name,
        'leaf',
        false,
        pushed(s.mode === name)
      )
    })
    .join('')
  return `<div class="goal-summary wild-state"><span>Seen in Auto · ${s.seen.length} / 4</span><span id="wild-now">${currentWildlife(k)}</span></div>
   <div class="book-tabs">
     ${btn('wild', 'Off', 'Off', 'tab', false, pushed(s.mode === 'Off'))}
     ${btn('wild', 'Auto', 'Auto', 'tab', false, pushed(s.mode === 'Auto'))}
   </div>
   <div class="wild-list">${cells}</div>
   ${bookNote('Choose Auto for occasional visitors or tap a picture to loop a favorite.')}`
}
