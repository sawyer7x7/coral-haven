import {
  btn,
  bookNote,
  cost,
  fishArt,
  geneName,
  nameOf,
  portrait,
  proceed,
  productArt,
  pushed
} from './cards.ts'
import { orderFee, quote, variety } from './catalog.ts'
import type { Product } from './catalog.ts'
import { moonMark, starry } from './dreamart.ts'
import { exemplar, nearest, pinLimit, sameSketch, targets, traitCount } from './dreams.ts'
import type { Dream, Tracked } from './dreams.ts'
import { carryChance, dreamPlan } from './dreamplan.ts'
import type { PairPlan, Route } from './dreamplan.ts'
import { genes, labels, likes, options, outcomes, wishPrice, word } from './genetics.ts'
import type { Gene } from './genetics.ts'
import { motif } from './keepsakes.ts'
import { icon } from './icons.ts'
import type { Target } from './planner.ts'
import { species } from './species.ts'
import type { Fish, Tank } from './tank.ts'

const percent = (p: number) => Number((100 * p).toFixed(p < 0.001 ? 4 : 2)) + '%'
const names = (kind: number, cards: Target[]) => cards.map((c) => word(c.key, c.choice, kind)).join(' · ')
const description = (d: Dream) => names(d.kind, targets(d))
const lineLabels = ['Color', 'Marks', 'Tail', 'Nature', 'Glow']
const peek = (d: Dream) => fishArt(d.kind, exemplar(d), -1, d.picks[3] === 1)
const arrow = icon('ChevronRight', 16)
const isPinned = (t: Tank, d: Dream) => t.keeper.dreams.some((x) => sameSketch(x, d))

