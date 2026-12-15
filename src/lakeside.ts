import { exhibitCount, exhibits, suggest } from './exhibits.ts'
import { btn, cost, meter, nameOf, portrait, fishArt, pushed, story } from './cards.ts'
import { icon } from './icons.ts'
import { motif } from './keepsakes.ts'
import { catalog, variety } from './catalog.ts'
import { clockText, weatherIcon } from './chrome.ts'
import { species } from './species.ts'
import { growingTime, likes, nameLimit, options, related, youthLeft } from './genetics.ts'
import { vessels, lastTank, familyGoal } from './journey.ts'
import { residents, occupancy, projectNeeds, works, homeName, findSpace, completeSanctuary } from './estates.ts'
import { affinities, chosenHere, courtReport, weatherWord } from './courtship.ts'
import { outlook, weatherGrowth, weatherNotes } from './fronts.ts'
import { allFinds, animalAt, settled, sites, ripeness } from './shallows.ts'
import { photograph } from './study.ts'
import { initialGrowth } from './ecology.ts'
import type { Fish, Tank } from './tank.ts'

// Nothing here changes the underlying unlock rules. These are the few
// tools to show at first. Keyboard shortcuts and the full menu still work.
export const gentle = (t: Tank) => !!t.keeper.life?.single && t.keeper.life.guided !== false
export function chapters(t: Tank) {
  const k = t.keeper,
    l = k.life!,
    n = t.roster.length
  const shop = n > 1 || k.shells >= 45 || k.counts.minutes >= 5 || l.places[0].friend.some((id) => id >= 0)
  return {
    shop,
    shore: shop || !!k.counts.feeds || k.counts.minutes >= 2,
    nursery: n > 1,
    expansion: k.tier > 0 || n >= 3 || l.project.length > 0
  }
}

export function lakeHint(t: Tank) {
  const k = t.keeper,
    l = k.life!,
    h = k.journey!.current,
    p = l.places[h],
    n = t.roster.length
  const hint = (title: string, task: string, goal = '') => ({ title, task, goal })
  const first = t.roster[0]
  if (k.newborn !== null && !k.egg) return hint('Meet ' + t.roster[k.newborn].profile.name, 'nursery')
  if (n === 1) {
    if (!k.counts.feeds && k.counts.minutes < 5) return hint('Feed ' + first.profile.name, 'feed')
    if (!k.counts.plants && t.eco.colonies.length === initialGrowth.length)
      return hint('Plant your first coral', 'plant')
    if (p.friend.every((i) => i < 0)) return hint('Explore with ' + first.profile.name, 'habitats', 'shore')
    const price = catalog.find((o) => o.fish?.kind === first.kind)!.price
    if (k.shells >= price) return hint('Bring home a companion', 'shop')
    const shot = [0, 1, 2].find((i) => settled(h, p, i) && !photograph(p, i))
    if (shot !== undefined)
      return hint('Photograph the ' + animalAt(shot).name.toLowerCase(), 'habitats', 'shore')
    return hint('Save for a companion · ' + Math.min(k.shells, price) + '/' + price, 'shop')
  }
  if (k.egg) return hint('An egg is warming', 'nursery')
  if (completeSanctuary(l) && exhibitCount(l) === 6) return hint('Grand aquarium', 'habitats', 'room')
  if (completeSanctuary(l)) return hint('Thriving sanctuary', 'habitats', 'room')
  if (k.canUpgrade) return hint('Open ' + vessels[k.tier + 1].name, 'tanks')
  if (projectNeeds(t, h)?.ready) return hint('Restore the ' + works[h][0].toLowerCase(), 'habitats', 'shore')
  if (k.returned) return hint('While you were away', 'habitats', 'log')
  if (k.tier > 0 && occupancy(l, h) === 1 && n < familyGoal(k.tier + 1)) {
    return hint('Find a companion for ' + t.roster[residents(l, h)[0]].profile.name, 'shop')
  }
  if (p.friend[0] < 0 && !settled(h, p, 0)) return hint('Explore the seagrass', 'habitats', 'shore')
  if (p.friend[1] < 0 && !settled(h, p, 1) && settled(h, p, 0))
    return hint('Explore the shell bank', 'habitats', 'shore')
  if (p.friend[2] < 0 && !settled(h, p, 2) && settled(h, p, 1))
    return hint('Explore the glow garden', 'habitats', 'shore')
  if (n === 2 && k.tier === 0) {
    if (l.places[0].court?.on && t.roster[1].kind === first.kind) return hint('Watch the pair', 'nursery')
    return hint('Visit the nursery', 'nursery')
  }
  if (
    l.project.includes(h) &&
    !p.exhibit &&
    k.shells >= exhibits[h].shells &&
    k.garden.pearls >= exhibits[h].pearls &&
    suggest(t, h).length > 0
  )
    return hint('Plan ' + exhibits[h].name, 'habitats', 'studio')
  const work = projectNeeds(t, h)
  if (work?.pearls && work.pearls > k.garden.pearls)
    return hint('Grow pearls for the ' + works[h][0].toLowerCase(), 'garden')
  if (work && work.local >= work.needed && work.shells > k.shells)
    return hint(works[h][0] + ' · ' + k.shells + '/' + work.shells + ' shells', 'habitats', 'shore')
  if (work) return hint('Explore ' + vessels[h].name, 'habitats', 'shore')
  if (k.tier < lastTank && l.places.length === l.project.length)
    return hint('Towards ' + vessels[k.tier + 1].name, 'tanks')
  return null
}

