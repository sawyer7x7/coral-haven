import type { Tank } from './tank.ts'
import { treasures, owned } from './ornaments.ts'
import { deskArt } from './deskart.ts'
import { btn, nameOf, cost, bookNote, meter } from './cards.ts'
import { motif } from './keepsakes.ts'

const watch = () => btn('see-room', motif('spark') + 'See room', '', 'game-btn mint')
const tiles = ['1', '2', '3', '4', '0', '3', '1', '2', '4', '0', '3', '2']
function art(t: Tank, id: number) {
  const fish = t.roster[t.keeper.ornaments.photo]
  return `<span class="tank-tile tint-${tiles[id]}">${deskArt(id, fish, 3).svg('toy-art')}</span>`
}
export function treasuresPage(t: Tank) {
  const k = t.keeper,
    o = k.ornaments
  const total = treasures.filter((_, id) => owned(k, id)).length
  const cards = treasures.map(({ sale, name, goal }, id) => {
    const have = owned(k, id),
      side = o.left === id ? 'Left' : o.right === id ? 'Right' : ''
    const future = !have && (!sale || sale.level > k.level)
    const label = have
      ? motif('tick') + (side || 'Owned')
      : sale
        ? future
          ? motif('lock') + 'Lv. ' + sale.level
          : cost(sale.price)
        : motif('lock') + goal!.count(k) + ' / ' + goal!.target
    return btn(
      'treasure',
      art(t, id) + `<strong>${name}</strong><span class="toy-state">${label}</span>`,
      id,
      'trinket' + (side ? ' placed' : future ? ' future' : '')
    )
  })
  return (
    `<div class="toy-heading"><div><h3>Sunroom · ${total} / ${cards.length}</h3><p>Choose two treasures for your desk.</p></div>${watch()}</div>
   <div class="toy-grid">${cards.join('')}</div>` +
    bookNote('The fish frame is yours. Pick a portrait or see how to earn a new decoration.')
  )
}
export function treasurePage(t: Tank, id: number) {
  const k = t.keeper,
    o = k.ornaments
  const fish = t.roster[o.photo]
  const { sale, name, goal, note } = treasures[id]
  const where = o.left === id ? 'left' : o.right === id ? 'right' : ''
  const have = owned(k, id)
  const caption = id === 0 ? 'In the frame · ' + nameOf(fish) : id === 10 ? 'Melody · ' + nameOf(fish) : ''
  const head = `<div class="cutting-sheet toy-sheet">${art(t, id)}
    <div><h3>${name}</h3><p>${note}</p>${caption ? '<p class="sitter">' + caption + '</p>' : ''}
    ${id === 0 ? btn('go', motif('album') + 'Choose fish', 'sitter', 'game-btn gold') : ''}</div></div>`
  if (have) {
    const place = (side: 'left' | 'right', text: string) => {
      if (side === where) return btn('put-away', 'Put away', side, 'game-btn pink')
      const present = o[side]
      const verb = where && present !== -1 ? 'Swap' : where ? 'Move' : 'Place'
      return btn('mount-toy', verb + ' ' + text.toLowerCase(), side, 'game-btn mint')
    }
    const slot = (side: 'left' | 'right', text: string) => {
      const now = o[side]
      return `<div class="toy-place ${side === where ? 'selected-toy' : ''}"><b>${text}</b><span>${now === -1 ? 'Empty' : treasures[now].name}</span>${place(side, text)}</div>`
    }
    return (
      head +
      `<div class="toy-slots">${slot('left', 'Left')}${slot('right', 'Right')}</div>
      <div class="btn-row">${watch()}</div>` +
      bookNote(
        where
          ? id === 10
            ? 'With sound effects on, tap the otter to play a few notes from your framed fish’s song.'
            : id === 0
              ? 'Tap the frame to send a heart to your fish while they’re swimming.'
              : 'Tap your treasure in the Sunroom to make it sparkle.'
          : 'Placing a treasure turns on the Sunroom. Anything you replace stays in your collection.'
      )
    )
  }
  if (sale) {
    const wait =
      sale.level > k.level
        ? 'Unlocks at level ' + sale.level
        : k.shells < sale.price
          ? 'Need ' + (sale.price - k.shells) + ' more shells'
          : ''
    return (
      head +
      `<div class="btn-row toy-actions">${btn('buy-toy', 'Buy for ' + cost(sale.price), id, 'game-btn gold', !!wait)}
      ${wait ? btn('earn', 'Keeper goals', '', 'game-btn') : ''}</div>` +
      bookNote(wait || 'Buy once, then move it any time. Earn 5 XP for your purchase.')
    )
  }
  if (goal) {
    const n = goal.count(k)
    const link =
      goal.link[0] === '!'
        ? `<button type="button" class="game-btn mint" data-open="${goal.link.slice(1)}">${goal.button}</button>`
        : btn('jump', goal.button, goal.link, 'game-btn mint')
    return (
      head +
      `<div class="toy-goal"><b>${motif('lock')} ${n} / ${goal.target}</b>${meter(n / goal.target)}</div>
     <p class="plant-hint">${goal.tip}</p><div class="btn-row">${link}</div>`
    )
  }
  return head
}
