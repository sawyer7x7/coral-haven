import { affinities, chosenHere, courtReport } from './courtship.ts'
import { finderPage, paintField, type FieldView } from './fieldcamera.ts'
import { photograph, shotCount } from './study.ts'
import { exhibitPanel, paintStudio, type Studio } from './curator.ts'
import { exhibits, exhibitCount } from './exhibits.ts'
import { btn, cost, nameOf, portrait, pushed, bookNote, tabs, safe } from './cards.ts'
import { motif } from './keepsakes.ts'
import { icon } from './icons.ts'
import {
  animals,
  currents,
  sites,
  allFinds,
  ripeness,
  settled,
  record,
  fullGarden,
  sizeText,
  spanText,
  animalAt,
  homeNames
} from './shallows.ts'
import { vessels, tankPrice, familyGoal } from './journey.ts'
import {
  reserve,
  homeName,
  residents,
  occupancy,
  works,
  mayMove,
  maySwap,
  projectNeeds,
  completeSanctuary
} from './estates.ts'
import { proof, TankWall } from './gallery.ts'
import { liveStamp } from './neighbors.ts'
import { species } from './species.ts'
import type { Tank } from './tank.ts'

export const pages = ['Habitat', 'Tank room', 'Wildlife', 'Keeper log'] as const
export type HabitatView = {
  camera?: FieldView
  studio?: Studio
  zone?: number
  watch?: boolean
  spot?: number
  guideId?: number
  transfer?: number
  swap?: { from: number; fish: number }
  house?: number
  firstFish?: number
}
const nfmt = (n: number) => n.toLocaleString('en-US')
const pct = (n: number) => Math.min(99, Math.floor(n * 100))
const rewards = ['Steady growth', 'Pearl growth +50%', '+2 shells / min', '+2 XP / min']
const direction = [
  'Let the water wander. All three habitats grow 20% faster.',
  'A gentle current through the seagrass doubles its growth.',
  'A current over the sand doubles shell bank growth.',
  'A warm current doubles growth in the glow garden.'
]
const clue = [
  'A tiny shadow is stirring among the blades.',
  'A soft tap echoes between the shells.',
  'A point of light moves against the current.',
  'Something larger is crossing the deep channel.'
]
const print = (i: number, hidden = false) =>
  `<canvas class="creature${hidden ? ' unrecorded' : ''}" width="64" height="48" aria-hidden="true" data-creature="${i}"></canvas>`
const film = (home: number, large = false) =>
  `<canvas width="${large ? 512 : 320}" height="${large ? 288 : 180}" class="basin" data-basin="${home}" aria-hidden="true"></canvas>`
