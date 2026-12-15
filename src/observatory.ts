import { catalog } from './catalog.ts'
import { btn, clock, bookNote, glint, nameOf, portrait, pushed } from './cards.ts'
import { stardust } from './starart.ts'
import { skyWidth, skyHeight } from './skyprint.ts'
import { motif } from './keepsakes.ts'
import { icon } from './icons.ts'
import { options, wishPrice, outcomes } from './genetics.ts'
import {
  constellation,
  constellations,
  firstLine,
  readyIn,
  firstLights,
  starMethods,
  starOdds,
  starPlan
} from './constellations.ts'
import type { Tank, Fish } from './tank.ts'

const badge = (i: number) => stardust[i].svg('sky-badge')
const percent = (p: number) => Number((p * 100).toFixed(2)) + '%'
const glows = (n: number) => '<span>' + glint(n) + options.glow[n] + '</span>'
function recipe(id: number) {
  const [, x, y] = constellations[id]
  return `<span class="sky-pair">${glows(x)} + ${glows(y)}</span>`
}

export function stars(t: Tank) {
  const discovered = firstLights(t)
  const count = discovered.filter(Boolean).length
  const waiting = count - t.keeper.starGifts.length
  const grid = constellations
    .map(([label, a, b], id) => {
      const found = discovered[id]
      const status = found ? (t.keeper.starGifts.includes(id) ? 'done' : 'waiting') : ''
      const flag = status === 'waiting' ? '<small>Gift</small>' : status === 'done' ? motif('tick') : ''
      const words = [
        label,
        options.glow[a] + ' + ' + options.glow[b],
        status === 'waiting' ? 'Claim a gift' : status === 'done' ? 'Found' : 'Undiscovered'
      ].join(' · ')
      return btn(
        'star',
        badge(id) + '<span>' + label + '</span>' + flag,
        id,
        'sky-entry ' + status,
        false,
        'title="' + words + '" aria-label="' + words + '"'
      )
    })
    .join('')
  return `<div class="goal-summary"><span>${count} / ${constellations.length} found${waiting ? ' · ' + waiting + (waiting === 1 ? ' gift' : ' gifts') : ''}</span>
   ${btn('glow-book', motif('spark') + 'Glows', '', 'game-btn')}</div>
   <div class="sky-grid">${grid}</div>
   ${bookNote('Two different glows on one fish make a constellation at night. Choose a pattern to see its story and find a pair for the nursery.')}`
}

export function starFish(t: Tank, id: number, fish: number) {
  const f = t.roster[fish]
  return f && constellation(f.profile.genes.glow) === id ? f : firstLights(t)[id]
}
export function sky(t: Tank, id: number, fish: number) {
  const [name, , , story] = constellations[id]
  const actor = starFish(t, id, fish)
  const gift = actor && !t.keeper.starGifts.includes(id)
  const total = actor ? t.roster.filter((f) => constellation(f.profile.genes.glow) === id).length : 0
  const arrow = (n: number) =>
    btn(
      'sky-change',
      icon(n > 0 ? 'ChevronRight' : 'ArrowLeft', 17),
      n,
      'small-sq',
      false,
      'aria-label="' + (n > 0 ? 'Next' : 'Previous') + ' constellation"'
    )
  const profile = actor ? btn('profile', motif('heart') + nameOf(actor), actor.id, 'game-btn pink') : ''
  const watch = actor?.swimming
    ? btn('sky-watch', icon('Focus', 16) + 'Follow at 10 PM', actor.id, 'game-btn')
    : ''
  const flag = gift
    ? btn('sky-gift', motif('spark') + 'Claim gift', id, 'game-btn gold')
    : actor
      ? '<b>' + motif('tick') + ' Gift collected</b>'
      : ''
  const clue = actor
    ? actor.swimming
      ? 'Follow sets the clock to 10 PM. Resume the cycle in Lighting.'
      : 'Move this fish to the reef to see its constellation at night.'
    : 'Hatch a fish with both glows, one visible and one hidden. Either can show.'
  return `<div class="sky-caption">${arrow(-1)}<h3 aria-live="polite">${name}</h3>${arrow(1)}${recipe(id)}</div>
   <canvas width="${skyWidth}" height="${skyHeight}" data-harbor="${actor?.id ?? -1}" aria-label="${name} above the harbor${actor ? ' with ' + nameOf(actor) : ''}"></canvas>
   <p class="sky-story">${story}</p>
   <div class="sky-gift">${flag}${!actor || gift ? '<span>' + (!actor ? 'First match · ' : '') + '1 charm + ' + wishPrice + ' pearls + 15 XP</span>' : ''}${total > 1 ? btn('sky-other', 'Next fish · ' + total, '', 'game-btn') : ''}</div>
   <div class="btn-row sky-links">${profile}${watch}${btn('go', motif('egg') + 'Find pairs', 'sky-plan', 'game-btn mint')}${btn('go', motif('spark') + 'All stars', 'stars', 'game-btn')}</div>
   ${bookNote(clue)}`
}