const more = (label = 'More options') => btn('lake-more', label + icon('ChevronRight', 14), '', 'lake-more')
const jump = (page: string, text: string, cls = 'game-btn') => btn('jump', text, page, cls)
const open = (page: string, text: string) =>
  `<button type="button" data-open="${page}" data-return-menu class="game-btn">${text}</button>`
const portraitOf = (f: Fish) => `<div class="lake-portrait">${portrait(f)}<b>${nameOf(f)}</b></div>`
const finish = (html: string, extras = '') =>
  `<section class="lake-page">${html}${extras ? more(extras) : ''}</section>`

export function lakeHome(t: Tank) {
  const k = t.keeper,
    h = k.journey!.current,
    l = k.life!,
    c = chapters(t)
  const entries = [
    jump('myfish', motif('album') + 'My fish'),
    c.shore ? jump('habitats', motif('sprig') + 'Habitats') : '',
    c.shop ? jump('shop', motif('shop') + 'Shop') : '',
    c.nursery ? jump('nursery', motif('egg') + 'Nursery') : '',
    c.expansion
      ? k.tier > 0
        ? btn('hab-hub', motif('bowl') + 'Tank room', 1, 'game-btn')
        : jump('tanks', motif('bowl') + 'Tanks')
      : '',
    k.tier >= 1 ? jump('garden', motif('pearl') + 'Coral garden') : '',
    k.tier >= 2 ? jump('family', motif('family') + 'Family tree') : '',
    k.tier >= 3 ? jump('fair', motif('level') + 'Fish show') : '',
    k.tier >= 4 ? jump('stars', motif('spark') + 'Constellations') : '',
    k.tier >= 5 ? jump('atlas', motif('sprig') + 'Island atlas') : '',
    open('weather', icon(weatherIcon[t.eco.sky], 18) + 'Weather'),
    open('light', icon('Sun', 18) + 'Lighting'),
    open('settings', icon('Settings', 18) + 'Settings'),
    jump('shelf', motif('bowl') + 'My aquariums'),
    open('files', icon('Camera', 18) + 'Save & photos')
  ]
  return finish(
    `<div class="lake-window"><canvas data-tank-picture="${h}" aria-hidden="true" width="640" height="360"></canvas>
 <h3>${vessels[h].name}</h3><span>${clockText(t.eco.hour)} · ${t.eco.sky}</span></div>
 <p>${t.roster.length === 1 ? 'Your fish can forage while you’re away. Take your time.' : l.places.length + ' ' + (l.places.length === 1 ? 'tank' : 'tanks') + ' · ' + t.roster.length + ' fish · ' + allFinds(l).length + ' wildlife sightings'}</p>
 <div class="lake-links">${entries.join('')}</div>
 <div class="btn-row"><button type="button" class="game-btn mint" data-do="display-screen">${icon('Maximize', 17)} Second screen</button>
 ${btn('hab-hub', 'Keeper log', 3, 'game-btn')}</div>`,
    'All tools'
  )
}

