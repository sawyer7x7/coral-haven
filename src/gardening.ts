import { routines } from './companions.ts'
import { helperStat, helpers } from './helpers.ts'
import { helperTiles, spriteNumber } from './helpart.ts'
import { office } from './postoffice.ts'
import {
  bedNames,
  projects,
  ready,
  grown,
  shopDecorCount,
  coralColors,
  waitForCare,
  pearlLimit,
  yieldRate
} from './garden.ts'
import { sprig } from './workshop.ts'
import { motif, decorSprites } from './keepsakes.ts'
import { arrangeButton, btn, bookNote, tabs, pushed, clock, color, meter } from './cards.ts'
import { secondsLeft } from './keeper.ts'
import type { Keeper } from './keeper.ts'
import type { Tank } from './tank.ts'

export const price = (n: number | string) =>
  `<span class="price-pearl">${motif('pearl')}${n}<span class="reader"> pearls</span></span>`
const conditions = ['daylight', 'moonlight', 'rain']
function state(t: Tank, i: number) {
  const k = t.keeper,
    plot = k.garden.plots[i]
  const n = ready(plot),
    full = n === pearlLimit
  const sec = full ? 0 : Math.ceil((n + 1 - plot.charge) / (yieldRate(t.eco, i) * t.keeper.pearlSpeed))
  const next = full ? 'Full' : '+1 in ~' + clock(sec)
  const wait = secondsLeft(plot.tended + waitForCare, k.time)
  return {
    tip: full ? 'Full' : wait ? 'Tend · ' + wait + 's' : 'Tend',
    blocked: full || !!wait,
    n,
    next,
    ratio: full ? 1 : plot.charge - n
  }
}
function bed(t: Tank, i: number) {
  const k = t.keeper,
    p = k.garden.plots[i],
    c = grown(t.eco, i)
  const title = bedNames[i]
  const summary = `<header><h3>${title}</h3><p>Likes ${conditions[i]}</p></header>`
  const drawing = `<span class="tank-tile tint-${i + 1}">${sprig(i, p.shade).svg('twig')}${c ? `<small id="growth-${i}">${Math.round(c.growth * 100)}% grown</small>` : ''}</span>`
  if (!c) {
    const next = i === 0 || !!grown(t.eco, i - 1)
    return `<article class="garden-bed not-yet">${drawing}${summary}
      ${btn('garden-plant', next ? motif('sprig') + 'Plant · Free' : motif('lock') + 'Plant in order', i, 'game-btn mint', !next)}
    </article>`
  }
  const s = state(t, i)
  return `<article class="garden-bed" id="plot-${i}">${drawing}${summary}
    <div class="pearl-stat">${price(s.n + ' / ' + pearlLimit)}<span class="garden-time">${s.next}</span></div>
    ${meter(s.ratio)}
    <div class="plant-care">${btn('tend', s.tip, i, 'game-btn mint', s.blocked)}
      ${btn('colors', 'Color', i, 'game-btn')}</div></article>`
}

