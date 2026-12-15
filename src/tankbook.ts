import { eggSeconds, parentRest } from './courtship.ts'
import { familyGoal } from './journey.ts'
import { exhibited } from './exhibits.ts'
import { specimen } from './waterside.ts'
import { pioneer, occupancy, works } from './estates.ts'
import { allFinds } from './shallows.ts'
import { tankPrice, sightingsNeeded } from './journey.ts'
import { vessels, equipment, tankGoals, lastTank } from './journey.ts'
import { homePainting } from './aquascape.ts'
import { btn, cost, portrait, pushed, bookNote, safe } from './cards.ts'
import { motif, motifs } from './keepsakes.ts'
import { icon } from './icons.ts'
import { Tile, ink } from './pixels.ts'
import type { Tank } from './tank.ts'
import type { Aquariums } from './aquariums.ts'

// Render each postcard once. Reopening this page or claiming a goal never
// constructs a row of new high resolution backdrops or embeds long URLs.
const prints = new Map<number, HTMLCanvasElement>()
export function fillTankCards(root: HTMLElement, t?: Tank) {
  for (const image of root.querySelectorAll<HTMLCanvasElement>('[data-tank-picture]')) {
    const index = +image.dataset.tankPicture!
    let frame = t?.keeper.life?.natural
      ? specimen(index, t.keeper.life.project.includes(index), exhibited(t.keeper.life, index))
      : prints.get(index)
    if (!frame) {
      frame = document.createElement('canvas')
      frame.width = 384
      frame.height = 216
      const ctx = frame.getContext('2d')!
      ctx.drawImage(homePainting(index), 0, 0, frame.width, frame.height)
      prints.set(index, frame)
    }
    const c = image.getContext('2d')!
    c.drawImage(frame, 0, 0, image.width, image.height)
  }
}

function tinyTank(id: number, large = false) {
  return `<canvas data-tank-picture="${id}" width="${large ? 384 : 112}" height="${large ? 216 : 63}" aria-hidden="true"></canvas>`
}

function gearArt(i: number) {
  const p = new Tile(37, 35)
  if (!i) {
    p.path([6, 20, 7, 9, 11, 5, 15, 4, 21, 4, 25, 5, 29, 9, 30, 20], ink, 2)
    p.path([6, 20, 7, 9, 11, 5, 15, 4, 21, 4, 25, 5, 29, 9, 30, 20], 0xcd7751, 1)
    for (const x of [3, 14, 9]) p.paste(motifs.shell, x, x === 9 ? 5 : 8)
    p.poly([3, 18, 33, 18, 29, 31, 7, 31], ink)
    p.poly([4, 19, 32, 19, 28, 30, 8, 30], 0xee994b)
    for (let j = 0; j < 3; j++) {
      p.span(6 + j, 30 - j, 22 + j * 3, 0xb05d48)
      for (let x = 8 + j; x < 30 - j; x += 5) p.rect(x, 20 + j * 3, 3, 2, 0xffcd79)
    }
    p.rect(2, 17, 33, 5, ink)
    p.rect(3, 18, 31, 3, 0xd47c4f)
    p.span(3, 33, 18, 0xffec95)
    p.rect(14, 18, 9, 7, 0xbf5264)
    p.paste(motifs.heart, 13, 17)
  } else if (i === 1) {
    p.rect(7, 28, 24, 3, 0x995e97)
    p.rect(16, 4, 3, 23, 0x5a6594)
    p.path([18, 11, 10, 14, 9, 28, 26, 28, 25, 14, 18, 11], 0xffbf69, 1)
    p.paste(motifs.egg, 9, 11)
    p.poly([4, 13, 9, 7, 16, 4, 21, 4, 26, 7, 32, 13], 0xf0808c)
    p.rect(4, 12, 29, 3, 0xb34363)
    p.span(6, 30, 13, 0xffe29b)
    p.span(11, 16, 7, 0xffe3ce)
    p.rect(16, 2, 5, 2, 0xefad70)
  } else {
    p.oval(18, 17, 14, 14, 0x283563)
    p.oval(18, 17, 12, 12, 0x91d4e9)
    p.oval(18, 17, 9, 9, 0x4c79a0)
    for (let i = 0; i < 8; i++) {
      const x = 18 + Math.sin(i * 0.785) * 14,
        y = 17 + Math.cos(i * 0.785) * 14
      p.line(18, 17, x, y, 0x59bcaf, 1)
      p.oval(x, y, 2, 2, 0x307972)
      p.oval(x - 1, y - 1, 2, 2, 0xa1ffc5)
    }
    p.paste(motifs.pearl, 12, 11)
  }
  return p.outline().svg('tool-art')
}
const pictures = equipment.map((_, i) => gearArt(i))