export function smallSchool(t: Tank) {
  const k = t.keeper,
    l = k.life!,
    h = k.journey!.current
  const group = residents(l, h)
  const local =
    k.tier > 0
      ? `<div class="lake-row"><h3>${homeName(h)}</h3>${btn('hab-hub', 'Tank room', 1, 'game-btn')}</div>`
      : ''
  const fish = group
    .map((id) => t.roster[id])
    .map((f) =>
      btn(
        'profile',
        `${portraitOf(f)}<small>${species[f.kind].name} · ${f.age < growingTime ? 'Fry' : options.nature[f.profile.genes.nature[0]]}</small>`,
        f.id,
        'lake-resident'
      )
    )
    .join('')
  return finish(
    `${local}<div class="lake-roster">${fish}</div>
 <div class="btn-row">${chapters(t).shop ? jump('shop', 'Visit shop') : ''}${t.roster.length > 1 ? jump('nursery', 'Nursery', 'game-btn mint') : ''}</div>`,
    k.tier > 0 ? 'All ' + t.roster.length + ' fish & schools' : 'Family album & schools'
  )
}

export function lakeProfile(t: Tank, f: Fish, edit: boolean) {
  const k = t.keeper,
    p = f.profile,
    young = f.age < growingTime,
    busy = k.time - p.petAt < 15
  const name = edit
    ? `<div class="edit-name"><input id="new-name" aria-label="Fish name" autocomplete="off" maxlength="${nameLimit}" value="${nameOf(f)}">${btn('save-name', 'Save', '', 'game-btn mint')}${btn('edit', icon('X', 14), '', 'small-sq', false, 'aria-label="Cancel rename"')}</div>`
    : `<h3>${nameOf(f)} ${btn('edit', motif('pen'), '', 'small-sq', false, 'aria-label="Rename fish"')}</h3>`
  const family = t.roster.length > 1,
    home = k.life!.addresses[f.id],
    spec = affinities[f.kind]
  return finish(
    `<div class="lake-fish">${portrait(f, f.happy > 0)}${name}
 <p>${species[f.kind].name} · ${options.nature[p.genes.nature[0]]}${young ? ' · Fry' : ''}</p></div>
 <p>${likes[p.genes.nature[0]]} ${young ? 'Grown in about ' + Math.ceil(youthLeft(f.age, true) / 60) + ' min.' : 'Prefers ' + weatherWord[spec.weather] + (family ? ' for nesting.' : '.')}${family && spec.spaces > (vessels[home]?.capacity ?? 0) ? ' Natural nests need ' + spec.spaces + ' places.' : ''}</p>
 ${story(t, f)}
 <div class="btn-row">${btn('pat', motif('heart') + '<span id="pat-label">' + (busy ? 'Happy' : 'Pat') + '</span>', '', 'game-btn pink', busy)}
 ${f.swimming ? '<button class="game-btn" type="button" data-do="follow">' + icon('Focus', 17) + 'Follow</button>' : ''}
 ${k.tier > 0 && f.swimming ? btn('play', 'Play', '', 'game-btn gold') : ''}
 ${family && home === k.journey!.current ? jump('nursery', 'Nursery', 'game-btn mint') : ''}
 ${k.tier > 0 ? btn('hab-location', motif('bowl') + homeName(home), f.id, 'game-btn') : ''}
 </div>
 ${k.counts.hatches ? `<div class="btn-row">${btn('go', motif('dna') + 'Traits', 'traits', 'game-btn')}${btn('branch', motif('family') + 'Family tree', f.id, 'game-btn')}</div>` : ''}`,
    'Full fish profile'
  )
}

