import { orders, indexCards } from './album.ts'
import type { Selection, Order } from './album.ts'
import { btn, bookNote, fishArt, pushed, meter, glint, color } from './cards.ts'
import { palettes } from './anatomy.ts'
import { descriptions } from './auras.ts'
import { species } from './species.ts'
import { genes, options, likes, labels, word, founder } from './genetics.ts'
import type { Gene } from './genetics.ts'
import { dishes, recipes } from './tea.ts'
import { motif } from './keepsakes.ts'
import { icon } from './icons.ts'
import type { Tank } from './tank.ts'

const captions: Record<Gene, string> = {
  color: 'Color',
  pattern: 'Marks',
  tail: 'Tail',
  nature: 'Nature',
  glow: 'Glow'
}
function illustration(key: Gene, choice: number, kind = 0) {
  const g = founder(0, kind)
  g[key][0] = choice
  return fishArt(kind, g)
}
export function traitIndex(t: Tank, key: Gene) {
  const cards = indexCards(t.roster)
  const total = genes.reduce((n, k) => n + cards[k].length, 0)
  const known = genes.reduce((n, k) => n + cards[k].filter((c) => c.seen > 0).length, 0)
  const sections = genes
    .map((g) => btn('card-section', captions[g], g, 'tab', false, pushed(key === g)))
    .join('')
  const tiles = cards[key]
    .map(({ seen, carried }, i) => {
      const pic =
        key === 'glow' && i ? glint(i) : key === 'nature' ? dishes[i].svg('dish') : illustration(key, i)
      const status = seen ? 'Seen on ' + seen : carried ? 'Hidden only' : 'Unseen'
      const tint = key === 'glow' && i ? 'twilight' : 'tint-' + [0, 3, 1, 4, 2, 5][i % 6]
      const name = options[key][i]
      return btn(
        'open-card',
        `<span class="tank-tile ${tint}">${pic}${seen ? motif('tick') : ''}</span>
      <b>${name}</b><small>${status}</small>`,
        i,
        'mini-card' + (seen ? ' recorded' : ''),
        false,
        `aria-label="${name}, ${seen} visible, ${carried} hidden"`
      )
    })
    .join('')
  return `<div class="level-row index-progress">${motif('dna')}<div><span>Traits seen in your school</span>${meter(known / total)}</div><b>${known} / ${total}</b></div>
    <div class="book-tabs">${sections}</div>
    <div class="card-table">${tiles}</div>
    ${bookNote(key === 'nature' ? 'A visible nature shapes behavior. Its hidden card decides the favorite treat.' : 'Tap a card for previews and to find fish with that trait, even if it’s hidden.')}`
}

export function cardDetail(t: Tank, key: Gene, choice: number) {
  const row = indexCards(t.roster)[key][choice]
  const note =
    key === 'glow'
      ? choice
        ? descriptions[choice - 1]
        : 'No glow. Other traits and hats still show.'
      : key === 'nature'
        ? likes[choice]
        : key !== 'tail' && !choice
          ? 'Each species has its own classic look.'
          : key === 'pattern'
            ? 'Markings go over the base color. The same pattern looks different on smaller scales.'
            : key === 'color'
              ? 'The color card sets the main hue and the fin accents.'
              : 'The tail card changes the shape of the fins. Smaller species carry a tiny version.'
  const stamp =
    key === 'glow' && choice
      ? glint(choice)
      : key === 'color' && choice
        ? `<i class="swatch" style="background:${color(palettes[choice][2])}"></i>`
        : motif(key === 'nature' ? 'heart' : 'dna')
  const heading = `<div class="card-heading">${stamp}<div><small>${labels[key]} card</small><h3>${options[key][choice]}</h3><p>${note}</p></div></div>`
  const art =
    key === 'nature'
      ? `<div class="trait-snack">${dishes[choice].svg('dish')}<div><small>Favorite treat when hidden</small><b>${recipes[choice].name}</b></div></div>`
      : `<div class="try-on">${species
          .map(
            (
              s,
              kind
            ) => `<span><span class="tank-tile tint-${kind % 6}">${illustration(key, choice, kind)}</span>
   ${s.name}${!choice && (key === 'color' || key === 'pattern') ? `<small>${word(key, choice, kind)}</small>` : ''}</span>`
          )
          .join('')}</div>`
  const find = (slot: number, n: number) =>
    btn(
      'find-card',
      `<span>${slot ? 'Hidden' : 'Visible'} · ${n}</span>${icon('ChevronRight', 15)}`,
      slot,
      'game-btn' + (slot ? '' : ' mint'),
      !n
    )
  return (
    heading +
    art +
    `<div class="btn-row below">${find(0, row.seen)}${find(1, row.carried)}
    ${t.keeper.egg || t.keeper.newborn !== null ? btn('go', 'Nursery', 'nursery', 'game-btn gold') : btn('plan-card', motif('egg') + 'Find a pair', '', 'game-btn gold')}</div>
    ${bookNote('Each parent passes one of two cards. The same trait can fill both slots.')}`
  )
}

export function albumOrder(sort: Order) {
  const captions = [
    'Favorites first, then recent arrivals',
    'Last to join the album first',
    'Alphabetical, including numbered names',
    'Most friendship hearts first',
    'Newest generations first',
    'Group by species, then by name'
  ]
  return `<div class="order-list">${orders.map((n, i) => btn('album-order', `<span><b>${n}</b><small>${captions[i]}</small></span>${sort === n ? motif('tick') : ''}`, n, 'game-btn', false, pushed(sort === n))).join('')}</div>`
}

export function selectionTag(s: Selection) {
  const label =
    (s.slot ? 'Hidden' : 'Visible') + ' ' + captions[s.key].toLowerCase() + ' · ' + options[s.key][s.choice]
  return `<div class="selected-card">${btn('clear-card', label + icon('X', 14), '', 'game-btn gold', false, `aria-label="Clear ${label}"`)}</div>`
}
