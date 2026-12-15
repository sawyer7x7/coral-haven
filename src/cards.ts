import { affinities, weatherWord } from './courtship.ts'
import { weatherIcon } from './chrome.ts'
import { homeName, findSpace } from './estates.ts'
import { naturalFish } from './naturalist.ts'
import { favoriteToy, toys } from './toybox.ts'
import { toysAt } from './toyart.ts'
import { constellation, constellations, nightOdds } from './constellations.ts'
import { stardust } from './starart.ts'
import { rosettes } from './rosettes.ts'
import { glowArt } from './auras.ts'
import type { Target } from './planner.ts'
import { resultOf } from './dreams.ts'
import { moonMark } from './dreamart.ts'
import { previews } from './planner.ts'
import { favoriteDish, dishes, recipes } from './tea.ts'
import { mill, seasons } from './seasons.ts'
import { postcard } from './landscape.ts'
import { icon } from './icons.ts'
import { personalSprite, palettes } from './anatomy.ts'
import { motif, hats, decorSprites, supplyTiles } from './keepsakes.ts'
import { categories, catalog, variety, quote, orderFee } from './catalog.ts'
import type { Product, Category } from './catalog.ts'
import {
  genes,
  inheritance,
  labels,
  likes,
  options,
  word,
  trinkets,
  shopHats,
  outcomes,
  nameLimit,
  youthLeft
} from './genetics.ts'
import type { Genome, Gene } from './genetics.ts'
import { species, form, aisleOf, type Aisle } from './species.ts'
import type { Tank, Fish } from './tank.ts'
import { adult, secondsLeft, bondMax } from './keeper.ts'
import type { Keeper } from './keeper.ts'

// Escape even the names that survived a save round trip. Only static
// interface text and escaped values are interpolated into panel markup.
export const safe = (s: string) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
export const nameOf = (f: Fish) => safe(f.profile.name)
export function btn(
  action: string,
  label: string,
  id: string | number = '',
  css = '',
  disabled = false,
  attributes = ''
) {
  return `<button type="button" class="${css}" data-act="${action}" data-id="${id}" ${disabled ? 'disabled' : ''} ${attributes}>${label}</button>`
}
export const pushed = (value: boolean) => 'aria-pressed="' + value + '"'
export const cost = (n: number) =>
  `<span class="cost">${motif('shell')}<span>${n.toLocaleString('en-US')}<span class="reader"> shells</span></span></span>`
export const bookNote = (s: string) => `<p class="book-note">${s}</p>`
export const proceed = (text: string) => text + icon('ChevronRight', 15)
export const tabs = (labels: readonly string[], active: string, action = 'tab') =>
  `<div class="book-tabs">${labels.map((it) => btn(action, it, it, 'tab', false, pushed(active === it))).join('')}</div>`
export function clock(s: number) {
  return s < 60 ? s + 's' : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')
}
export const meter = (progress: number, cls = '') =>
  `<span class="meter ${cls}"><b style="width:${Math.min(100, Math.max(0, progress * 100))}%"></b></span>`