export function garden(t: Tank, tab: string) {
  const k = t.keeper
  const menu = tabs(['Garden', 'Helpers', 'Workshop', 'Pearl post'], tab, 'garden-tab')
  if (tab === 'Helpers') return menu + helperBoard(t)
  if (tab === 'Pearl post') return menu + office(k)
  if (tab === 'Workshop') {
    return (
      menu +
      (k.cabinet.length ? '<div class="workshop-link">' + arrangeButton(k) + '</div>' : '') +
      `<div class="shop-grid workshops">${projects
        .map((d, i) => {
          const item = k.cabinet.find((o) => o.index === i + shopDecorCount)
          const label = item
            ? '<span class="owned">' + motif('tick') + (item.shown ? 'Placed' : 'Made') + '</span>'
            : price(d.pearls)
          return btn(
            'plan',
            `<span class="tank-tile tint-${i}">${decorSprites[i + shopDecorCount][Number(t.eco.night > 0.45)].svg('trade-art')}</span>
      <span class="product-label"><span>${d.name}</span>${label}</span>`,
            i,
            'merch'
          )
        })
        .join('')}</div>` +
      bookNote('Collect pearls from your coral garden. Each decoration is yours to keep.')
    )
  }
  const harvest = k.harvest
  return (
    menu +
    `<div class="flowerbeds">${bedNames.map((_, i) => bed(t, i)).join('')}</div>
    <div class="btn-row below">${btn('gather', 'Gather ' + price(harvest), '', 'game-btn gold', !harvest)}${btn('go', motif('sprig') + 'Sea garden', 'meadow', 'game-btn mint')}${btn('close', 'See reef', '', 'game-btn')}</div>` +
    bookNote(
      'Tend a coral for faster growth. Each holds three pearls until you collect them, here or by tapping them in the reef.'
    )
  )
}
export function updateGarden(node: HTMLElement, t: Tank) {
  for (let i = 0; i < bedNames.length; i++) {
    const plot = node.querySelector<HTMLElement>('#plot-' + i),
      c = grown(t.eco, i)
    if (!plot || !c) continue
    const s = state(t, i)
    const fill = plot.querySelector<HTMLElement>('.meter b')!
    fill.style.width = (s.ratio * 100).toFixed(1) + '%'
    const next = plot.querySelector<HTMLElement>('.garden-time')!
    if (next.textContent !== s.next) next.textContent = s.next
    const tend = plot.querySelector<HTMLButtonElement>('[data-act=tend]')!
    if (tend.textContent !== s.tip) tend.textContent = s.tip
    tend.disabled = s.blocked
    const size = plot.querySelector('small')!
    const h = Math.round(c.growth * 100) + '% grown'
    if (size.textContent !== h) size.textContent = h
  }
}
export function dyes(k: Keeper, i: number) {
  const shade = k.garden.plots[i].shade
  return `<div class="pair-title">${bedNames[i]} · Choose a color</div>
    <div class="shop-grid">${coralColors
      .map(([name, , tip], id) =>
        btn(
          'shade',
          `<span class="tank-tile tint-0">${sprig(i, id).svg('trade-art')}</span>
       <span class="product-label"><span>${name}</span>${id === shade ? motif('tick') : `<i class="swatch" style="background:${color(tip)}"></i>`}</span>`,
          id,
          'merch',
          false,
          pushed(id === shade)
        )
      )
      .join('')}</div>
    <div class="btn-row below">${btn('back', 'Back', '', 'game-btn')}${btn('close', 'See reef', '', 'game-btn mint')}</div>`
}
export function project(t: Tank, i: number) {
  const d = projects[i],
    k = t.keeper,
    index = i + shopDecorCount
  const item = k.cabinet.find((o) => o.index === index)
  const need = d.pearls - k.garden.pearls
  return `<div class="detail-flex">
    <div class="tank-tile feature tint-${i}">${decorSprites[index][Number(t.eco.night > 0.45)].svg('trade-art')}</div>
    <div class="item-copy"><h3>${d.name}</h3><p>${d.info}</p>
    ${!item && need > 0 ? `<p class="notice">Gather ${price(need)} more</p>` : ''}
    <div class="btn-row">${
      item
        ? btn('place', item.shown ? 'Move' : 'Place', index, 'game-btn mint') +
          (item.shown ? btn('hide-decor', 'Store', index, 'game-btn') : '')
        : btn('craft', 'Craft ' + price(d.pearls), i, 'game-btn gold', need > 0) +
          (need > 0 ? btn('beds', motif('sprig') + 'Garden', '', 'game-btn mint') : '')
    }
      ${item?.shown ? btn('close', 'See reef', '', 'game-btn gold') : ''}</div>
    </div></div>`
}

function helperBoard(t: Tank) {
  const k = t.keeper
  return (
    `<div class="flowerbeds helper-board">${helpers
      .map((o, i) => {
        const h = k.helpers.find((r) => r.id === i)
        const outfit = h?.coat ?? 0
        const drawing = helperTiles[spriteNumber(i, outfit, h?.hellos ? 3 : 0)].svg('twig')
        const label = `<span class="tank-tile tint-${[2, 1, 3][i]}">${drawing}<small>${o.kind}</small></span>`
        const intro = `<header><h3>${o.name}</h3></header><p>${o.description}</p>`
        const actions = h
          ? `<span id="helper-${i}" class="helper-status">${helperStat(t, h)}</span>
        <div class="helper-actions">${btn(
          'coat',
          `<b style="--patch:${
            [
              ['#c883ff', '#ffbc3a', '#ff7997'],
              ['#ff6559', '#5482ee', '#b6e645'],
              ['#ff9b57', '#82db6e', '#879dff']
            ][i][outfit]
          }"></b>${o.coats[outfit]}`,
          i,
          'game-btn',
          false,
          `aria-label="Change ${o.name}’s color. Current color ${o.coats[outfit]}"`
        )}
        ${btn('helper-rest', h.active ? 'Rest' : 'Wake', i, 'game-btn ' + (h.active ? '' : 'mint'), false, `aria-label="${h.active ? 'Rest' : 'Wake'} ${o.name}"`)}
        ${btn('helper-friends', routines[i].title, i, 'game-btn mint helper-visit')}</div>`
          : `<div class="helper-buy">${k.garden.pearls < o.cost ? `<small>Gather ${o.cost - k.garden.pearls} more</small>` : ''}
        ${btn('adopt-helper', 'Welcome ' + price(o.cost), i, 'game-btn mint', k.garden.pearls < o.cost, `aria-label="Welcome ${o.name} for ${o.cost} pearls"`)}</div>`
        return `<article class="garden-bed">${label}${intro}${actions}</article>`
      })
      .join('')}</div>
  <div class="btn-row">${btn('garden-tab', motif('pearl') + 'Garden', 'Garden', 'game-btn')}${btn('go', 'Reef history', 'history', 'game-btn')}${btn('close', 'See reef', '', 'game-btn gold')}</div>` +
    bookNote(
      'Choose an activity to watch a fish join in. Each helper earns a new color after meeting five different species. Tap a helper in the water to say hello.'
    )
  )
}
export function updateHelpers(node: HTMLElement, t: Tank) {
  for (const h of t.keeper.helpers) {
    const el = node.querySelector('#helper-' + h.id),
      status = helperStat(t, h)
    if (el && el.textContent !== status) el.textContent = status
  }
}