function garden(t: Tank, v: HabitatView) {
  const k = t.keeper,
    l = k.life!,
    h = k.journey!.current,
    p = l.places[h]
  const id = t.fish.some((f) => f.id === v.guideId) ? v.guideId! : t.fish[0].id
  const stats = [
    k.perMinute + ' shells / min',
    k.keeperXp + ' XP / min',
    Math.round(k.pearlSpeed * 100) + '% pearls'
  ]
  const spot = [0, 1, 2, 3]
    .map((i) => {
      const a = animals[h][i]
      const seen = settled(h, p, i)
      const first = p.friend[i]
      const active = i < 3 && first >= 0
      const locked = i === 3 && !fullGarden(h, p)
      const button =
        i === 3
          ? seen
            ? btn('hab-wild', 'See record', h * 4 + i, 'game-btn')
            : ''
          : btn(
              'hab-guide',
              active ? 'Revisit' : 'Explore',
              id + '-' + i,
              'game-btn' + (active ? '' : ' mint'),
              false,
              'aria-label="' +
                (active ? 'Revisit ' : 'Explore ') +
                sites[i] +
                ' with ' +
                nameOf(t.roster[id]) +
                '"'
            )
      return `<div class="patch-row">
      ${btn('hab-wild', print(h * 4 + i, !seen), h * 4 + i, 'animal-btn', false, 'aria-label="Wildlife in ' + sites[i] + '"')}
      <div><b>${sites[i]}</b>
      <span class="patch-track"><i data-growth="${i}" style="width:${ripeness(h, p, i) * 100}%"></i></span>
      <small>${seen ? a.name : locked ? 'Settle all three corners' : active ? 'Found by ' + nameOf(t.roster[first]) : i === 3 ? 'Rare visitor approaching' : 'Taking root'}</small></div>
      ${button}</div>`
    })
    .join('')
  const req = projectNeeds(t, h)
  const [name, , pearls, description] = works[h]
  const tasks = req
    ? [
        req.local < req.needed ? 'Find ' + (req.needed - req.local) + ' more local species' : '',
        pearls > k.garden.pearls ? 'Grow ' + (pearls - k.garden.pearls) + ' more pearls' : '',
        req.shells > k.shells ? 'Save ' + (req.shells - k.shells) + ' more shells' : ''
      ]
        .filter(Boolean)
        .join(' · ')
    : ''
  const project = `<div class="work-site">
    <h3>${name}${!req ? motif('tick') : ''}</h3><p>${description}</p>
    ${
      req
        ? `<span class="work-hint">${tasks}</span>
    <div>${btn('hab-build', 'Restore ' + cost(req.shells) + (pearls ? ' + ' + pearls + motif('pearl') : ''), h, 'game-btn gold', !req.ready, 'aria-label="Restore ' + name + ' for ' + req.shells + ' shells and ' + pearls + ' pearls"')}
    ${pearls > k.garden.pearls ? btn('jump', 'Coral garden', 'garden', 'game-btn') : ''}</div>`
        : ''
    }
  </div>`
  const fish = t.roster[id]
  const guide = btn(
    'hab-pick',
    'Guide · ' + nameOf(fish) + icon('ChevronRight', 13),
    '',
    'game-btn',
    false,
    'aria-label="Choose a guide fish"'
  )
  return `<section class="keeper-main">
    <div>
      <div class="water-view">${film(h, true)}<b>${vessels[h].name}</b></div>
      <div class="current-stats">${stats.map((n) => '<span>' + n + '</span>').join('')}</div>
      ${project}
      ${
        !req
          ? `<div class="studio-link"><div><strong>${exhibits[h].name}</strong>
        <p>${p.exhibit ? exhibits[h].reward : exhibits[h].match}</p></div>
        ${btn('curate', p.exhibit ? 'View exhibit' : 'Plan exhibit', h, 'game-btn mint')}</div>`
          : ''
      }
    </div>
    <div class="wild-data">
      <div class="hab-title"><h3>Current</h3><strong>${l.single ? rewards[p.focus].replace('+2', '+1') : rewards[p.focus]}</strong></div>
      <div class="flow-buttons">${currents.map((s, i) => btn('hab-flow', s, i, '', false, pushed(i === p.focus))).join('')}</div>
      <p>${direction[p.focus]}</p>
      <div class="hab-title guide-line"><h3>Explore</h3>${guide}</div>
      <div>${spot}</div>
    </div>
  </section>
  <div class="hab-info">
    <p>${p.friend.every((id) => id >= 0) ? 'All three corners have a guide. Open water now attracts its visitor 50% faster.' : 'Explore once with a fish to help that corner grow 50% faster. You’ll earn ' + (l.single ? '3 shells and 3 XP.' : '8 shells and 8 XP.')}</p>
    ${btn('jump', 'Tank upgrades', 'tanks', 'game-btn')}</div>`
}
function rack(t: Tank) {
  const k = t.keeper,
    l = k.life!,
    current = k.journey!.current
  const count = l.places.length
  const done = completeSanctuary(l)
  const tiles = vessels
    .map((place, i) => {
      const built = l.project.includes(i)
      const n = occupancy(l, i),
        locked = i >= count,
        here = i === current
      const ready = l.places[i]?.age.reduce((n, _, j) => n + Number(settled(i, l.places[i], j)), 0)
      const court = l.places[i]?.court
      const livePair = court?.on && court.pair
      const nesting =
        l.berth === i
          ? 'An egg is warming'
          : chosenHere(l, i)
            ? 'Chosen pair'
            : livePair && place.capacity - n >= 2
              ? t.eco.sky === 'Storm'
                ? 'Sheltering'
                : (court.progress >= 1 ? 'Ready' : 'Bonding') +
                  ' · ' +
                  affinities[t.roster[livePair[0]].kind].weather
              : court?.on === false
                ? 'Nesting paused'
                : ''
      const text = locked
        ? count === i
          ? 'Next tank'
          : 'Locked'
        : l.places[i].exhibit
          ? exhibits[i].name
          : built
            ? works[i][0]
            : ready + '/4 discoveries'
      const tag = locked ? (count === i ? 'Upgrade' : 'Preview') : here ? 'Current' : n + ' fish'
      const word = locked ? 'tank-next' : 'hab-visit'
      return `<div class="tank-slot${here ? ' tank-here' : ''}${locked ? ' tank-future' : ''}">
      ${btn(word, film(i) + '<span>' + tag + '</span>', i, 'tank-window', false, 'aria-label="' + (locked ? 'Preview ' : 'View ') + place.name + '"')}
      <div><b>${place.name}</b><small>${nesting || text}</small></div>
      ${locked ? btn('tank-next', (l.single ? familyGoal(i) + ' fish' : 'Lv. ' + place.level) + ' · ' + cost(tankPrice(k, i)), i, 'move-button', false, 'aria-label="See ' + place.name + ' unlock requirements"') : btn('hab-house', n + ' / ' + place.capacity + icon('ChevronRight', 12), i, 'move-button', false, 'aria-label="Manage ' + place.name + ' residents"')}
    </div>`
    })
    .join('')
  const total = allFinds(l).length
  const ready = l.places.filter((_, i) => occupancy(l, i) >= i + 2).length
  return `<div class="room-head"><div><h3>${done && exhibitCount(l) === 6 ? 'Grand aquarium' : done ? 'Thriving sanctuary' : safe(t.aquarium)}</h3>
    <p>${count}/6 tanks · ${l.project.length}/6 buildings · ${total}/24 wildlife · ${nfmt(t.roster.length)} fish</p></div>
    <div>${btn('hab-wall', 'Watch all tanks', '', 'game-btn mint')}<button type="button" class="game-btn" data-do="display-tanks">${icon('Maximize', 15)}Second screen</button>${btn('jump', count < 6 ? 'Upgrade' : 'Tanks', 'tanks', 'game-btn')}</div></div>
    <div class="room-grid">${tiles}</div>
    <div class="hab-info"><p>${done ? 'Each tank has a thriving school. The observatory lights up your skies after dark.' : count === 6 ? 'Restore all six buildings, record all wildlife and keep at least 2, 3, 4, 5, 6 and 7 fish in successive tanks. ' + ready + '/6 schools established.' : 'Every tank keeps growing while you visit the others. Select a fish count to move residents.'}</p>
    <div class="room-foot">${l.project.length ? btn('curate', 'Exhibits · ' + exhibitCount(l) + '/6', current, 'game-btn mint') : ''}${l.single && count === reserve ? btn('hab-house', 'Reserve · ' + occupancy(l, reserve), reserve, 'game-btn') : ''}${btn('jump', 'Schools', 'schools', 'game-btn')}</div></div>`
}

