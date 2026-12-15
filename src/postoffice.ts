import { guestTiles, guestSprite, visitors } from './guests.ts'
import { btn, bookNote } from './cards.ts'
import { parcel, seal } from './parcels.ts'
import { motif, supplyTiles } from './keepsakes.ts'
import { dishes, recipes } from './tea.ts'
import type { Keeper } from './keeper.ts'
import type { Memory } from './guests.ts'

const guestButton = () => btn('guests', motif('album') + 'Guest book', '', 'game-btn')
export function office(k: Keeper) {
  const count = k.stamps.length
  const album = visitors
    .map(([name, species], i) => {
      const m = k.memories.find((r) => r.id === i)
      const picture = m?.sent ? seal(m).svg('postmark') : guestTiles[guestSprite(i, 0)].svg('mail-guest')
      const tag = m
        ? m.posted
          ? motif('tick') + 'Delivered'
          : motif('post') + 'New note'
        : motif('lock') + 'Unmet'
      const label = m ? name : species
      return btn(
        'parcel',
        `<span class="tank-tile tint-${i}">${picture}</span>
      <span class="post-addressee">${label}</span><small>${tag}</small>`,
        i,
        'mail-slot' + (m ? '' : ' unseen'),
        !m
      )
    })
    .join('')
  return `<div class="post-summary"><span>Stamps · ${count} / ${visitors.length}</span>${guestButton()}</div>
    <div class="office">${album}</div>
    ${bookNote(k.memories.length ? 'Guests bring a note when they visit. Pack a café parcel to collect their stamp, then invite them back for more. Your mail can wait.' : 'Your first visitor will bring a note to the reef in a little while. Grow some pearls for the trip!')}`
}

function delivered(k: Keeper, m: Memory) {
  const { name, thanks, metal, reward } = parcel(m)
  return `<div class="mail-page delivered">
    ${seal(m).svg('postmark')}<h3>Thank you from ${name}</h3>
    <p>“${thanks}”</p>
    <div class="delivered-reward">${motif('tick')}${reward} · ${metal} stamp</div>
  </div>
  <div class="btn-row below">${btn('postcard', motif('album') + 'Try stamp', m.id, 'game-btn gold')}
    ${!k.visit && m.claimed ? btn('invite', 'Invite again', m.id, 'game-btn mint') : guestButton()}
    ${btn('back', 'Back', '', 'game-btn')}</div>
  ${bookNote('Use the stamp on any portrait or friendship letter. ' + ((m.sent ?? 0) < 3 ? 'Send more parcels to upgrade it from copper to silver to gold.' : 'This stamp has reached gold! The next parcel will still earn supplies.'))}`
}
export function delivery(k: Keeper, id: number) {
  const m = k.memories.find((r) => r.id === id)
  if (!m) return ''
  if (m.posted) return delivered(k, m)
  const { name, note, pearls, reward, dish, metal, upgrade } = parcel(m)
  const need = pearls - k.garden.pearls
  const restock = !k.stock.bites
  const play =
    need > 0
      ? btn('beds', motif('sprig') + 'Grow pearls', '', 'game-btn mint')
      : restock
        ? btn('restock', 'Get bites', 'bites', 'game-btn gold')
        : btn('pack', motif('post') + 'Pack & send', id, 'game-btn mint')
  const bill = `${pearls} pearl${pearls > 1 ? 's' : ''} + 1 berry bite`
  const tip =
    need > 0
      ? 'Collect ' + need + ' more pearl' + (need === 1 ? '' : 's') + ' in the garden.'
      : restock
        ? 'Refill your berry bites in the shop.'
        : 'You have ' +
          k.garden.pearls +
          ' pearl' +
          (k.garden.pearls === 1 ? '' : 's') +
          ' and ' +
          k.stock.bites +
          ' berry bite' +
          (k.stock.bites === 1 ? '' : 's') +
          '.'
  return `<article class="mail-page">
    <div class="mail-head">
      <span class="tank-tile tint-${id}">${guestTiles[guestSprite(id, 0)].svg('guest-art')}</span>
      <div><h3>A note from ${name}</h3><p>“${note}”</p></div>
    </div>
    <div class="mail-item">${dishes[dish].svg('packed-art')}<div><strong>Pack ${recipes[dish].name.toLowerCase()}</strong><p>${bill}</p></div></div>
    <div class="mail-item">${supplyTiles[visitors[id][3] === 'bites' ? 0 : visitors[id][3] === 'charm' ? 1 : 2].svg('packed-art')}
      <div><strong>Receive ${reward}</strong><p>${upgrade ? metal + ' stamp · ' : ''}${k.recipes.includes(dish) ? '+10 XP' : '+17 XP · +5 shells for a new recipe'}</p></div></div>
  </article>
  <div class="btn-row below">${btn('back', 'Back', '', 'game-btn')}${play}</div>
  ${bookNote(tip)}`
}