const sizeMemo = new WeakMap<object, string>()
function sprite(key: object, svg: () => string) {
  const item = sizeMemo.get(key)
  if (item) return item
  const picture = svg()
  sizeMemo.set(key, picture)
  return picture
}
export function fishArt(kind: number, g: Genome, hat = -1, happy = false, ribbon?: number) {
  const natural = typeof document !== 'undefined' && document.body?.classList.contains('waterside')
  const shape = natural ? naturalFish(kind, g) : personalSprite(kind, g)
  const drawing = happy ? shape.closed : shape.normal
  const art = sprite(drawing, () =>
    natural
      ? '<img class="fish-art" alt="" draggable="false" src="' + drawing.canvas().toDataURL() + '">'
      : drawing.svg('fish-art')
  )
  return `<span class="portrait sp-${kind}${hat >= 0 ? ' has-hat' : ''}">${art}${ribbon !== undefined ? rosettes[ribbon].svg('award-pin') : ''}${hat >= 0 ? hats[hat].svg('dressed-hat') : ''}${g.glow[0] ? glint(g.glow[0]) : ''}</span>`
}
export function portrait(f: Fish, happy = false) {
  return fishArt(f.kind, f.profile.genes, f.profile.hat, happy, f.profile.ribbon)
}
export function glint(id: number) {
  return sprite(glowArt[id - 1], () => glowArt[id - 1].svg('charm glow-star tone-' + id))
}
export const color = (c: number) => '#' + c.toString(16).padStart(6, '0')
export function geneName(key: Gene, id: number, kind: number) {
  const hue = id ? palettes[id]?.[2] : form[kind].color
  const symbol =
    key === 'color'
      ? `<i class="swatch" style="background:${color(hue)}"></i>`
      : key === 'glow' && id
        ? glint(id)
        : ''
  return `<span class="gene-name">${symbol}${word(key, id, kind)}</span>`
}
export function productArt(p: Product) {
  if (p.category === 'Scenes')
    return p.art === mill
      ? `<span class="season-strip">${seasons.map((_, i) => postcard(mill + i)).join('')}</span>`
      : postcard(p.art)
  if (p.fish) return fishArt(p.fish.kind, variety(p.fish, p.art))
  const tile = p.stock ? supplyTiles[p.art] : p.category === 'Hats' ? hats[p.art] : decorSprites[p.art][0]
  return sprite(p, () => tile.svg('trade-art trade-' + p.category))
}
export function itemFlag(p: Product, k: Keeper) {
  if (k.has(p)) {
    if (p.category === 'Scenes')
      return '<span class="owned">' + motif('tick') + (p.art === k.place ? 'Active' : 'Owned') + '</span>'
    const shown = p.category === 'Decor' && k.cabinet.find((d) => d.index === p.art)?.shown
    return `<span class="owned">${motif('tick')} ${shown ? 'Placed' : 'Owned'}</span>`
  }
  if (k.locked(p)) return `<span class="locked">${motif('lock')} Lv. ${p.level}</span>`
  return cost(p.price)
}

export function arrangeButton(k: Keeper) {
  return k.cabinet.length ? btn('arrange', motif('pen') + 'Arrange reef', '', 'game-btn gold') : ''
}