function nextSteps(t: Tank, id: number, mode: number) {
  const [, x, y] = constellations[id]
  const carriers = t.roster.filter((f) => f.profile.genes.glow.includes(x) || f.profile.genes.glow.includes(y))
  const k = t.keeper
  const directions = (title: string, hint: string, actions: string) =>
    `<div class="sky-guide"><h3>${title}</h3><p>${hint}</p><div class="btn-row">${actions}</div></div>`
  const see = (f: Fish) => btn('source', 'See traits', f.id, 'game-btn')
  if (carriers.length) {
    const later = starPlan(t, id, starMethods[mode], true)[0]
    if (later) {
      const { a, b, chance } = later
      const due = Math.max(readyIn(t, a), readyIn(t, b))
      const timer = `<span class="sky-timer" data-due="${t.keeper.time + due}">${clock(due)}</span>`
      const growing = [a, b].some((f) => k.eligible(f).startsWith('Growing'))
      return directions(
        growing ? 'Growing up' : 'Resting',
        nameOf(a) + ' + ' + nameOf(b) + ' will have a ' + percent(chance) + ' chance. Ready in ' + timer + '.',
        btn('source', nameOf(a), a.id, 'game-btn') + btn('source', nameOf(b), b.id, 'game-btn')
      )
    }
    if (mode) {
      const free = starPlan(t, id, 'Natural', true)[0]
      if (free)
        return directions(
          'Try a natural egg',
          'A charm always adds a new glow. ' +
            nameOf(free.a) +
            ' and ' +
            nameOf(free.b) +
            ' can pass both glows to a baby without one.',
          btn('sky-mode', 'Natural pairs', 0, 'game-btn mint')
        )
    }
    const candidate = carriers
      .filter((f) => constellation(f.profile.genes.glow) !== id)
      .sort((a, b) => readyIn(t, a) - readyIn(t, b))[0]
    const partner = candidate && catalog.find((p) => p.fish?.kind === candidate.kind)
    if (partner)
      return directions(
        'Start a new family',
        nameOf(candidate) +
          ' carries one glow and needs an unrelated partner. Try adopting ' +
          partner.name +
          ' from the shop.',
        see(candidate) + btn('item', motif('shop') + 'See ' + partner.name, partner.id, 'game-btn mint')
      )
  }
  const start = firstLine(t, id)
  const nursery = btn('go', motif('egg') + 'Nursery', 'nursery', 'game-btn')
  if (start) {
    const { a, b, wish, partner } = start
    const next = partner
      ? 'Pair the grown baby with ' + nameOf(partner) + ' for a chance at ' + constellations[id][0] + '.'
      : 'Pair the grown baby with a new, unrelated adult of the same species.'
    const desired = mode === 2 ? wish : 0
    const chance = outcomes('glow', a.profile.genes, b.profile.genes, mode > 0, desired).reduce(
      (sum, [v, p]) => sum + (v === x || v === y ? p : 0),
      0
    )
    const setup = desired
      ? 'A wish guarantees ' + options.glow[desired] + '.'
      : 'The baby has a ' +
        percent(chance) +
        ' chance of showing ' +
        options.glow[x] +
        ' or ' +
        options.glow[y] +
        '.'
    const disabled = (mode > 0 && !k.stock.charm) || (!!desired && k.garden.pearls < wishPrice)
    const label = desired ? 'Review wish' : mode ? 'Review charm' : 'Review free egg'
    return directions(
      'First, hatch a glow',
      'Try ' + nameOf(a) + ' + ' + nameOf(b) + '. ' + setup + ' ' + next,
      btn(
        'sky-start',
        motif('egg') + label,
        mode + '-' + a.id + '-' + b.id + '-' + desired,
        'game-btn mint',
        disabled
      )
    )
  }
  return directions(
    'No ready pairs',
    'Let babies grow or adults finish resting, or add an unrelated fish of the same species.',
    nursery
  )
}