export function lakeShop(t: Tank) {
  const k = t.keeper,
    l = k.life!,
    count = t.roster.length,
    home = findSpace(l, k.journey!.current)
  const here = residents(l, home).map((id) => t.roster[id].kind)
  const speciesForHome = [...new Set(here)]
  const offers = catalog.filter((p) => p.fish && !k.locked(p))
  for (const kind of [0, 1, 14, ...offers.map((p) => p.fish!.kind)]) {
    if (speciesForHome.length >= 3 + k.tier || count === 1) break
    if (!speciesForHome.includes(kind) && affinities[kind].spaces <= (vessels[home]?.capacity ?? 4))
      speciesForHome.push(kind)
  }
  const display = speciesForHome
    .flatMap((kind) => offers.filter((p) => p.fish?.kind === kind).slice(0, 1))
    .slice(0, 3 + k.tier)
  const offer = display
    .map((p) => {
      const f = p.fish!,
        kind = f.kind,
        reason = k.unavailable(p),
        price = p.price
      return `<article class="lake-offer">
      ${fishArt(kind, variety(f, count))}
      <div><h3>${species[kind].name}</h3>
      <p>${p.name} · ${affinities[kind].spaces > (vessels[home]?.capacity ?? 0) ? 'Needs ' + affinities[kind].spaces + ' places to nest on its own' : 'Nests in ' + weatherWord[affinities[kind].weather]}</p></div>
      ${btn('lake-buy', 'Adopt ' + cost(price), p.id, 'game-btn gold', !!reason, 'data-quote="' + price + '" data-residents="' + count + '"')}
      </article>`
    })
    .join('')
  const missing = display.length ? display[0].price - k.shells : 0
  const focus = here.length === 1 && home === k.journey!.current ? t.roster[residents(l, home)[0]] : null
  return finish(
    `<div class="lake-row"><h3>${focus ? 'A companion for ' + nameOf(focus) : 'Bring a fish home'}</h3>${cost(k.shells)}</div>
 <p>${count === 1 ? 'Two unrelated adults of the same species can start a family here.' : k.full ? 'Your tanks are full. Open another to adopt again.' : 'New fish will live in ' + homeName(home) + '.'}</p>
 ${offer}
 <p>${count === 1 && missing > 0 ? 'Save ' + missing + ' more shells. ' : ''}Your lake earns ${k.perMinute} shells a minute${l.away ? ' and a quarter of that while closed' : ''}.</p>
 ${k.full ? jump('tanks', 'See tanks') : ''}`,
    'Browse the full shop'
  )
}