export function shelves(k: Keeper, category: Category, aisle: Aisle = 'home') {
  const sub =
    category === 'Fish'
      ? `<div class="fish-aisles">
    ${btn('fish-aisle', motif('heart') + 'Reef colors', 'home', 'game-btn', false, pushed(aisle === 'home'))}
    ${btn('fish-aisle', icon('Waves', 18) + 'Offshore <small>' + k.counts.offshore + '/6</small>', 'offshore', 'game-btn', false, pushed(aisle === 'offshore'))}
    ${btn('fish-aisle', motif('sprig') + 'Pond <small>' + k.counts.pond + '/5</small>', 'pond', 'game-btn', false, pushed(aisle === 'pond'))}
   </div>`
      : ''
  return (
    tabs(categories, category, 'category') +
    sub +
    (category === 'Hats'
      ? '<div class="workshop-link">' +
        btn('go', motif('sprig') + 'Travel hats · ' + k.passport.length + '/10', 'atlas', 'game-btn pink') +
        '</div>'
      : '') +
    (category === 'Scenes'
      ? '<div class="workshop-link">' +
        btn('go', motif('sprig') + 'Reef map', 'atlas', 'game-btn pink') +
        btn('go', motif('spark') + 'Scene rotation', 'route', 'game-btn mint') +
        btn('go', motif('sprig') + 'Seasons', 'seasons', 'game-btn') +
        '</div>'
      : '') +
    (category === 'Decor'
      ? '<div class="workshop-link">' +
        btn('go', toysAt[0].tile.svg('charm') + 'Toys', 'toys', 'game-btn gold') +
        btn('workshop', motif('pearl') + 'Pearl workshop', '', 'game-btn mint') +
        btn('go', motif('spark') + 'Desk treasures', 'treasures', 'game-btn pink') +
        arrangeButton(k) +
        '</div>'
      : '') +
    (category === 'Supplies'
      ? '<div class="workshop-link">' +
        btn('go', toysAt[1].tile.svg('charm') + 'Water toys', 'toys', 'game-btn gold') +
        '</div>'
      : '') +
    `<div class="shop-grid ${category === 'Scenes' ? 'scenic' : ''}">${catalog
      .filter((p) => p.category === category && (!p.fish || aisleOf(p.fish.kind) === aisle))
      .map((p) =>
        btn(
          'item',
          `<span class="tank-tile tint-${p.art % 6}">${productArt(p)}${p.stock ? `<small>${k.stock[p.stock]} left</small>` : ''}</span>
       <span class="product-label"><span>${p.name}${p.category === 'Scenes' && p.art === mill ? ' <span class="season-label">· Four seasons</span>' : ''}${p.quantity! > 1 ? ' ×' + p.quantity : ''}</span>${itemFlag(p, k)}</span>`,
          p.id,
          'merch' + (k.locked(p) ? ' future' : '')
        )
      )
      .join('')}</div>` +
    bookNote(
      category === 'Scenes'
        ? 'Preview any scene with your school. Each scene remembers its own layout.'
        : category === 'Hats'
          ? 'Each hat unlocks for the whole school.'
          : category === 'Decor'
            ? 'Each scene remembers its own layout. Pick a decoration to move it or tuck it away.'
            : category === 'Supplies'
              ? 'Use snacks on a fish’s profile and charms in the nursery.'
              : aisle === 'pond'
                ? 'Open a card to unlock a friend early. In real life, freshwater friends and reef fish need different homes.'
                : aisle === 'offshore'
                  ? 'Offshore fish arrive as adults. A second adoption gives them an unrelated partner.'
                  : 'Adopt an adult fish. Its hidden traits can surprise you later.'
    )
  )
}
function nestingGuide(kind: number) {
  const pref = affinities[kind]
  return (
    'Natural nests need ' + weatherWord[pref.weather] + ' and a tank with at least ' + pref.spaces + ' places.'
  )
}
export function story(t: Tank, f: Fish) {
  const record = f.profile.nestStory
  if (!record || !f.profile.parents) return ''
  const parents = f.profile.parents.map((id) => nameOf(t.roster[id])).join(' and ')
  return `<p class="birth-story">${icon(weatherIcon[record.sky], 16)} ${parents} ${record.natural ? 'nested on their own' : 'nested with your help'} at ${homeName(record.home)} in ${weatherWord[record.sky]}.</p>`
}
export function itemDetail(t: Tank, p: Product, done = false, order?: Target) {
  const k = t.keeper
  const reason = k.unavailable(p, order)
  if (p.category === 'Scenes') {
    const active = p.art === k.place
    const choice = k.has(p)
      ? btn('travel', active ? 'See reef' : 'Use scene', p.art, 'game-btn mint')
      : btn('buy', 'Buy ' + cost(p.price), p.id, 'game-btn gold', !!reason)
    const seasonal = p.art === mill
    const sample = seasonal
      ? `<div class="season-preview">
       <div class="season-samples">${seasons.map((name, i) => btn('preview-season', postcard(mill + i) + '<span>' + name + '</span>', i, 'merch', false, 'aria-label="Preview ' + name + '"')).join('')}</div>
       <p>Tap a season for a free preview with your fish.</p>
     </div>`
      : `<div class="map-frame">${postcard(p.art)}</div>`
    return `<div class="scenery">${sample} 
      <h3>${p.name}</h3><p>${p.info}</p>
      ${!k.has(p) && reason ? `<p class="notice">${motif('lock')}${reason}</p>` : ''}
      <div class="btn-row">
      ${seasonal ? btn('go', seasons[k.season] + ' · Seasons', 'seasons', 'game-btn') : active ? '' : btn('preview', 'Preview', p.art, 'game-btn')}
      ${choice}${k.locked(p) ? btn('island', 'Earn early access', p.art, 'game-btn pink') : ''}${!k.has(p) && reason ? (seasonal && k.locked(p) ? btn('jump', 'Pond friends', 'pond', 'game-btn mint') : btn('go', 'Keeper goals', 'progress', 'game-btn')) : ''}</div>
      </div>`
  }
  const bonus = k.early(p)
  const isDecor = p.category === 'Decor'
  const owned = k.has(p)
  const here = isDecor && k.cabinet.find((d) => d.index === p.art)?.shown
  const confirm = p.fish ? 'Adopt' : 'Buy'
  const price = quote(p, t.roster.length, order)
  const action = btn(
    'buy',
    confirm + ' ' + cost(price),
    p.id,
    'game-btn gold',
    !!reason,
    p.fish ? 'data-quote="' + price + '" data-residents="' + t.roster.length + '"' : ''
  )
  const option = p.fish
    ? btn(
        'carrier',
        motif('dna') +
          '<span>' +
          (order
            ? 'Hidden ' +
              word(order.key, order.choice, p.fish.kind) +
              (price > p.price ? ' · +' + orderFee : ' · Included')
            : 'Special order') +
          '</span>' +
          icon('ChevronRight', 14),
        '',
        'game-btn order-custom' + (order ? ' pink' : '')
      )
    : ''
  const location = p.fish
    ? k.full
      ? ''
      : k.life?.single
        ? 'Home · ' + homeName(findSpace(k.life, k.journey!.current))
        : k.welcoming
          ? 'Will join your reef.'
          : k.space
            ? 'New arrivals are set to rest in the lagoon.'
            : 'Your reef is full. This fish will live in the lagoon.'
    : ''
  const sample = p.fish ? species[p.fish.kind] : null
  const info = p.fish ? species[p.fish.kind].name + ' · ' + p.info + '. ' + location : p.info
  return `<div class="detail-flex">
    <div class="tank-tile feature tint-${p.art % 6}">${productArt(p)}</div>
    <div class="item-copy">
      ${bonus && bonus.n >= bonus.target && p.level > k.level && !owned ? `<div class="positive">${motif('spark')} Unlocked early!</div>` : ''}
      ${done ? `<div class="positive">${motif('tick')} Added to your collection</div>` : ''}
      <h3>${p.name}${p.quantity! > 1 ? ' ×' + p.quantity : ''}</h3><p>${info}</p>${k.life?.single && p.fish ? `<p>${nestingGuide(p.fish.kind)}</p>` : ''}
      ${sample && 'habit' in sample ? `<p class="offshore-note">${sample.habit}</p>` : ''}
      ${p.stock ? `<p class="stock-line">${motif('bag')} In your bag · ${k.stock[p.stock]}</p>` : ''}
      ${p.fish ? `<div class="tag-row">${geneName('color', p.fish.color, p.fish.kind)}<span>${options.tail[p.fish.tail]} tail</span></div>` : ''}
      ${option}
      ${reason && !owned ? `<p class="notice">${motif('lock')} ${reason}</p>` : ''}
      <div class="btn-row">${
        owned
          ? isDecor
            ? btn('place', here ? 'Move' : 'Place', p.art, 'game-btn mint') +
              (here ? btn('hide-decor', 'Store', p.art, 'game-btn') : '')
            : btn('wear-pick', proceed('Pick a fish'), p.art, 'game-btn mint')
          : action
      }
      ${
        reason && !owned && k.locked(p) && bonus?.button
          ? btn('jump', proceed(bonus.button), bonus.page, 'game-btn mint')
          : p.fish && k.full && k.journey && k.capacity < 30
            ? btn('jump', 'Tank upgrades', 'tanks', 'game-btn mint')
            : reason && !owned
              ? btn('go', 'Earn shells', 'progress', 'game-btn')
              : ''
      }
      ${done && isDecor ? btn('close', 'See reef', '', 'game-btn gold') : ''}</div>
    </div>
  </div>`
}

