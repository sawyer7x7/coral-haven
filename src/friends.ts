import { nameOf, portrait, btn, bookNote } from './cards.ts'
import { motif } from './keepsakes.ts'
import { buddyOf } from './buddies.ts'
import { options } from './genetics.ts'
import type { Tank, Fish } from './tank.ts'

export function friendship(t: Tank, f: Fish) {
  const buddy = buddyOf(t, f)
  const card = (b: Fish) =>
    btn(
      'profile',
      `<span class="tank-tile tint-${b.kind % 6}">${portrait(b, true)}</span>
    <strong>${nameOf(b)}</strong><span class="parent-info">${options.nature[b.profile.genes.nature[0]]} · ${b.swimming ? 'Reef' : 'Lagoon'}</span>
    <span class="change">Profile</span>`,
      b.id,
      'parent-card'
    )
  const select = btn(
    'go',
    motif('notes') + (buddy ? 'Change buddy' : 'Choose a buddy'),
    'pal',
    'game-btn ' + (buddy ? '' : 'mint')
  )
  const second = buddy
    ? card(buddy)
    : btn(
        'go',
        `<span class="tank-tile tint-3">${motif('heart')}</span><strong>Pick a fish</strong>
    <span class="parent-info">Any species</span><span class="change">Choose</span>`,
        'pal',
        'parent-card empty-pal'
      )
  const visiting = buddy && !f.swimming ? f : buddy && !buddy.swimming ? buddy : null
  const watch = visiting
    ? btn('profile', motif('album') + 'Visit ' + nameOf(visiting), visiting.id, 'game-btn mint')
    : btn('duet', motif('notes') + 'Swim together', '', 'game-btn mint')
  const actions = buddy
    ? `<div class="btn-row social">${watch}
    ${btn('prints', motif('album') + 'Buddy card', 'Buddies', 'game-btn gold')}</div>`
    : ''
  const info = visiting
    ? nameOf(visiting) + ' is in the lagoon. Bring both buddies to the reef to watch them swim.'
    : buddy
      ? 'Your buddies will meet on their own, or you can watch them put on a show. Feeding or playing ends their swim.'
      : 'Pick a swim buddy for ' +
        nameOf(f) +
        '. They’ll visit each other and dance when they’re both in the reef.'
  return `<div class="pair-title">${buddy ? 'Tap either friend to see their profile.' : 'Any two fish can be buddies.'}</div>
  <div class="pair-row pals">${card(f)}<span class="love">${motif('notes')}</span>${second}</div>
  ${actions}${bookNote(info)}
  <div class="btn-row below">${select}${buddy ? btn('unpair', 'Unpair', '', 'game-btn') : ''}</div>
  ${buddy ? bookNote('Swims with friends · ' + nameOf(f) + ' ×' + (f.profile.outings ?? 0) + ' · ' + nameOf(buddy) + ' ×' + (buddy.profile.outings ?? 0)) : ''}`
}
