import { btn, bookNote, portrait, nameOf, pushed, cost, fishCard } from './cards.ts'
import { icon } from './icons.ts'
import { motif, motifs } from './keepsakes.ts'
import { species } from './species.ts'
import { wishPrice, word } from './genetics.ts'
import { themes, entrants, showPairs, ribbonChance } from './ribbons.ts'
import { rosettes } from './rosettes.ts'
import { Press } from './post.ts'
import type { Tank, Fish } from './tank.ts'

function percent(x: number) {
  return Number((100 * x).toFixed(2)) + '%'
}
const arrow = icon('ChevronRight', 15)
const pic = (i: number) => rosettes[i].svg('ticket')
function winners(t: Tank, id: number) {
  return t.keeper.awards.find((w) => w.show === id)
}

export function fair(t: Tank) {
  const done = t.keeper.awards.length
  const swimming = t.keeper.awards.some((w) => t.roster[w.fish].swimming)
  const tour = done
    ? swimming
      ? btn('winners', icon('Focus', 18) + 'Winners’ tour', '', 'game-btn mint')
      : '<span>Move a winner to the reef for a tour.</span>'
    : ''
  const cards = themes
    .map((r, id) => {
      const win = winners(t, id)
      const available = win ? 0 : entrants(t, id).length
      const next = win ? nameOf(t.roster[win.fish]) : available ? 'Enter · ' + available : 'See goal'
      const status = win ? 'won' : available ? 'qualified' : 'goal'
      return btn(
        'show',
        `<span class="sash tint-${id % 6}">${pic(id)}</span>
     <span><strong>${r.name}</strong><small>${win ? motif('tick') : available ? motif('heart') : ''}${next}</small></span>`,
        id,
        'medal ' + status
      )
    })
    .join('')
  return `<div class="fair-banner">
    <div class="fair-flags" aria-hidden="true">${Array.from({ length: 15 }, () => '<i></i>').join('')}</div>
    <strong>${done === themes.length ? 'Every ribbon won!' : done + ' / ' + themes.length + ' ribbons'}</strong>
    <p>Fish hatched here can enter at any age.</p>
    ${tour ? '<div class="show-tour">' + tour + '</div>' : ''}
  </div>
  <div class="showcase">${cards}</div>
  ${bookNote('One prize per ribbon. A fish can win several and wear one at a time.')}`
}

function brief(id: number) {
  const r = themes[id]
  return `<div class="award-lead tint-${id % 6}">
   <div class="sash">${pic(id)}</div>
   <div><h3>${r.name}</h3><p>${r.goal}</p>
    <div class="prize">${cost(r.pay)}<b>+${r.xp} XP</b></div>
   </div>
 </div>`
}

export function contest(t: Tank, id: number, offset: number) {
  const win = winners(t, id)
  if (win) {
    const f = t.roster[win.fish]
    const label = f.profile.ribbon === id ? 'Unpin' : 'Wear ribbon'
    return `<div class="won-art">
    <img id="diploma" alt="${nameOf(f)} won the ${themes[id].name} ribbon on day ${win.day}">
    <div class="btn-row">
      ${btn('profile', 'Profile', f.id, 'game-btn')}
      ${btn('pin', pic(id) + label, id, 'game-btn pink')}
      ${btn('print-ribbon', motif('album') + 'Save PNG', id, 'game-btn gold')}
    </div>
    ${bookNote(themes[id].goal + ' · Prize collected')}
   </div>`
  }
  const matches = entrants(t, id),
    limit = 8
  const start = Math.max(0, Math.min(offset, Math.floor((matches.length - 1) / limit) * limit))
  const menu = `<div class="btn-row show-choices">
   ${btn('pair-show', motif('egg') + 'Find pairs', id, 'game-btn mint')}
   ${btn('go', 'Nursery', 'nursery', 'game-btn')}
  </div>`
  const header = brief(id) + `<p class="fair-hint">${themes[id].hint}</p>`
  if (!matches.length)
    return (
      header +
      `<div class="show-wait">${motif('egg')}
   <h3>No entries yet</h3><p>Try a pair with a chance of earning this ribbon.</p>
  </div>` +
      menu
    )
  const pager =
    matches.length > limit
      ? `<div class="pager">
   ${btn('slide', 'Prev', -limit, 'game-btn', start === 0)}<span>${start / limit + 1} / ${Math.ceil(matches.length / limit)}</span>
   ${btn('slide', 'Next', limit, 'game-btn', start + limit >= matches.length)}
 </div>`
      : ''
  const list = matches
    .slice(start, start + limit)
    .map((f) =>
      fishCard(f, 'nominate', 'Gen ' + f.profile.generation + ' · ' + (f.swimming ? 'Reef' : 'Lagoon'))
    )
    .join('')
  return (
    header +
    `<div class="contest-eligible">Choose your winner · ${matches.length} eligible</div>
   ${pager}<div class="show-entrants">${list}</div>${menu}`
  )
}