export function fishCard(f: Fish, act = 'profile', tag = '', disabled = false) {
  const p = f.profile
  return btn(
    act,
    `<span class="tank-tile tint-${f.kind % 6}">${portrait(f)}
  ${p.favorite ? motif('heart') : ''}${!adult(f) ? '<small>Baby</small>' : !f.swimming ? '<small>Lagoon</small>' : ''}</span>
  <strong>${nameOf(f)}</strong><span class="subline">${tag || 'Gen ' + p.generation + ' · ' + options.nature[p.genes.nature[0]]}</span>`,
    f.id,
    'resident',
    disabled
  )
}

function hearts(bond: number) {
  return `<div class="heart-row" aria-label="Friendship · ${bond} of ${bondMax} points">${Array.from(
    { length: 5 },
    (_, i) => {
      const fill = Math.min(4, Math.max(0, bond - 4 * i)) * 25
      return `<span>${motif('heart')}<i style="clip-path:inset(0 ${100 - fill}% 0 0)">${motif('heart')}</i></span>`
    }
  ).join('')}<small>${bond === bondMax ? 'Best friends' : bond + ' / ' + bondMax}</small></div>`
}

export function fishProfile(t: Tank, f: Fish, edit = false) {
  const p = f.profile,
    k = t.keeper,
    s = species[f.kind]
  const label = nameOf(f)
  const change = btn('edit', motif('pen'), '', 'small-sq', false, 'aria-label="Rename fish"')
  const fav = btn(
    'favorite',
    motif('heart'),
    '',
    'small-sq fav',
    false,
    pushed(p.favorite) + ' aria-label="Favorite fish"'
  )
  const name = edit
    ? `<div class="edit-name"><input id="new-name" aria-label="Fish name" autocomplete="off" maxlength="${nameLimit}" value="${label}">${btn('save-name', 'Save', '', 'game-btn mint')}${btn('edit', icon('X', 13), '', 'small-sq', false, 'aria-label="Cancel rename"')}</div>`
    : `<div class="name-line"><h3>${label}</h3>${change}${fav}</div>`
  const grown = adult(f)
  const busy = secondsLeft(p.petAt + 15, k.time)
  const isHappy = f.happy > 0
  const snack = k.stock.bites
  const care =
    btn(
      'pat',
      motif('heart') + `<span id="pat-label">${busy ? 'Pat · ' + busy + 's' : 'Pat'}</span>`,
      '',
      'game-btn pink',
      !!busy
    ) +
    btn('go', dishes[favoriteDish(p.genes)].svg('charm') + 'Café · ' + snack, 'cafe', 'game-btn') +
    (f.swimming ? btn('play', motif('level') + 'Play', '', 'game-btn gold') : '') +
    (!grown
      ? btn(
          k.stock.cocoa ? 'cocoa' : 'restock',
          supplyTiles[2].svg('charm') + (k.stock.cocoa ? 'Grow up' : 'Get cocoa'),
          'cocoa',
          'game-btn gold'
        )
      : '')
  const breed = p.restUntil > k.time ? 'Resting' : 'Breed'
  const social =
    btn('go', motif('dna') + 'Traits', 'traits', 'game-btn') +
    btn('go', motif('family') + 'Family tree', 'family', 'game-btn') +
    btn('breed-with', motif('egg') + breed, '', 'game-btn mint', !grown || p.restUntil > k.time)
  const medals = k.awards.filter((w) => w.fish === f.id)
  const pin = medals.length
    ? '<div class="btn-row won-ribbons"><span>Reef show</span>' +
      medals
        .map(({ show }) =>
          btn(
            'show',
            rosettes[show].svg('ticket'),
            show,
            'game-btn',
            false,
            pushed(p.ribbon === show) + ' aria-label="See ribbon ' + (show + 1) + '"'
          )
        )
        .join('') +
      '</div>'
    : ''
  const where = k.life?.single ? homeName(k.life.addresses[f.id]) : f.swimming ? 'Reef' : 'Lagoon'
  return `<div class="fish-bio">
    <div class="fish-hero">
      <div class="tank-tile feature tint-${f.kind % 6}${isHappy ? ' happy' : ''}">${portrait(f, isHappy)}${isHappy ? motif('heart') : ''}
        <small>${where} · Gen ${p.generation}</small></div>
      <div class="btn-row">${btn('go', hats[p.hat >= 0 ? p.hat : 0].svg('charm') + 'Hats', 'dress', 'game-btn')}
        ${f.swimming ? `<button type="button" class="game-btn gold" data-do="follow">${icon('Focus', 18)}Follow</button>` : ''}
      </div>
    </div>
    <div class="profile-side">
      ${name}
      <div class="spec-heading">${s.name} · ${grown ? 'Adult' : `<span id="grow-time">Baby · ${clock(Math.ceil(youthLeft(f.age, !!k.life?.single)))}</span>`}</div>
      ${hearts(p.bond)}
      <div class="btn-row care">${care}</div>
      <div class="nature-name">${options.nature[p.genes.nature[0]]} ${p.genes.glow[0] ? geneName('glow', p.genes.glow[0], f.kind) : ''} ${p.mutation ? '<span class="mutant">Mutation</span>' : ''}</div>
      <p>${likes[p.genes.nature[0]]}${k.life?.single ? ' ' + nestingGuide(f.kind) : ''}</p>
    </div>
  </div>
  ${story(t, f)}
  <div class="btn-row social">${social}</div>
  <div class="life-data">
    ${btn('go', motif('album') + 'Scrapbook', 'scrapbook', 'game-btn scrap-jump')}<span>${p.origin} · Day ${p.born}</span><span id="behavior">${f.swimming ? f.behaviour : 'Resting'}</span>
    <span>Fullness <b id="fullness">${Math.round(f.energy * 100)}%</b></span>
  </div>
  <div class="btn-row below">${btn('go', motif('notes') + 'My song', 'tunes', 'game-btn')}${btn('go', motif('family') + 'Swim buddy', 'buddies', 'game-btn' + (p.buddy !== undefined ? ' pink' : ''))}${btn('go', motif('heart') + 'Cozy spots', 'spots', 'game-btn' + (p.spot !== undefined ? ' pink' : ''))}${btn('move', f.swimming ? 'Move to lagoon' : k.space ? 'Move to reef' : 'Swap into reef', '', 'game-btn', f.swimming && t.fish.length === 1)}
    ${btn('go', motif('album') + 'My fish', 'myfish', 'game-btn')}</div>
  <div class="btn-row below">${k.life?.single ? btn('hab-location', motif('bowl') + 'Home · ' + where, f.id, 'game-btn') : ''}${toyButton(f)}</div>
  ${nightCard(f)}
  ${p.dream ? '<div class="btn-row below">' + btn('from-fish', moonMark + 'Dream hatch · See sketch', f.id, 'game-btn gold') + '</div>' : ''}
  ${pin}<div class="guide-fact"><b>${s.latin}</b> · ${s.diet}<p>${s.fact} ${s.habit}</p>
    <div class="btn-row field-links">
     ${f.swimming ? btn('watch-habit', motif('spark') + 'Watch habit', f.id, 'game-btn mint') : ''}
     ${btn('go', motif('album') + 'Field notes', 'field', 'game-btn')}
    </div></div>`
}