function wall(t: Tank) {
  const l = t.keeper.life!
  return `<div class="all-glass panes-${l.places.length}">
    ${l.places.map((_, i) => btn('hab-visit', '<span>' + vessels[i].name + '</span>', i, 'watch-tank', false, 'aria-label="View ' + vessels[i].name + '"')).join('')}
    ${btn('hab-wall', icon('ArrowLeft', 17) + ' Tank room', '', 'return-wall')}
  </div>`
}
function population(t: Tank, v: HabitatView, home: number) {
  const l = t.keeper.life!,
    guide = home < 0
  const fish = guide ? t.fish.map((f) => f.id) : residents(l, home)
  const selected = v.transfer !== undefined && fish.includes(v.transfer) ? t.roster[v.transfer] : null
  const page = Math.max(0, Math.min(Math.ceil(fish.length / 15) - 1, v.firstFish ?? 0))
  const slots = fish
    .slice(15 * page, 15 * page + 15)
    .map((id) => {
      const f = t.roster[id]
      return btn(
        guide ? 'hab-elect' : 'hab-select',
        portrait(f) +
          '<b>' +
          nameOf(f) +
          '</b><small>Gen ' +
          f.profile.generation +
          ' · ' +
          species[f.kind].name +
          '</small>',
        id,
        'choose-resident',
        false,
        pushed(guide ? v.guideId === id : selected?.id === id)
      )
    })
    .join('')
  let transfer = ''
  const offer = v.swap
  if (offer) {
    const source = t.roster[offer.fish]
    // Portraits, names and home labels keep even identical siblings clear.
    const ticket = (f: typeof source | null, to: number) =>
      `<div class="transfer-ticket">${f ? portrait(f) : motif('bowl')}<div><b>${f ? nameOf(f) : 'Choose below'}</b><small>to ${homeName(to)}</small></div></div>`
    transfer = `<div class="home-swap">${ticket(source, home)}${ticket(selected, offer.from)}
      ${btn('hab-swap-confirm', 'Swap homes', selected?.id ?? -1, 'game-btn mint', !selected)}</div>`
  } else if (!guide) {
    if (home === reserve && !fish.length)
      transfer =
        'There’s room for up to 1,000 fish in your album. A fish in reserve can still join a visiting school or a breeding pair.'
    else if (!l.single && fish.length === 1 && home !== reserve)
      transfer = 'Leave at least one resident in each tank.'
    else if (l.places.length === 1) transfer = 'Open a second tank to move a resident.'
    else if (!selected) transfer = 'Choose a fish to move to a different home.'
    else {
      const list = Array.from(
        { length: l.places.length + Number(l.single && l.places.length === reserve) },
        (_, i) => {
          const label =
            i === reserve ? 'Reserve' : homeName(i) + ' · ' + occupancy(l, i) + '/' + vessels[i].capacity
          if (i === home) return ''
          const move = mayMove(l, selected.id, i)
          const swap = !move && maySwap(l, selected.id, i)
          return btn(
            swap ? 'hab-swap' : 'hab-move',
            swap ? 'Swap · ' + label : label,
            selected.id + '-' + home + '-' + i,
            'game-btn' + (swap ? ' sky' : ''),
            !move && !swap
          )
        }
      ).join('')
      transfer = `<strong>Move ${nameOf(selected)} to</strong> <div class="move-list">${list}</div>`
    }
  }
  return `<div class="resident-heading">${offer ? btn('back', icon('ArrowLeft', 16) + ' Cancel', '', 'game-btn') : btn('hab-zone', icon('ArrowLeft', 16) + (guide ? 'Habitat' : 'Tank room'), guide ? 0 : 1, 'game-btn')}<h3>${guide ? 'Choose a guide' : homeName(home) + ' · ' + fish.length + ' residents'}</h3>
    ${!guide && !offer && home !== reserve ? btn('hab-visit', 'View tank', home, 'game-btn mint') : ''}</div>
    ${offer ? transfer : ''}
    <div class="choose-grid">${slots}</div>
    ${fish.length > 15 ? `<div class="btn-row">${btn('hab-next', 'Previous', page - 1, 'game-btn', !page)}${page + 1} / ${Math.ceil(fish.length / 15)}${btn('hab-next', 'More', page + 1, 'game-btn', page * 15 + 15 >= fish.length)}</div>` : ''}
    <div class="hab-move">${offer ? '' : transfer}</div>`
}
function wildlife(t: Tank, v: HabitatView) {
  const k = t.keeper,
    h = k.journey!.current,
    l = k.life!,
    n = allFinds(l).length
  const id = v.spot ?? h * 4
  const home = id >> 2,
    site = id % 4,
    p = l.places[home],
    ready = p && settled(home, p, site)
  const a = animalAt(id),
    r = ready ? record(p, home, site, k.seed) : null
  const pinned = p?.pin === site
  const list = vessels
    .map((b, i) => {
      return `<div class="wild-bank"><strong>${b.name}</strong>
      <div>${animals[i]
        .map((species, j) => {
          const all = !!l.places[i] && settled(i, l.places[i], j)
          const filed = photograph(l.places[i], j)
          return btn(
            'hab-wild',
            print(4 * i + j, !all) + (filed ? icon('Camera', 12) : ''),
            4 * i + j,
            'stamp-window',
            false,
            pushed(4 * i + j === id) +
              ' aria-label="' +
              b.name +
              ' · ' +
              (all ? species.name : sites[j] + ' unknown') +
              (filed ? ' · Photographed' : '') +
              '"'
          )
        })
        .join('')}</div>
    </div>`
    })
    .join('')
  const note = !p
    ? 'Open this tank to study its wildlife.'
    : site === 3 && !fullGarden(home, p)
      ? 'Discover all three smaller species here to attract the open-water visitor.'
      : clue[site]
  const shots = shotCount(l)
  const pic = photograph(p, site)
  const camera = ready
    ? btn(
        pic ? 'see-photo' : 'look-for',
        icon('Camera', 16) + (pic ? 'View photo' : 'Photograph'),
        id,
        'game-btn gold'
      )
    : ''
  const btns = ready
    ? btn('hab-pin', pinned ? 'Return to scale' : 'Watch up close', id, 'game-btn mint', false, pushed(pinned))
    : btn('hab-zone', 'Explore', 0, 'game-btn mint')
  return `<div class="record-head"><h3>Wildlife journal</h3><b>${n} species · ${shots} / 24 photos</b></div>
    <div class="records">
      <div>${list}</div>
      <div class="animal-card">
        <div class="animal-habitat">${film(home, true)}${print(id, !ready)}</div>
        <small>${homeNames[home]} · ${sites[site]}</small>
        <h3>${ready ? a.name : 'Undiscovered'}</h3>
        <p>${ready ? a.about : note}</p>
        ${r ? `<div class="record-values"><span>Visits <b>${nfmt(r.visits)}</b></span><span>Largest <b>${sizeText(r.record)}</b></span></div>` : p ? `<div class="record-values"><span>Habitat growth</span><b>${pct(ripeness(home, p, site))}%</b></div>` : ''}
        ${p?.friend[site] >= 0 ? `<p>First explored by ${nameOf(t.roster[p.friend[site]])}.</p>` : ''}
        <div class="btn-row">${!p ? btn('tank-next', 'See tank', home, 'game-btn') : h !== home ? btn('hab-visit', 'Visit ' + vessels[home].name, home, 'game-btn') : btns}${camera}</div>
        ${ready ? '<p class="lens-note">' + (p.album?.length === 4 ? 'All four photographed. Look for a heron on the pier.' : 'Photograph each species for shells. All four bring a heron to this pier.') + '</p>' : ''}
      </div>
    </div>`
}
function notes(t: Tank) {
  const k = t.keeper,
    l = k.life!,
    log = l.log
  const events = log
    ? [
        log.shells ? '+' + nfmt(log.shells) + ' shells' : '',
        log.xp ? '+' + nfmt(log.xp) + ' XP' : '',
        log.pearls ? '+' + nfmt(log.pearls) + ' pearls' : '',
        log.gifts ? log.gifts + ' guest gifts' : '',
        log.goals ? log.goals + ' milestones' : ''
      ]
        .filter(Boolean)
        .join(' · ')
    : ''
  const recent = log
    ? `<h3>While you were away · ${spanText(log.duration)}</h3>
    <p>${events || 'Your tank quietly grew.'}</p>
    ${log.hatched.length ? `<div class="note-fish">${log.hatched.map((id) => btn('hab-fish', portrait(t.roster[id]) + '<span>' + nameOf(t.roster[id]) + ' hatched</span>', id, 'baby-link')).join('')}</div>` : ''}
    ${log.grown ? '<p>' + log.grown + ' grew to adulthood.</p>' : ''}
    <div class="note-fish">${log.finds.map((id) => btn('hab-wild', print(id) + '<span>' + animalAt(id).name + '</span>', id, 'baby-link')).join('')}</div>`
    : `<h3>All quiet at the pier</h3><p>When you return after a break, this page records earnings, new wildlife, hatches and growing fish.</p>`
  const option = (key: 'collect' | 'away' | 'natural', name: string, text: string) =>
    `<div class="care-line"><div><strong>${name}</strong><p>${text}</p></div>${btn('hab-setting', l[key] ? 'On' : 'Off', key, 'game-btn', false, pushed(l[key]) + ' aria-label="' + name + '"')}</div>`
  const pair = l.nest
  const home = k.journey!.current
  const mode = l.single ? 'Natural nesting · ' + (l.places[home].court?.on ? 'On' : 'Off') : 'Nest is quiet'
  const advice = l.single
    ? courtReport(t, home).message
    : 'Choose two unrelated adults in the nursery to start a nest. It never spends supplies.'
  return `<section class="ledger">
    <div class="last-return">${recent}</div>
    ${option('away', 'Time away', 'Eggs, fish and wildlife grow while you’re gone. Shells, XP income and pearls accrue at a quarter of the open rate.')}
    ${option('collect', 'Gather automatically', 'Bank milestones and guest gifts, and gather ripe pearls. Shopping and construction always wait for you.')}
    ${option('natural', 'Lakeside artwork', 'Show the detailed fish and a view above the water. Other scenes keep their own landscape.')}
    <div class="care-line"><div><strong>${pair ? 'Nesting · ' + nameOf(t.roster[pair.a]) + ' + ' + nameOf(t.roster[pair.b]) : mode}</strong>
     <p>${pair ? 'Raises one egg at a time up to ' + k.familyLimit + ' fish. Stopping the nest keeps your current egg.' : advice}</p></div>
      ${pair ? btn('nest-stop', 'Stop nesting', '', 'game-btn') : btn('jump', 'Nursery', 'nursery', 'game-btn')}</div>
      <div class="hab-info">${btn('jump', 'Coral garden', 'garden', 'game-btn')}${btn('jump', 'Saves', 'shelf', 'game-btn')}${btn('jump', 'Goals', 'progress', 'game-btn')}</div>
  </section>`
}
export function habitatBook(t: Tank, v: HabitatView) {
  if (!t.keeper.life)
    return (
      bookNote('Wildlife lives in the six progression tanks.') + btn('jump', 'Visit tanks', 'tanks', 'game-btn')
    )
  const p = v.zone ?? 0
  if (v.camera) return finderPage(t, v.camera)
  if (v.watch) return wall(t)
  const content = v.studio
    ? exhibitPanel(t, v.studio)
    : v.house !== undefined
      ? population(t, v, v.house)
      : p === 0
        ? garden(t, v)
        : p === 1
          ? rack(t)
          : p === 2
            ? wildlife(t, v)
            : notes(t)
  return `<div class="habitation">${tabs(pages, pages[p], 'hab-tab')}${content}</div>`
}