function tools(t: Tank) {
  const k = t.keeper,
    j = k.journey!
  return `<div class="tool-list">${equipment
    .map((g, i) => {
      const rank = j.gear[i]
      const done = rank === g.prices.length
      const next = g.stages[rank],
        price = g.prices[rank]
      const locked = !done && k.tier < next
      const amount = (n: number) =>
        !k.life?.single || i === 2
          ? g.amount(n)
          : i === 0
            ? 2 + n + ' base shells per minute'
            : eggSeconds(n) / 60 +
              ' min to hatch · ' +
              (parentRest(n) / 60 - Number(k.life.project.includes(1)) * 5) +
              ' min rest'
      const info = done ? 'Fully upgraded' : amount(rank + 1)
      const lights = g.prices.map((_, n) => '<i class="' + (n < rank ? 'lit' : '') + '"></i>').join('')
      const buy = done
        ? '<strong class="tool-max">' + motif('tick') + 'Max</strong>'
        : locked
          ? btn('tank-pick', motif('lock') + vessels[next].name, next, 'game-btn')
          : btn(
              'buy-gear',
              'Upgrade ' + cost(price),
              i + '-' + rank,
              'game-btn gold',
              k.shells < price,
              'aria-label="Upgrade ' + g.name + ' for ' + price + ' shells"'
            )
      return `<section class="tool-row"><div>${pictures[i]}</div>
      <div class="tool-spec"><h3>${g.name}<span class="tool-rank" aria-label="Rank ${rank} of 3">${lights}</span></h3>
      <p>${amount(rank)}</p><span>${done ? '' : icon('ChevronRight', 15)}${info}</span></div>
      <div class="tool-buy">${buy}${!done && !locked && price > k.shells ? '<small>Need ' + (price - k.shells) + ' more</small>' : ''}</div></section>`
    })
    .join('')}</div>
 <div class="tank-feet"><p>Gear works across all tanks in this save. Nest lamps affect new eggs.</p>
 ${btn('jump', motif('level') + 'Goals', 'progress', 'game-btn mint')}</div>`
}