function toyButton(f: Fish) {
  const id = favoriteToy(f.profile.genes)
  return btn(
    'water-toy',
    toysAt[id].tile.svg('charm') + proceed('Favorite toy · ' + toys[id].name),
    id,
    'game-btn'
  )
}
function nightCard(f: Fish) {
  const id = constellation(f.profile.genes.glow)
  if (id < 0) return ''
  return `<div class="btn-row night-match">${btn('star', stardust[id].svg('sky-badge') + '<span>' + constellations[id][0] + ' · Night pattern</span>' + icon('ChevronRight', 15), id, 'game-btn gold')}</div>`
}
export function hatchReport(f: Fish) {
  const plan = f.profile.plan
  if (!plan) return nightCard(f)
  const cards = resultOf(plan, f.profile.genes)
  const kept = cards.filter((r) => r.status === 'Showing' || (plan.carry && r.status === 'Hidden')).length
  const title = plan.carry ? 'Carried' : 'Showing'
  return (
    nightCard(f) +
    `<div class="hatch-report"><div class="report-row">
   <strong>${moonMark}${title} · ${kept}/${cards.length}</strong>
   ${btn('check-plan', proceed('See plan'), f.id, 'game-btn')}
   </div><div class="report-cards">${cards.map(({ status, label }) => `<span class="card-${status}">${label}<small>${status}</small></span>`).join('')}</div></div>`
  )
}
export function traitPage(t: Tank, f: Fish) {
  const p = f.profile
  const parents = p.parents?.map((i) => t.roster[i])
  const lineage = (key: Gene, id: number, side: number) => {
    const label = geneName(key, id, f.kind)
    if (!parents) return label
    const pick = inheritance(
      p,
      key,
      side,
      parents.map((r) => r.profile.genes)
    )
    if (!pick || pick === 'either' || pick === 'new') {
      return (
        '<span class="source">' +
        label +
        '<small>' +
        (pick === 'new' ? 'New mutation' : pick === 'either' ? 'Either parent' : 'Unknown') +
        '</small></span>'
      )
    }
    const parent = parents[pick.parent]
    const origin = pick.slot === null ? '' : pick.slot ? 'hidden' : 'visible'
    const name = nameOf(parent)
    return btn(
      'source',
      label + '<small>' + name + (origin ? ' · ' + origin : '') + '</small>',
      parent.id,
      'source parent-' + pick.parent,
      false,
      'aria-label="' +
        word(key, id, f.kind) +
        ' from ' +
        name +
        (origin ? '’s ' + origin + ' card' : '') +
        '. See parent traits"'
    )
  }
  return `<div class="byline">${portrait(f)}<div><h3>${nameOf(f)}</h3><p>${options.nature[p.genes.nature[0]]} · Gen ${p.generation}${p.mutation ? ' · Glow mutation' : ''}</p></div></div>
  <div class="btn-row trace-jump">${btn('go', motif('dna') + 'Follow a trait', 'trace', 'game-btn mint')}${btn('from-fish', moonMark + (p.dream ? 'Hatch sketch' : 'Sketch fish'), f.id, 'game-btn')}</div>
  <div class="genes${parents ? ' origins' : ''}"><div class="table-heading"><span>Trait</span><span>Visible</span><span>Hidden</span></div>
  ${genes.map((key) => `<div><strong>${labels[key]}</strong>${p.genes[key].map((id, side) => lineage(key, id, side)).join('')}</div>`).join('')}</div>
  ${hatchReport(f)}
  <div class="rare-taste">${dishes[favoriteDish(p.genes)].svg('charm')}<span><b>${recipes[favoriteDish(p.genes)].name}</b> · Favorite from the hidden personality</span></div>
  <div class="btn-row below">${toyButton(f)}</div>
  ${parents ? bookNote('Tap a card to trace it to the parent who passed it on.') : ''}
  ${bookNote('Each parent passes on one of its two cards for each trait. One card shows and the other stays hidden. A glow mutation replaces the visible glow with a new one.')}
  <div class="btn-row below">${btn('go', motif('family') + 'Family tree', 'family', 'game-btn')}${btn('breed-with', motif('egg') + 'Nursery', '', 'game-btn mint')}</div>`
}