export function earlyShore(t: Tank) {
  const k = t.keeper,
    l = k.life!,
    p = l.places[0],
    f = t.fish[0]
  const adventures = p.friend.filter((n) => n >= 0).length
  const rows = [0, 1, 2]
    .map((i) => {
      const guided = p.friend[i] >= 0,
        seen = settled(0, p, i)
      if (i > 0 && !seen && !guided && p.friend[i - 1] < 0) return ''
      const live = weatherGrowth(t.eco.sky, i) > 1
      return `<div class="patch-row">
   <canvas class="creature${seen ? '' : ' unrecorded'}" width="64" height="48" data-creature="${i}" aria-hidden="true"></canvas>
   <div><b>${sites[i]}</b>
   <span class="patch-track"><i data-growth="${i}" style="width:${ripeness(0, p, i) * 100}%"></i></span>
   <small>${seen ? animalAt(i).name : live ? t.eco.sky + ' · Growing faster' : guided ? 'Explored with ' + nameOf(t.roster[p.friend[i]]) : 'Taking root'}</small></div>
   ${
     !guided
       ? btn(
           'hab-guide',
           'Explore',
           f.id + '-' + i,
           'game-btn mint',
           false,
           'aria-label="Explore ' + sites[i] + ' with ' + nameOf(f) + '"'
         )
       : seen
         ? btn(
             'look-for',
             photograph(p, i) ? 'Retake' : 'Photo',
             i,
             'game-btn',
             false,
             'aria-label="Photograph ' + animalAt(i).name + '"'
           )
         : btn('hab-guide', 'Revisit', f.id + '-' + i, 'game-btn')
   }
  </div>`
    })
    .join('')
  const project = projectNeeds(t, 0)
  const work =
    t.roster.length >= 2
      ? `<div class="lake-row">
    <div><b>${works[0][0]}${project ? '' : ' restored'}</b>
    <p>${project && project.local < project.needed ? 'Let two habitats settle. ' : ''}Adds 2 shells a minute.</p></div>
    ${project ? btn('hab-build', 'Restore ' + cost(project.shells), 0, 'game-btn gold', !project.ready) : jump('tanks', 'Next tank')}</div>`
      : ''
  return finish(
    `<div class="lake-row"><h3>Pebble Pool</h3>${cost(k.shells)}</div>
 <p>${!adventures ? 'Explore with ' + nameOf(f) + ' to help the seagrass grow. Small visitors will move in.' : 'Each first swim helps a habitat grow. When a visitor settles in, you can take a photograph.'}</p>
 ${rows}
 ${work}
 ${!k.counts.plants ? '<button type="button" data-do="plant" class="game-btn mint">Plant coral</button>' : ''}
 ${
   t.roster.length > 1 && adventures >= 2
     ? `<div class="lake-flow"><b>Guide the current</b>
 <div class="flow-buttons">${['All', ...sites.slice(0, 3)].map((label, i) => btn('hab-flow', label, i, '', false, pushed(p.focus === i))).join('')}</div>
 <p>${['A gentle boost to all three habitats.', 'Faster seagrass and more pearls.', 'Faster shell bank and an extra shell per minute.', 'Faster glow garden and more experience.'][p.focus]}</p></div>`
     : ''
 }`,
    'Habitat journal & keeper log'
  )
}

export function naturalNests(t: Tank, compact = false) {
  const k = t.keeper,
    l = k.life!,
    home = k.journey!.current,
    room = l.places[home],
    court = room.court!,
    report = courtReport(t, home)
  const ids = report.pair ?? [-1, -1],
    a = t.roster[ids[0]],
    b = t.roster[ids[1]]
  const full = vessels[home].capacity
  const count = occupancy(l, home)
  const designated =
    chosenHere(l, home) || !!(l.nest && (l.addresses[l.nest.a] === home || l.addresses[l.nest.b] === home))
  const together = !!(a && b && court.on && !designated && home !== l.berth && full - count >= 2)
  const head = `<div class="lake-row"><h3>${homeName(home)}</h3><small>${count + Number(home === l.berth)} / ${full} places</small></div>`
  const bond = together
    ? `<div class="lake-couple">${portraitOf(a)}${motif('heart')}${portraitOf(b)}</div>
 <div class="court-track"><span>${report.progress >= 1 ? 'Ready to nest' : 'Bonding'}</span>${meter(report.progress)}<span>${icon(weatherIcon[report.weather!], 16)} ${report.weather}</span></div>`
    : ''
  const planned = l.nest
  const named =
    designated && planned ? nameOf(t.roster[planned.a]) + ' &amp; ' + nameOf(t.roster[planned.b]) : ''
  const canStart = !!(together && !k.egg && !k.full && !k.restriction(a, b))
  const toggle = !designated
    ? btn(
        'lake-auto',
        court.on ? 'Pause here' : 'Allow here',
        home,
        'game-btn',
        false,
        'aria-label="' + (court.on ? 'Pause' : 'Allow') + ' natural nesting in ' + homeName(home) + '"'
      )
    : btn('nest-stop', 'Stop nesting', '', 'game-btn')
  const details = compact
    ? `<div class="btn-row">
 ${open('weather', icon(weatherIcon[t.eco.sky], 18) + 'Forecast')}
 ${canStart ? btn('lake-once', 'Start one nest', a.id + '-' + b.id, 'game-btn mint') : ''}
 ${!k.egg && report.needsPartner && !k.full && court.on && !designated && full - count >= 2 ? jump('shop', 'Find a partner') : ''}
 ${!k.egg ? btn('lake-more', 'Choose a pair', '', 'game-btn') : ''}
 ${k.tier > 0 ? btn('hab-hub', 'Tank room', 1, 'game-btn') : ''}
 </div>`
    : ''
  const present = home === l.berth && !!k.egg
  return finish(`${present ? '' : head}${bond}
 ${present ? '' : `<p>${report.message}${compact && canStart ? ' You can also start an egg now.' : ''}</p>`}
 <div class="lake-row lake-toggle">
 <div><b>${designated ? named : 'Natural nesting · ' + (court.on ? 'On' : 'Off')}</b>
 <p>${designated ? 'Stop the planned nest to change the pairing here.' : present ? count + ' fish and one egg · ' + full + ' places. Pausing keeps this egg safe.' : 'Unrelated adults can nest without supplies. They leave one space free.'}</p></div>
 ${toggle}</div>${details}`)
}