export function nomination(t: Tank, id: number, f: Fish) {
  const p = f.profile,
    r = themes[id]
  const parents = p.parents!.map((i) => nameOf(t.roster[i])).join(' + ')
  return (
    brief(id) +
    `<div class="nominee">
   <div class="tank-tile tint-${f.kind % 6}">${portrait(f)}</div>
   <div><h3>${nameOf(f)}</h3><p>${species[f.kind].name} · Gen ${p.generation}</p>
    <p>${parents}</p>
   </div>
 </div>
 <div class="fair-confirm"><h3>Award ${r.name} to ${nameOf(f)}?</h3>
 <p>This ribbon will always belong to ${nameOf(f)}. You can pin or remove it anytime.</p></div>
 <div class="btn-row">
   ${btn('back', 'Go back', '', 'game-btn')}
   ${btn('award', pic(id) + 'Award ribbon', id, 'game-btn gold')}
 </div>`
  )
}

export function matchShow(t: Tank, id: number, mode: number) {
  const k = t.keeper
  const glow = themes[id].rules.find((r) => r.key === 'glow')
  const wish = mode === 2 && glow?.value ? glow.value : 0,
    charm = mode > 0
  const missing = charm && !k.stock.charm
  const low = !!wish && k.garden.pearls < wishPrice
  const options =
    glow && glow.mode !== 'old' && glow.mode !== 'hidden'
      ? `<div class="btn-row fair-options">
   ${btn('show-mode', 'Natural', 0, 'game-btn', false, pushed(!charm))}
   ${btn('show-mode', 'Star charm', 1, 'game-btn', false, pushed(mode === 1))}
   ${glow.value ? btn('show-mode', 'Wish · Moonbeam', 2, 'game-btn', false, pushed(mode === 2)) : ''}
 </div>`
      : ''
  const notice = missing
    ? btn('restock', 'Get charm', 'charm', 'game-btn gold')
    : low
      ? btn('go', 'Gather pearls', 'garden', 'game-btn gold')
      : ''
  const summary = wish
    ? '1 charm + ' + wishPrice + ' pearls per egg · You have ' + k.stock.charm + ' and ' + k.garden.pearls
    : charm
      ? '1 charm per egg · You have ' + k.stock.charm
      : 'A natural egg is free'
  const header = brief(id) + options + `<div class="plan-price">${summary}${notice}</div>`
  if (k.egg || k.newborn !== null)
    return (
      header +
      `<div class="show-wait"><p>${k.egg ? 'An egg is warming in the nursery.' : 'A new baby is waiting to meet you.'}</p></div>
   <div class="btn-row">${btn('go', 'Visit nursery', 'nursery', 'game-btn gold')}</div>`
    )
  const pairs = showPairs(t, id, charm, wish)
  const rows = pairs
    .map(({ a, b, chance }) =>
      btn(
        'show-pair',
        `
   <span class="wish-pair tank-tile tint-${a.kind % 6}">${portrait(a)}${portrait(b)}</span>
   <span class="wish-names">${nameOf(a)} + ${nameOf(b)}<small>${species[a.kind].name}</small></span>
   <b>${percent(chance)}</b>${arrow}`,
        a.id + '-' + b.id,
        'wish-row',
        !!missing || !!low
      )
    )
    .join('')
  return (
    header +
    `<div class="wish-title"><span>Ready pairs</span><span>Ribbon chance</span></div>
  <div class="wish-results">${
    rows ||
    `<div class="empty"><h3>No ready pairs</h3><p>${themes[id].hint}</p>
    <p>Try again when babies grow up or adults finish resting.</p>
    ${btn('go', motif('shop') + 'Visit shop', 'shop', 'game-btn mint')}</div>`
  }</div>
    ${bookNote('Pairs must be unrelated adults of the same species. Pick a pair to review before breeding.')}`
  )
}