export function wardrobe(k: Keeper, f: Fish) {
  const p = f.profile
  return `<div class="byline">${portrait(f)}<div><h3>${nameOf(f)}</h3><p>${p.hat === -1 ? 'Bare fins' : 'Wearing the ' + trinkets[p.hat].toLowerCase()}</p></div></div>
  <div class="shop-grid wardrobe">${trinkets
    .map((hat, i) => {
      const owned = k.hats.includes(i)
      const island = i - shopHats.length
      const offer = catalog.find((it) => it.id === 'hat' + i)
      return btn(
        owned ? 'hat' : island >= 0 ? 'island' : 'item',
        `<span class="tank-tile tint-${i % 6}">${fishArt(f.kind, p.genes, i)}</span>
    <span class="product-label"><span>${hat}</span>${owned ? (p.hat === i ? motif('tick') : 'Wear') : offer ? itemFlag(offer, k) : motif('spark') + ' Map'}</span>`,
        owned ? i : (offer?.id ?? island),
        'merch' + (p.hat === i ? ' wearing' : '')
      )
    })
    .join(
      ''
    )}</div><div class="btn-row below">${btn('hat', 'Remove hat', -1, 'game-btn', p.hat === -1)}${btn('back', 'Done', '', 'game-btn mint')}</div>`
}