function steps(t: Tank, id: number, leader = -1) {
  const k = t.keeper,
    s = vessels[id]
  const price = tankPrice(k, id)
  const goals = tankGoals(k, t.roster.length, id)
  const rows = goals
    .map(({ now, target, label }) => {
      const done = now >= target
      return `<div class="tank-task${done ? ' done' : ''}"><span>${done ? motif('tick') : ''}</span>${label}<b>${Math.min(now, target)}/${target}</b></div>`
    })
    .join('')
  const next = id === k.tier + 1
  let help = !next
    ? 'Unlock ' + vessels[id - 1].name + ' first.'
    : t.roster.length < s.residents
      ? k.egg
        ? 'A space is reserved for your egg.'
        : 'Hatch a baby for free or adopt a fish.'
      : k.ready.length
        ? 'Claim your goals to earn shells and XP.'
        : k.claimed.length < s.goals || k.level < s.level
          ? 'Care for your fish and claim keeper goals.'
          : k.shells < price
            ? 'Earn ' + (price - k.shells) + ' more shells.'
            : 'Everybody moves in together!'
  const life = k.life
  const one = !!life?.single
  const lead = pioneer(t, leader)
  const choice =
    one && next && k.canUpgrade
      ? `<div class="pioneers"><strong>First resident</strong><div>
    ${t.roster
      .filter((f) => pioneer(t, f.id) >= 0)
      .map((f) =>
        btn(
          'tank-leader',
          portrait(f) + '<span>' + safe(f.profile.name) + '</span>',
          f.id,
          '',
          false,
          pushed(f.id === lead)
        )
      )
      .join('')}
  </div></div>`
      : ''
  if (life && next) {
    const remaining = sightingsNeeded[id] - allFinds(life).length
    help =
      t.roster.length === 1
        ? 'Feed your fish and explore a corner. Visit the nursery to find a mate.'
        : t.roster.length < s.residents
          ? k.egg
            ? 'Your egg will hatch on its own.'
            : 'Hatch a baby or bring home a new fish.'
          : k.claimed.length < s.goals && remaining > 0
            ? 'Complete milestones or discover ' + remaining + ' more wildlife species.'
            : one && life.project.length < id - 1
              ? 'Restore another building from its habitat page.'
              : k.level < s.level
                ? 'Explore a habitat or care for your fish to earn XP.'
                : k.shells < price
                  ? 'Save ' + (price - k.shells) + ' more shells.'
                  : one
                    ? 'Choose the first resident. The others stay in their home tanks.'
                    : 'A new display for your collection.'
  }
  if (one && next) {
    const i = goals.findIndex((g) => g.now < g.target)
    help =
      [
        k.egg
          ? 'An egg will hatch on its own.'
          : 'Let fish nest naturally, choose a pair or adopt another fish.',
        'Visit ' + vessels[id - 1].name + ' to explore each habitat and help the wildlife settle.',
        'Visit Habitats to restore the ' + works[life.project.length][0].toLowerCase() + '.',
        'Your lake earns ' + k.perMinute + ' shells a minute.'
      ][i] ?? 'Choose the first resident. The others stay in their home tanks.'
  }
  const upgrade = next
    ? btn(
        'tank-buy',
        'Upgrade ' + cost(price),
        id,
        'game-btn ' + (k.canUpgrade ? 'mint' : 'gold'),
        !k.canUpgrade,
        'aria-label="Upgrade to ' + s.name + ' for ' + price + ' shells"'
      )
    : btn('tank-pick', 'Next tank', k.tier + 1, 'game-btn gold') + cost(price)
  return `<div class="tank-task-list">${rows}</div>
   <p class="tank-hint">${help}</p>${choice}<div class="tank-advance">${upgrade}${one ? btn('hab-hub', 'Habitat', 0, 'game-btn') : ''}</div>`
}

export const suggestedTank = (t: Tank) =>
  t.keeper.tier === lastTank ? (t.keeper.journey?.current ?? 0) : t.keeper.tier + 1