function pin(t: Tank, d: Dream) {
  if (isPinned(t, d))
    return btn('unpin', motif('tick') + 'Pinned', '', 'game-btn pink', false, 'aria-label="Unpin sketch"')
  if (t.keeper.dreams.length >= pinLimit) return btn('go', 'Pins full', 'pinned', 'game-btn pink')
  return btn('pin-sketch', motif('heart') + 'Pin sketch', '', 'game-btn pink', !traitCount(d))
}
function summary(d: Dream) {
  return `<div class="sketch-stub"><span class="tank-tile tint-3">${peek(d)}</span>
 <div><strong>${species[d.kind].name}</strong><p>${description(d)}</p></div></div>`
}
function lines(kind: number, picks: number[], key: Gene, custom?: Target) {
  return `<div class="dream-lines">${picks
    .map((v, i) => {
      const k = genes[i]
      const value = v < 0 ? '<small>Any</small>' : geneName(k, v, kind)
      const flag = k === custom?.key ? motif('pen') : ''
      const help = labels[k] + ', ' + (v < 0 ? 'any' : word(k, v, kind))
      return btn(
        'sketch-gene',
        `<span>${lineLabels[i]}${flag}</span>${value}${arrow}`,
        k,
        'game-btn',
        false,
        pushed(k === key) + ' aria-label="' + help + '"'
      )
    })
    .join('')}</div>`
}
function tray(kind: number, key: Gene, choice: number, order = false) {
  const any = order ? '' : btn('pick-card', 'Any', -1, 'game-btn', false, pushed(choice < 0))
  return `<div class="wish-choices sketch-options">${any}${options[key].map((_, i) => btn('pick-card', geneName(key, i, kind), i, 'game-btn', false, pushed(choice === i))).join('')}</div>`
}
export function sketch(t: Tank, d: Dream, key: Gene) {
  const n = traitCount(d)
  const hint =
    key === 'nature' && d.picks[3] >= 0
      ? likes[d.picks[3]]
      : !n
        ? 'Pick at least one trait to start a sketch.'
        : n < 2
          ? 'Any leaves the trait open. Pin two or more traits for the Sweet dreams goal.'
          : 'Pin a sketch to celebrate a matching hatch. Choose Any to leave a trait open.'
  return `<div class="dream-editor">
   <div class="sketch-hero">
    <div class="dream-window">${starry}${peek(d)}</div>
    ${btn('go', proceed(species[d.kind].name), 'sketch-kind', 'game-btn', false, 'aria-label="Choose species, ' + species[d.kind].name + '"')}
   </div>${lines(d.kind, d.picks, key)}
 </div>
 ${tray(d.kind, key, d.picks[genes.indexOf(key)])}
 <div class="btn-row sketch-actions">
   ${btn('new-idea', motif('spark') + 'New idea', '', 'game-btn')}${pin(t, d)}${btn('sketch-plan', proceed('See plan'), '', 'game-btn mint', !n)}
 </div>${bookNote(hint)}`
}
export function kinds(d: Dream) {
  return `<div class="sketch-kinds">${species
    .map((s, i) => {
      const tag = `<span class="tank-tile tint-${i % 6}">${peek({ ...d, kind: i })}</span><span>${s.name}</span>`
      return btn('sketch-as', tag, i, 'parent-card', false, pushed(d.kind === i))
    })
    .join('')}</div>${bookNote('Try your chosen traits on any species.')}`
}
export function pins(t: Tank) {
  const album = t.keeper.dreams
  if (!album.length)
    return `<div class="empty">${moonMark}<h3>Room for eight dreams</h3><p>Choose a species and its traits. Pin the sketch to keep it here.</p>${btn('go', 'Open sketchbook', 'dreams', 'game-btn mint')}</div>`
  return `<div class="goal-summary"><span>${album.length} / ${pinLimit} sketches</span>${btn('blank-sketch', motif('pen') + 'New sketch', '', 'game-btn mint')}</div>
 <div class="pin-book">${album
   .map((d, i) => {
     const { exact, best } = nearest(t, d)
     const note = exact ? motif('tick') + 'Matches ' + nameOf(best!) : 'Find a pair ' + arrow
     return btn('choose-sketch', summary(d) + `<span class="pin-status">${note}</span>`, i, 'wish-row')
   })
   .join(
     ''
   )}</div>${bookNote('Open a sketch to change it, unpin it, or see the best pairs. New pins leave older versions here.')}`
}
export function unpin(d: Dream) {
  return `${summary(d)}${bookNote('Remove this sketch from your pins? Your fish and their hatch memories will stay.')}
 <div class="btn-row sketch-actions">${btn('back', 'Keep pin', '', 'game-btn mint')}${btn('remove-pin', 'Unpin', '', 'game-btn pink')}</div>`
}
export function special(t: Tank, p: Product, key: Gene, order?: Target) {
  const id = t.roster.length
  const g = variety(p.fish!, id, order),
    kind = p.fish!.kind
  const price = quote(p, id, order)
  const note = price > p.price ? 'Special order · +' + orderFee + ' shells' : 'Standard price · no extra charge'
  return `<div class="dream-editor order-editor">
   <div class="sketch-hero">
     <div class="tank-tile tint-${p.art % 6}">${productArt(p)}</div>
     <h3>${p.name}</h3><p>Hidden cards</p>
   </div>${lines(
     kind,
     genes.slice(0, 4).map((k) => g[k][1]),
     key,
     order
   )}
 </div>
 ${tray(kind, key, g[key][1], true)}
 ${bookNote('Change one hidden card for ' + orderFee + ' shells. Changing another card resets the first. The visible look stays the same.')}
 <div class="btn-row sketch-actions">${btn('order-reset', 'Reset', '', 'game-btn', !order)}
 ${btn('apply-order', 'Review ' + cost(price), '', 'game-btn mint')}</div>
 <p class="order-fee">${note}</p>`
}
function pairImages(a: Fish, b: Fish) {
  return `<span class="wish-pair tank-tile tint-${a.kind % 6}">${portrait(a)}${portrait(b)}</span>`
}
function pairButton(t: Tank, p: PairPlan, bridge = false) {
  const { a, b, method, ready, chance } = p
  const k = t.keeper
  const title =
    method === 'natural' ? 'Free' : method === 'charm' ? '1 star charm' : '1 charm + ' + wishPrice + ' pearls'
  const wait = [a, b]
    .filter((f) => k.eligible(f))
    .map((f) => nameOf(f) + (k.eligible(f).startsWith('Growing') ? ' is growing' : ' is resting'))
    .join(' · ')
  const help = !ready
    ? wait
    : method !== 'natural' && !k.stock.charm
      ? 'Get a star charm in the shop'
      : method === 'wish' && k.garden.pearls < wishPrice
        ? 'Gather ' + (wishPrice - k.garden.pearls) + ' more pearls'
        : ''
  const blocked = !!help || !!k.egg || k.newborn !== null || k.full
  return btn(
    bridge ? 'dream-step' : 'dream-pair',
    `${pairImages(a, b)}<span class="wish-names">${nameOf(a)} + ${nameOf(b)}<small>${title}${help ? ' · ' + help : ''}</small></span>
    <b>${percent(chance)}</b>${blocked ? '' : arrow}`,
    [a.id, b.id, method].join('-'),
    'wish-row',
    blocked
  )
}
function steps(t: Tank, d: Dream, route: Route) {
  const [a, b, ...rest] = route.order
  const list = rest
    .map((fish, i) => {
      const keep = names(d.kind, route.carry[i])
      return `<li>Look for a baby carrying <b>${keep}</b> in either slot. Once grown, pair it with <b>${nameOf(fish)}</b>.</li>`
    })
    .join('')
  return `<div class="dream-heading">Across ${route.order.length - 1} hatches</div>
 ${pairButton(t, { a, b, method: 'natural', ready: route.ready, chance: route.chance }, true)}
 <p class="carry-help">Chance the first baby carries <b>${names(d.kind, route.carry[0])}</b>.</p>
 <ol class="generation-steps">${list}</ol>
 ${bookNote('Check the plan after every hatch. The odds above cover the first step only.')}`
}
export function strategy(t: Tank, d: Dream) {
  const k = t.keeper
  const { pairs, missing, orders, route, count } = dreamPlan(t, d)
  const { best, exact, score } = nearest(t, d)
  const near =
    best && score > 0
      ? btn(
          'profile',
          portrait(best) +
            `<span>${exact ? 'Already here' : 'Closest so far · ' + score + '/' + traitCount(d)}<strong>${nameOf(best)}</strong></span>` +
            arrow,
          best.id,
          'closest-fish'
        )
      : ''
  const hint = !count
    ? 'Bring home two unrelated ' + species[d.kind].name.toLowerCase() + ' to start a family.'
    : count === 1
      ? 'Your fish needs an unrelated partner of the same species.'
      : missing.length
        ? 'This species is missing cards. Check the special orders below.'
        : 'Try adding an unrelated partner to bring these traits together.'
  const busy = k.newborn !== null || k.egg || k.full
  const magic = d.picks[4] > 0 && pairs.length
  const result = pairs.length
    ? `<div class="dream-heading">Parents <span>All chosen traits</span></div>
   <div class="wish-results">${pairs.map((p) => pairButton(t, p)).join('')}</div>
   ${bookNote('Each chance is for one baby to show the full sketch. ' + (magic ? 'Only a glow neither parent carries can be chosen with a wish. ' : '') + 'Pick a pair to review in the nursery.')}`
    : route
      ? steps(t, d, route)
      : `<div class="route-note"><strong>${missing.length ? 'Missing · ' + names(d.kind, missing) : 'A new partner could help'}</strong><p>${hint}</p></div>`
  const shop = orders
    .map(({ p, order, price, completes, partner, adds }) => {
      const help = order ? 'Hidden ' + word(order.key, order.choice, d.kind) : 'Standard adoption'
      const reason = k.unavailable(p, order)
      const sub =
        reason ||
        (completes
          ? 'Can pair with ' + nameOf(partner!)
          : adds.length
            ? 'Adds ' + names(d.kind, adds)
            : 'Unrelated partner')
      return btn(
        'order-idea',
        `<span class="tank-tile tint-${p.art % 6}">${productArt(p)}</span><span class="wish-names">${p.name}<small>${help} · ${sub}</small></span>${cost(price)}${arrow}`,
        p.id,
        'wish-row'
      )
    })
    .join('')
  return `<div class="dream-plan-top">${summary(d)}${pin(t, d)}</div>
 ${result}
 <div class="btn-row sketch-actions">${busy ? btn('go', k.egg ? 'Check egg' : k.newborn !== null ? 'Meet baby' : 'Album full', 'nursery', 'game-btn gold') : ''}
 ${magic && !k.stock.charm ? btn('restock', 'Get a charm', 'charm', 'game-btn') : ''}
 ${magic && k.garden.pearls < wishPrice ? btn('go', motif('sprig') + 'Garden', 'garden', 'game-btn') : ''}
 ${btn('revise-dream', motif('pen') + 'Edit sketch', '', 'game-btn')}${near}</div>
 <div class="dream-heading">Shop ideas <span>${cost(k.shells)}</span></div>
 <div class="wish-results ideas">${shop}</div>
 ${bookNote('Review a fish before adopting. One hidden card can be changed for ' + orderFee + ' shells. Glows come from eggs.')}`
}
export function trackingDream(info: Tracked, a: Fish, b: Fish | undefined, charm: boolean, desired: number) {
  const { goal, carry } = info
  const cards = carry ?? targets(goal)
  const valid = a.kind === goal.kind && b?.kind === a.kind
  const chance = !valid
    ? 0
    : carry
      ? carryChance(carry, a.profile.genes, b!.profile.genes, charm, desired)
      : cards.reduce(
          (n, c) =>
            n *
            (outcomes(c.key, a.profile.genes, b!.profile.genes, charm, desired).find(
              ([id]) => id === c.choice
            )?.[1] ?? 0),
          1
        )
  const mark = carry ? 'Carry' : 'Show'
  return btn(
    'review-dream',
    `${moonMark}<span>${mark} · ${names(goal.kind, cards)}</span><b>${percent(chance)}</b>${arrow}`,
    '',
    'dream-track'
  )
}