export function matchStars(t: Tank, id: number, mode: number) {
  const k = t.keeper
  const method = starMethods[mode]
  const missing = mode > 0 && !k.stock.charm
  const low = mode === 2 && k.garden.pearls < wishPrice
  const notice = missing
    ? btn('restock', 'Get charm', 'charm', 'game-btn gold')
    : low
      ? btn('beds', 'Gather pearls', '', 'game-btn gold')
      : ''
  const cost =
    mode === 2
      ? '1 charm + ' + wishPrice + ' pearls · You have ' + k.stock.charm + ' and ' + k.garden.pearls
      : mode === 1
        ? '1 charm per egg · You have ' + k.stock.charm
        : 'Natural eggs are free'
  const modes = starMethods
    .map((label, i) => btn('sky-mode', label, i, 'game-btn', false, pushed(i === mode)))
    .join('')
  const header = `<div class="sky-caption plan">${badge(id)}<h3>${constellations[id][0]}</h3>${recipe(id)}</div>
   <div class="btn-row fair-options">${modes}</div><div class="plan-price">${cost}${notice}</div>`
  if (k.egg || k.newborn !== null)
    return (
      header +
      `<div class="show-wait"><p>${k.egg ? 'An egg is warming in the nursery.' : 'A baby is waiting to meet you.'}</p></div>
  <div class="btn-row below">${btn('go', 'Visit nursery', 'nursery', 'game-btn gold')}</div>`
    )
  if (k.full)
    return (
      header + bookNote(k.roomWarning) + (k.journey ? btn('jump', 'My tanks', 'tanks', 'game-btn gold') : '')
    )
  const matches = starPlan(t, id, method)
  const rows = matches
    .map(({ a, b, chance, wish }) =>
      btn(
        'sky-pair',
        `
    <span class="wish-pair tank-tile tint-${a.kind % 6}">${portrait(a)}${portrait(b)}</span>
    <span class="wish-names">${nameOf(a)} + ${nameOf(b)}<small>${wish ? 'Wish for ' + options.glow[wish] : mode ? 'Surprise glow' : 'Natural egg'}</small></span>
    <b>${percent(chance)}</b>${icon('ChevronRight', 15)}`,
        a.id + '-' + b.id,
        'wish-row',
        !!missing || low
      )
    )
    .join('')
  const note = mode
    ? method === 'Wish'
      ? 'A wish sets the visible glow. The baby still needs the other glow on its hidden card.'
      : 'A charm gives a random glow new to both parents. The other glow must pass to the hidden card.'
    : 'Two parents can each pass a different glow. With only one glow between them, a lucky mutation can supply the other.'
  return (
    header +
    `${rows ? '<div class="wish-title"><span>Ready pairs</span><span>Star chance</span></div>' : ''}
  <div class="wish-results">${rows || nextSteps(t, id, mode)}</div>
    ${bookNote(note + (rows ? ' Pick a pair to review before breeding.' : ''))}`
  )
}

export function starTracker(
  id: number,
  a: Fish,
  b: Fish | undefined,
  charm: boolean,
  wish: number,
  blocked: boolean
) {
  const label =
    blocked || !b
      ? 'Pair unavailable'
      : percent(starOdds(id, a.profile.genes.glow, b.profile.genes.glow, charm, wish)) + ' chance'
  return `<div class="fair-odds"><span>${badge(id)} ${constellations[id][0]} · ${label}</span>${btn('untrack-sky', 'Clear', '', 'game-btn')}</div>`
}