export function tankBook(t: Tank, files: Aquariums, id: number, gear: boolean, leader = -1) {
  const k = t.keeper,
    j = k.journey
  if (!j) {
    const open = files.entries().find((e) => e.data?.version === 2 && e.data.keeper.journey)
    const free = files.freeSlot
    return `<div class="classic-invite"><div class="tank-print">${tinyTank(0, true)}</div>
   <h3>Start a new aquarium</h3>
   <p>Your current aquarium is fully furnished. Choose one fish and grow a six-tank sanctuary in a separate save.</p>
   <div class="btn-row">
   ${
     open
       ? btn(
           'slot-open',
           'Resume ' + safe(open.data?.version === 2 && open.data.aquarium ? open.data.aquarium : 'journey'),
           open.id,
           'game-btn mint'
         )
       : free >= 0
         ? btn('slot-fresh', 'Start in an empty slot', free, 'game-btn mint')
         : ''
   }
   ${btn('jump', 'My aquariums', 'shelf', 'game-btn')}</div></div>`
  }
  const bar = `<div class="tank-tabs">
   ${btn('tank-page', motif('bowl') + 'Tanks · ' + j.homes.length + '/' + vessels.length, 'homes', 'game-btn', false, pushed(!gear))}
   ${btn('tank-page', motif('bag') + 'Equipment', 'tools', 'game-btn', false, pushed(gear))}
   ${k.life ? btn('hab-hub', 'Tank room', 1, 'game-btn') : ''}
   ${btn('jump', motif('sprig') + 'Sunroom', 'windows', 'game-btn')}
 </div>`
  if (gear) return bar + tools(t)
  const current = j.current === id
  const home = j.homes[id]
  const owned = id <= k.tier
  const v = vessels[id]
  const ids = home?.members ?? t.fish.map((f) => f.id)
  const lineup = ids
    .slice(0, 4)
    .map((n) => portrait(t.roster[n]))
    .join('')
  const miniatures = vessels
    .map((v, i) => {
      const active = j.current === i
      const badge = active
        ? motif('tick')
        : i > k.tier
          ? motif(i === k.tier + 1 && k.canUpgrade ? 'spark' : 'lock')
          : ''
      return btn(
        'tank-pick',
        `<span class="tank-print">${tinyTank(i)}${badge}</span><span>${v.name}</span>`,
        i,
        'tank-mini' + (active ? ' current' : ''),
        false,
        pushed(id === i) +
          ' aria-label="' +
          v.name +
          (active ? ', current tank' : i <= k.tier ? ', owned' : ', ' + v.capacity + ' spaces') +
          '"'
      )
    })
    .join('')
  const info = owned
    ? `<div class="tank-owned">
    <h4>${k.life?.single ? occupancy(k.life, id) + ' residents' : ids.length + ' swimming'} · ${t.roster.length} in album</h4>
    <p>${k.life?.natural ? works[id][0] + (k.life.project.includes(id) ? ' restored. ' + works[id][3] : ' can be restored from Habitats.') : v.landmark + ' Each tank remembers its fish and decorations.'}</p>
    <div class="tank-advance">${current && k.place === 0 ? btn('close', 'See tank', '', 'game-btn mint') : btn('tank-open', current ? 'Return home' : 'Use this tank', id, 'game-btn mint')}
    ${btn('jump', 'My fish', 'myfish', 'game-btn')}</div>
    </div>`
    : steps(t, id, leader)
  const needs = t.roster.length < (k.life?.single ? familyGoal(id) : v.residents)
  const select = owned ? 'Owned' : k.tier + 1 === id ? 'Next tank' : 'Tank ' + (id + 1)
  const label = current ? 'Here now' : select
  const claims = k.ready.length
  return (
    bar +
    `<div class="tank-detail">
     <div class="tank-main">
      <div class="tank-print">${tinyTank(id, true)}
        <div class="mini-school" aria-hidden="true">${lineup}</div>
        <span class="reef-tab">${label}</span></div>
      <div class="tank-bonus">${motif(owned ? 'tick' : 'spark')}<span>${k.life?.single && id === 0 ? 'Home of your first fish' : v.reward}</span></div>
     </div>
     <section class="tank-plan"><div class="tank-heading"><h3>${v.name}</h3><span>${v.capacity} spaces</span></div>
         ${info}</section>
   </div>
   <div class="all-tanks" role="group" aria-label="Browse tanks">${miniatures}</div>
   <div class="tank-feet">
    <span class="tank-room">${motif('bowl')}${vessels[j.current].name} · ${k.life?.single ? occupancy(k.life, j.current) : k.tier === lastTank ? t.fish.length : k.occupied}/${k.life?.single ? vessels[j.current].capacity : k.capacity}${k.egg && !k.life?.single && k.tier !== lastTank ? ' incl. egg' : ''}</span>
    ${needs || k.egg ? btn('jump', motif('egg') + (k.egg || k.newborn !== null ? 'Nursery' : 'Breed'), 'nursery', 'game-btn mint') : ''}
    ${btn('jump', motif('shop') + (needs ? 'Adopt' : 'Shop'), 'shop', 'game-btn')}
    ${claims ? btn('claim-all', 'Claim ' + claims + ' goal' + (claims === 1 ? '' : 's'), '', 'game-btn gold') : btn('jump', motif('level') + 'Goals', 'progress', 'game-btn')}
   </div>
   ${owned && k.tier === lastTank ? bookNote(k.life?.single ? 'Each home has its own residents. You can also watch a visiting school of up to 30 fish.' : 'All six tanks share room for 30 swimmers. Your lagoon keeps the rest of your family.') : ''}`
  )
}