export function nurseryKey(t: Tank) {
  const k = t.keeper,
    c = k.localLife?.court
  return [t.eco.sky, t.eco.health >= 0.7, k.settling, c?.progress, c?.on, c?.pair?.join('-')].join('|')
}

export function forecast(t: Tank) {
  const k = t.keeper,
    now = k.time,
    fronts = outlook(k.seed, now),
    sky = fronts[0].sky
  const home = k.journey!.current
  const group = residents(k.life!, home)
  const local = group.map((id) => t.roster[id])
  const kinds = [...new Set(local.map((f) => f.kind))]
  const selected = courtReport(t, home)
  const active = kinds.filter(
    (kind) =>
      affinities[kind].weather === sky &&
      local.some(
        (a, i) => a.kind === kind && local.some((b, j) => j > i && b.kind === kind && !related(a, b, t.roster))
      )
  )
  const preferred = active
    .slice(0, 3)
    .map((kind) => species[kind].name)
    .join(', ')
  const target = k.life!.places[home].court?.on ? selected.weather : undefined
  const upcoming = target && target !== sky ? outlook(k.seed, now, 13).find((f) => f.sky === target) : undefined
  const note =
    upcoming && selected.pair
      ? 'Your ' +
        species[t.roster[selected.pair[0]].kind].name.toLowerCase() +
        ' pair prefers ' +
        weatherWord[upcoming.sky] +
        ', due in about ' +
        Math.ceil((upcoming.start - now) / 60) +
        ' min.'
      : preferred
        ? 'Favorite nesting weather for ' + preferred + '.'
        : local.length === 1
          ? 'Your ' +
            species[local[0].kind].name.toLowerCase() +
            ' prefers ' +
            weatherWord[affinities[local[0].kind].weather] +
            '.'
          : ''
  return `<div class="lake-forecast">
 ${fronts.map((f, i) => `<div><small>${i ? 'In ' + Math.max(1, Math.ceil((f.start - now) / 60)) + ' min' : 'Now'}</small>${icon(weatherIcon[f.sky], 27)}<b>${f.sky}</b></div>`).join('')}
 </div><p class="sky-tip">${sky === 'Storm' || !note ? weatherNotes[sky] : weatherNotes[sky].split('.')[0] + '. ' + note}</p>
 <p class="sky-foot">Weather changes on its own.${sky !== 'Storm' && local.length >= 2 ? ' Pairs can bond through any calm weather.' : ''}</p>`
}
export function forecastKey(t: Tank) {
  const k = t.keeper
  return [k.version, ...outlook(k.seed, k.time).map((f) => f.sky + Math.ceil((f.start - k.time) / 60))].join(
    '|'
  )
}
