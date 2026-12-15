import { btn, bookNote, nameOf, cost, portrait, proceed } from './cards.ts'
import { options } from './genetics.ts'
import { motif } from './keepsakes.ts'
import { toysAt } from './toyart.ts'
import { toys, favoriteToy, available, owns, players, tried } from './toybox.ts'
import type { Fish, Tank } from './tank.ts'
import type { Keeper } from './keeper.ts'

const picture = (id: number) => toysAt[id].tile.svg('pool-toy')
export function toyBox(t: Tank) {
  const k = t.keeper,
    box = k.toys
  const count = players(box)
  const live = box.selected
  const activity =
    live >= 0
      ? btn('toy-store', motif('bag') + 'Put away', '', 'game-btn') +
        btn('toy-tap', motif('spark') + 'Nudge it', '', 'game-btn gold')
      : ''
  const message = live >= 0 ? toys[live].name + ' in the reef' : 'Choose a toy'
  const entries = toys
    .map(({ name, price, level }, i) => {
      const owned = owns(box, i),
        ready = available(k, i)
      const used = players(box, i)
      const state = owned
        ? live === i
          ? 'In the reef'
          : !i && !used
            ? 'Free'
            : used + ' played'
        : ready
          ? cost(price)
          : motif('lock') + ' Level ' + level
      const label = owned
        ? live === i
          ? 'In the reef'
          : !i && !used
            ? 'Free'
            : used + ' played'
        : ready
          ? price + ' shells'
          : 'Level ' + level
      return btn(
        'water-toy',
        `<span class="toy-shelf tank-tile tint-${i % 6}">${picture(i)}${live === i ? motif('tick') : ''}</span>
     <strong>${name}</strong><span>${state}</span>`,
        i,
        'toy-slot' + (live === i ? ' floating' : ''),
        false,
        'aria-label="' + name + ' · ' + label + '"'
      )
    })
    .join('')
  const fan = t.fish.find((f) => favorite(f, 0))
  const progress =
    count === 1
      ? '1 friend has played'
      : !count && fan
        ? nameOf(fan) + ' loves the beach ball'
        : count + ' friends have played'
  const latest = live >= 0 && t.toy?.previous !== undefined ? t.roster[t.toy.previous] : undefined
  return `<div class="pool-heading"><h3>${message}</h3>${activity}</div>
  <div class="pool-shelf">${entries}</div>
  <div class="toy-friends">${motif('heart')}${progress}${latest ? ' · Last turn by ' + nameOf(latest) : ''}</div>
  ${bookNote('Tap a toy in the water to bounce it, or drag and release to toss it. The fish take turns on their own. Press Y to open the box.')}`
}
export function favorite(f: Fish, id: number) {
  return favoriteToy(f.profile.genes) === id
}
export function playerLabel(k: Keeper, f: Fish, id: number) {
  return favorite(f, id)
    ? tried(k.toys, f, id)
      ? 'Loves it'
      : 'Favorite toy'
    : tried(k.toys, f, id)
      ? 'Has played'
      : 'First turn'
}
export function playPriority(k: Keeper, f: Fish, id: number) {
  return Number(favorite(f, id)) * 4 - Number(tried(k.toys, f, id)) * 2 + Number(f.profile.favorite)
}
export function pickPlayer(t: Tank, id: number) {
  return t.fish.slice().sort((a, b) => playPriority(t.keeper, b, id) - playPriority(t.keeper, a, id))[0]
}
export function toyView(t: Tank, id: number, invite: Fish) {
  const { name, desc, nature, price, level, friends } = toys[id]
  const k = t.keeper,
    box = k.toys,
    using = id === box.selected
  const owned = owns(box, id),
    total = players(box)
  const mix = `<div class="toy-feature">
    <div class="toy-jar tank-tile tint-${id % 6}">${picture(id)}</div>
    <div><h3>${name}</h3><span>${motif('heart')}${options.nature[nature]} fish love it</span>
    <p>${desc}</p></div>
   </div>`
  if (!owned) {
    const ready = available(k, id)
    const enough = k.shells >= price
    const text = !ready
      ? 'Reach level ' +
        level +
        ' or let ' +
        friends +
        ' different fish play with any toys. ' +
        total +
        ' have played so far.'
      : enough
        ? 'One purchase for your whole school. Use it whenever you like.'
        : 'You need ' + (price - k.shells) + ' more shells. Collect them in the keeper journal.'
    return (
      mix +
      `<div class="btn-row pool-actions">${btn('buy-toy-water', 'Buy ' + cost(price), id, 'game-btn gold', !ready || !enough)}
      ${!enough || !ready ? btn('earn', 'Keeper goals', '', 'game-btn') : ''}
      ${btn('go', motif('bag') + 'Toy box', 'toys', 'game-btn mint')}</div>${bookNote(text)}`
    )
  }
  const likes = favorite(invite, id)
  const had = tried(box, invite, id)
  const reward = likes ? '3 friendship points + 4&nbsp;XP' : '1 friendship point + 2&nbsp;XP'
  const label = invite.swimming
    ? had
      ? 'Ready for another turn'
      : reward + ' on the first turn'
    : 'Resting in the lagoon'
  const swimming = invite.swimming
    ? btn('invite-toy', motif('heart') + 'Play together', invite.id, 'game-btn pink')
    : btn('profile', 'See profile', invite.id, 'game-btn')
  return (
    mix +
    `<div class="toy-player">
    <span class="tank-tile tint-${(id + 3) % 6}">${portrait(invite)}</span>
    <div><h3>${nameOf(invite)}</h3><span>${options.nature[invite.profile.genes.nature[0]]}${likes ? ' · Favorite toy' : ''}</span><p>${label}</p></div>
    ${btn('go', proceed('Pick fish'), 'toy-pal', 'game-btn')}
   </div>
   <div class="btn-row pool-actions">${swimming}
     ${btn('float-toy', motif('spark') + (using ? 'Watch toy' : 'Let it float'), id, 'game-btn mint')}
     ${using ? btn('toy-store', motif('bag') + 'Put away', '', 'game-btn') : btn('go', 'Toy box', 'toys', 'game-btn')}</div>
   ${bookNote('Play together invites this swimmer first. Each fish earns friendship and XP on the first turn with each toy.')}`
  )
}
