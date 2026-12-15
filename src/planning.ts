import { btn, bookNote, portrait, nameOf, pushed, geneName, glint } from './cards.ts'
import { genes, options, wishPrice } from './genetics.ts'
import { species } from './species.ts'
import { motif } from './keepsakes.ts'
import { icon } from './icons.ts'
import { suggest } from './planner.ts'
import type { Wish, Target } from './planner.ts'
import type { Fish, Tank } from './tank.ts'

const tabNames = ['Color', 'Marks', 'Tail', 'Nature', 'Glow']
function label({ key, choice }: Target) {
  return choice === 0 || (key !== 'color' && key !== 'glow') ? options[key][choice] : geneName(key, choice, 0)
}
export function planning(t: Tank, first: Fish, w: Wish, charm: boolean, desired = 0) {
  const { target, extra, pinned } = w
  const { key, choice } = target
  const stock = t.keeper.stock.charm
  const hasGlow = key === 'glow' || extra?.key === 'glow'
  const matches = suggest(t, w, first, charm, desired)
  const tabs = genes
    .map((g, i) => btn('wish-key', tabNames[i], g, 'tab', g === extra?.key, pushed(key === g)))
    .join('')
  const choices = options[key]
    .map((_, i) => btn('wish-choice', label({ key, choice: i }), i, 'game-btn', false, pushed(choice === i)))
    .join('')
  const filter = extra
    ? btn(
        'drop-trait',
        label(extra) + icon('X', 14),
        '',
        'game-btn gold',
        false,
        `aria-label="Remove ${options[extra.key][extra.choice]}"`
      )
    : btn('plus-trait', icon('Plus', 14) + 'Add trait', '', 'game-btn')
  const lock = btn(
    'pair-pin',
    motif(pinned ? 'tick' : 'heart') + '<span>With ' + nameOf(first) + '</span>',
    '',
    'game-btn',
    false,
    pushed(pinned)
  )
  const toggle = stock
    ? btn('charm', (charm ? motif('tick') : '') + 'Use charm', '', 'game-btn', false, pushed(charm))
    : btn('restock', 'Get charm', 'charm', 'game-btn')
  const heading = `<div class="wish-title"><span>${extra ? label(extra) + ' + ' : ''}${label(target)}</span><span>${extra ? 'Both traits' : 'Chance'}</span></div>`
  const wait = pinned && t.keeper.eligible(first)
  const help = desired
    ? 'Only pairs that can honor your ' + options.glow[desired] + ' wish are shown.'
    : hasGlow
      ? 'A new glow can only be one that neither parent carries. ' +
        (charm ? 'A star charm always rolls a new glow.' : 'New glows appear in 1 out of 8 eggs on average.')
      : 'Odds include hidden cards. Classic means the species’ original look.'
  const none = desired
    ? 'Your ' +
      options.glow[desired] +
      ' wish limits the possible pairs and glows. Try clearing it to see other options.'
    : wait
      ? nameOf(first) + ' is growing or resting. Unpin to see other pairs.'
      : hasGlow && charm
        ? 'Try turning off the charm to allow inherited glows.'
        : extra
          ? 'Try a different combination or remove the first trait.'
          : 'Some traits are hidden. Try another color or pair, or visit the shop for more fish.'
  return `<div class="book-tabs wish-tabs">${tabs}</div>
    <div class="wish-choices">${choices}</div>
    <div class="btn-row wish-filters">${filter}${lock}${hasGlow || charm ? toggle : ''}</div>
    ${desired ? `<div class="glow-choice"><span>${glint(desired)}${options.glow[desired]} · ${wishPrice} pearls</span>${btn('clear-wish', 'Clear wish', '', 'game-btn')}</div>` : ''}
    ${heading}
    <div class="wish-results">${
      matches
        .map(({ a, b, chance }) => {
          const mark = Number((100 * chance).toFixed(2))
          return btn(
            'best-pair',
            `<span class="wish-pair tank-tile tint-${a.kind % 6}">${portrait(a)}${portrait(b)}</span>
       <span class="wish-names">${nameOf(a)} + ${nameOf(b)}<small>${species[a.kind].name}</small></span>
       <b>${mark}%</b>${icon('ChevronRight', 17)}`,
            a.id + '-' + b.id,
            'wish-row',
            false,
            `aria-label="Choose ${nameOf(a)} and ${nameOf(b)}, ${mark}% chance"`
          )
        })
        .join('') ||
      `<div class="empty"><h3>No ready pairs</h3><p>${none}</p>${!wait ? btn('go', motif('shop') + 'Visit shop', 'shop', 'game-btn mint') : ''}</div>`
    }</div>
    ${bookNote((matches.length ? 'Pick a pair to review in the nursery. ' : '') + help)}`
}