export function tracking(id: number, a: Fish, b: Fish, charm: boolean, wish: number, invalid: boolean) {
  const odds = invalid
    ? 'Pair unavailable'
    : percent(ribbonChance(themes[id], a.profile, b.profile, charm, wish)) + ' chance'
  return `<div class="fair-odds"><span>${pic(id)} ${themes[id].name} · ${odds}</span>${btn('untrack-show', 'Clear', '', 'game-btn')}</div>`
}

// A family portrait rendered from the current sprites. The winner ID and
// award day are permanent, the printed names and hats follow the album.
export function diploma(canvas: HTMLCanvasElement, t: Tank, id: number) {
  const w = winners(t, id)!
  const r = themes[id],
    f = t.roster[w.fish],
    g = f.profile.genes
  const p = new Press(canvas)
  p.border()
  const rose = '#a52c5a',
    navy = '#302252',
    ocean = '#2b6189',
    sugar = '#ffe8b1'
  p.fill(32, 30, 736, 440, '#fff9dd')
  p.fill(39, 39, 722, 69, '#ffe4a3')
  p.fill(39, 109, 722, 4, '#cf7d70')
  p.text('Coral Haven   ·   Reef show', 400, 75, 45, navy, 'center')
  p.sprite(motifs.level, 123, 73, 43)
  p.sprite(motifs.level, 677, 73, 43)
  p.text(r.name, 400, 150, 59, rose, 'center', 410)
  p.fill(274, 184, 252, 145, '#9be1f8')
  for (let i = 0; i < 8; i++) {
    p.fill(
      274,
      190 + 17 * i,
      252,
      18,
      ['#8ae3f6', '#7ddbf9', '#6fd4fb', '#67ccfb', '#68c7f7', '#68b9ee', '#67aee9', '#69a8e4'][i]
    )
    p.sprite(motifs.spark, [302, 333, 474, 503][i % 4], 200 + i * 16, 12)
  }
  p.fish(f, 400, 252, 152, true, false, f.profile.hat, id)
  for (const [side, index] of f.profile.parents!.entries()) {
    const parent = t.roster[index]
    const x = side ? 647 : 153
    p.text('Parent', x, 148, 24, ocean, 'center')
    p.fish(parent, x, 218, 117, false, side === 0)
    p.text(parent.profile.name, x, 297, 33, navy, 'center', 211)
  }
  p.text(f.profile.name, 400, 360, 53, navy, 'center', 416)
  p.text(
    [
      word('color', g.color[0], f.kind),
      word('pattern', g.pattern[0], f.kind),
      word('nature', g.nature[0], f.kind)
    ].join('  ·  '),
    400,
    401,
    23,
    rose,
    'center',
    449,
    'Pixel'
  )
  p.fill(37, 427, 726, 34, sugar)
  p.text(
    'Gen ' + f.profile.generation + '   ·   Awarded on day ' + w.day + '   ·   ' + t.aquarium,
    400,
    445,
    28,
    navy,
    'center',
    495
  )
  p.sprite(rosettes[id], 110, 383, 98)
  p.sprite(rosettes[id], 690, 383, 98)
}