const walls = new WeakMap<HTMLElement, TankWall>()
const frames = new WeakMap<HTMLCanvasElement, number>()
// Run the gallery at 8-12 frames/sec. Inactive habitats draw a small,
// independent side view of their real residents, including young fish and
// inherited coats. The roster and its ages have a single source of truth.
export function paintHomes(root: HTMLElement, t: Tank) {
  const k = t.keeper,
    l = k.life
  if (!l) return
  if (paintField(root, t)) return
  if (root.querySelector('.studio')) {
    paintStudio(root, t)
    return
  }
  const gallery = root.querySelector<HTMLElement>('.all-glass')
  if (gallery) {
    let wall = walls.get(gallery)
    if (!wall) walls.set(gallery, (wall = new TankWall()))
    wall.mount(gallery, t)
    return
  }
  const speed = t.eco.prefs.quality === 'Eco' ? 4 : 10
  const sec = Math.floor(k.time * speed)
  for (const image of root.querySelectorAll<HTMLCanvasElement>('canvas[data-basin],canvas[data-creature]')) {
    if (frames.get(image) === sec) continue
    frames.set(image, sec)
    const w = image.width,
      h = image.height,
      c = image.getContext('2d')!
    c.imageSmoothingEnabled = false
    if (image.dataset.creature !== undefined) {
      const i = Number(image.dataset.creature)
      c.clearRect(0, 0, w, h)
      c.drawImage(liveStamp(i, Math.floor(k.time * 4.2 + i)), 0, 0, w, h)
      continue
    }
    proof(image, t, Number(image.dataset.basin), image.parentElement!.classList.contains('animal-habitat'))
  }
  for (const bar of root.querySelectorAll<HTMLElement>('[data-growth]')) {
    const w =
      Math.round(1000 * ripeness(k.journey!.current, k.localLife!, Number(bar.dataset.growth))) / 10 + '%'
    if (bar.style.width !== w) bar.style.width = w
  }
}