export function prediction(a: Fish, b: Fish, charm: boolean, page = 0, desired = 0) {
  const sample = previews(a, b, charm, page, desired)
  const chances = nightOdds(a.profile.genes.glow, b.profile.genes.glow, charm, desired)
  const sky = chances.length
    ? `<div class="night-chances"><h3>Constellations</h3><div class="btn-row">${chances
        .map(({ id, probability }) =>
          btn(
            'star',
            stardust[id].svg('sky-badge') +
              constellations[id][0] +
              ' · ' +
              Number((probability * 100).toFixed(2)) +
              '%',
            id,
            'game-btn'
          )
        )
        .join('')}</div>
    ${bookNote('Each night pattern needs a pair of different glows. These odds include the hidden card.')}</div>`
    : ''
  return `<div class="byline duo">${portrait(a)}<h3>${nameOf(a)} + ${nameOf(b)}</h3>${portrait(b)}</div>
  <div class="sample-title">Possible hatchlings ${btn('resample', motif('spark') + 'Shuffle', '', 'game-btn')}</div>
  <div class="samples">${sample.map((g, i) => `<span><span class="tank-tile tint-${[1, 3, 2][i]}">${fishArt(a.kind, g)}</span>${word('color', g.color[0], a.kind)}<small>${options.nature[g.nature[0]]}</small></span>`).join('')}</div>
  ${bookNote(desired ? 'Your ' + options.glow[desired] + ' wish guarantees this glow. Other traits roll when you breed.' : 'Just examples. Your egg rolls when you breed. Odds include hidden traits and a ' + (charm ? '100' : '12.5') + '% chance of a new glow.')}
  <div class="odd-list">${genes
    .map(
      (key) =>
        `<div><strong>${labels[key]}</strong><div>${outcomes(
          key,
          a.profile.genes,
          b.profile.genes,
          charm,
          desired
        )
          .map(
            ([id, p]) =>
              `<span class="chance">${geneName(key, id, a.kind)} <b>${Number((p * 100).toFixed(2))}%</b></span>`
          )
          .join('')}</div></div>`
    )
    .join('')}</div>
  ${sky}
  <div class="btn-row below">${btn('back', 'Back to nursery', '', 'game-btn mint')}</div>`
}
