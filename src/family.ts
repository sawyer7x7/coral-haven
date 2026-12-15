import { gentle } from './lakeside.ts'
import { nestArt, eggStage } from './poolart.ts'
import { affinities, weatherWord } from './courtship.ts'
import { homeName } from './estates.ts'
import { vessels, tankGoals, lastTank } from './journey.ts'
import { firstLights, constellations } from './constellations.ts'
import { stardust } from './starart.ts'
import { canHost } from './party.ts'
import { ribbonCount } from './ribbons.ts'
import { rosettes } from './rosettes.ts'
import { readyPatches } from './patchwork.ts'
import { lessonFor } from './handbook.ts'
import { visitors, guestTiles, guestSprite } from './guests.ts'
import { places } from './scenery.ts'
import { icon } from './icons.ts'
import { catalog, goals, levels } from './catalog.ts'
import { motif, supplyTiles } from './keepsakes.ts'
import { descriptions } from './auras.ts'
import { freshGlows, wishPrice, options, likes, word, nurserySeconds, maxResidents } from './genetics.ts'
import { species } from './species.ts'
import { adult, secondsLeft } from './keeper.ts'
import type { Keeper } from './keeper.ts'
import type { Fish, Tank } from './tank.ts'
import {
  hatchReport,
  story,
  bookNote,
  btn,
  nameOf,
  portrait,
  tabs,
  cost,
  glint,
  proceed,
  pushed,
  meter,
  clock
} from './cards.ts'

function relatives(t: Tank, f: Fish) {
  return (f.profile.parents ?? []).map((id) => t.roster[id])
}
function branch(f: Fish, focus = false) {
  return btn(
    focus ? 'profile' : 'branch',
    `${portrait(f)}<span>${nameOf(f)}</span><small>${focus ? 'Profile · ' : ''}Gen ${f.profile.generation}</small>`,
    f.id,
    'relative' + (focus ? ' here' : ''),
    false,
    `aria-label="${focus ? 'View profile of' : 'View family of'} ${nameOf(f)}, generation ${f.profile.generation}"`
  )
}

function watch(id: number) {
  return btn('family-swim', motif('heart') + 'Family swim', id, 'game-btn pink')
}

export function meetFamily(t: Tank, f: Fish) {
  const parents = relatives(t, f)
  return `<div class="family-tree">
   <h3>Swim with ${nameOf(f)}’s family</h3>
   <div class="line-label">Parents</div>
   <div class="parent-pair linked">${parents.map((p) => '<div class="parent-line">' + branch(p) + '</div>').join('')}</div>
   <div class="this-fish">${branch(f, true)}</div>
   ${bookNote('Bring these three together in the reef. The other fish will rest in the lagoon. Choose Previous in My schools to bring your current group back.')}
   <div class="btn-row">${btn('back', 'Keep current school', '', 'game-btn')}${btn('bring-family', motif('heart') + 'Show these three', f.id, 'game-btn pink')}</div>
  </div>`
}

export function familyTree(t: Tank, f: Fish) {
  const parents = relatives(t, f)
  const siblings = parents.length
    ? t.roster.filter((r) => r !== f && parents.some((p) => r.profile.parents?.includes(p.id)))
    : []
  const children = t.roster.filter((r) => r.profile.parents?.includes(f.id))
  const hasGrands = parents.some((r) => r.profile.parents)
  const lineage = parents
    .map((p) => {
      const grand = relatives(t, p)
      return `<div class="parent-line">
        ${hasGrands ? `<div class="grand-line ${grand.length ? 'linked' : ''}">${grand.map((g) => branch(g)).join('')}</div>` : ''}
        ${branch(p)}
      </div>`
    })
    .join('')
  return `<div class="family-tree">
    <h3>${nameOf(f)} · Gen ${f.profile.generation}</h3>
    <div class="family-head">
     ${parents.length ? watch(f.id) : children.length === 1 ? watch(children[0].id) : ''}
     ${parents.length ? btn('go', motif('sprig') + 'Ancestry map', 'lineage', 'game-btn gold') : ''}
     ${btn('go', motif('family') + 'Find relatives', 'kin', 'game-btn mint')}</div>
    <div class="line-label">${hasGrands ? 'Grandparents &amp; parents' : parents.length ? 'Parents' : f.profile.origin + ' · First of this line'}</div>
    ${parents.length ? `<div class="parent-pair linked">${lineage}</div>` : ''}
    <div class="this-fish">${branch(f, true)}</div>
    ${
      children.length
        ? `<div class="line-label connected">Children · ${children.length}</div><div class="kin-group">${children
            .slice(0, 8)
            .map((c) => branch(c))
            .join(
              ''
            )}</div>${children.length > 8 ? btn('kin-group', 'All ' + children.length + ' children', 'Children', 'game-btn') : ''}`
        : ''
    }
    ${
      siblings.length
        ? `<div class="line-label">Siblings · ${siblings.length}</div><div class="kin-group">${siblings
            .slice(0, 8)
            .map((s) => branch(s))
            .join(
              ''
            )}</div>${siblings.length > 8 ? btn('kin-group', 'All ' + siblings.length + ' siblings', 'Siblings', 'game-btn') : ''}`
        : ''
    }
    ${parents.length ? btn('prints', motif('album') + 'Family card', 'Family', 'game-btn gold') : ''}
    ${
      !parents.length && !children.length
        ? `<div class="no-kin">${motif('sprig')}<p>${nameOf(f)} can start a new branch in the nursery.</p></div>
      <div class="btn-row">${btn('breed-with', motif('egg') + 'Choose a partner', '', 'game-btn mint')}</div>`
        : bookNote('Tap a relative to see their branch. Tap the gold card for a fish’s profile.')
    }
  </div>`
}

export function pairDefaults(t: Tank, first?: Fish) {
  const k = t.keeper
  const list = k.life?.single
    ? t.roster.filter((r) => k.life!.addresses[r.id] === k.journey!.current)
    : t.roster
  const a = first ?? list.find((r) => !k.eligible(r) && k.partner(r)) ?? list[0] ?? t.roster[0]
  const b = k.partner(a) ?? list.find((r) => r !== a && r.kind === a.kind)
  return [a.id, b?.id ?? -1] as [number, number]
}
function nestBox(t: Tank, allowed = false) {
  const k = t.keeper,
    l = k.life
  if (!l) return ''
  const n = l.nest
  if (n && l.single && (l.addresses[n.a] === k.journey!.current || l.addresses[n.b] === k.journey!.current))
    return ''
  if (n)
    return `<div class="care-line recurring"><div><strong>${nameOf(t.roster[n.a])} + ${nameOf(t.roster[n.b])}</strong>
    <p>${t.roster.length >= k.familyLimit ? (k.tier < 5 ? 'Nest resting until you open another tank.' : 'School complete. Nest resting.') : 'Nesting until you have ' + k.familyLimit + ' fish. No supplies needed.'}</p></div>
    ${btn('nest-stop', 'Stop nesting', '', 'game-btn')}</div>`
  if (!allowed || t.roster.length >= k.familyLimit) return ''
  return `<div class="care-line recurring"><div><strong>Keep this pair together</strong>
   <p>Start now. They’ll raise one egg at a time until you have ${k.familyLimit} fish. The nest resumes as you expand. No supplies needed.</p></div>
    ${btn('nest-start', 'Let them nest', '', 'game-btn mint')}</div>`
}
export function couple(t: Tank, a: Fish, b: Fish | undefined, charm: boolean, desired = 0, planned = false) {
  const k = t.keeper
  const error = k.full
    ? k.roomWarning
    : b
      ? k.restriction(a, b)
      : 'Adopt another ' + species[a.kind].name.toLowerCase() + ' to make a pair.'
  const card = (f: Fish | undefined, i: number) =>
    btn(
      'parent',
      f
        ? `<span class="tank-tile tint-${f.kind % 6}">${portrait(f)}</span><strong>${nameOf(f)}</strong>
    <span class="parent-info">${word('color', f.profile.genes.color[0], f.kind)} · Gen ${f.profile.generation}</span><span class="change">Change ${icon('ChevronRight', 11)}</span>`
        : `<span class="tank-tile">${icon('Plus', 21)}</span><strong>Pick a fish</strong>`,
      i,
      'parent-card'
    )
  return `<div class="pair-title">${species[a.kind].name} · Choose two unrelated adults</div>
    <div class="pair-row">${card(a, 0)}<span class="love">${motif('heart')}</span>${card(b, 1)}</div>
    ${error ? `<div class="pair-error">${k.full ? error : '<span id="pair-wait">' + error + '</span>'} ${k.full && k.albumSize < maxResidents ? btn('jump', 'Tank upgrades', 'tanks', 'game-btn gold') : !k.full && !k.eligible(a) ? btn('match-shop', 'Find a partner', '', 'game-btn') : ''}</div>` : ''}
    <div class="mutate">
      ${supplyTiles[1].svg('charm')}
      <div><strong>Star charm ×${k.stock.charm}</strong><p>New glow mutation · ${charm ? '100%' : '12.5%'}</p></div>
      ${k.stock.charm ? btn('charm', charm ? motif('tick') + 'Use charm' : 'Use charm', '', 'game-btn', false, pushed(charm)) : btn('restock', 'Get charm', 'charm', 'game-btn')}
    </div>
    ${
      charm
        ? `<div class="glow-choice">
      <span>${desired ? glint(desired) + options.glow[desired] + ' · 1 charm + ' + wishPrice + ' pearls' : 'Surprise glow · 1 charm'}</span>
      ${btn('go', proceed(desired ? 'Change wish' : 'Choose glow'), 'wishes', 'game-btn gold', !b)}
      </div>`
        : ''
    }
    <div class="btn-row social">
      ${btn('go', motif('spark') + 'Find traits', 'planner', 'game-btn gold')}
      ${btn('go', motif('dna') + 'Trait odds', 'odds', 'game-btn', !b)}
      ${btn('breed', motif('egg') + (charm ? 'Breed' : 'Breed · Free'), '', 'game-btn mint', !!error)}
    </div>
    ${nestBox(t, !error && !charm && !planned)}
    ${bookNote(k.life?.single ? species[a.kind].name + ' favor ' + weatherWord[affinities[a.kind].weather] + '. Eggs hatch in ' + clock(k.hatchTime * 0.75) + ' in their favorite weather or ' + clock(k.hatchTime) + ' otherwise. Fry mature in 24 minutes.' : 'One egg hatches in ' + k.hatchTime + ' seconds. ' + (k.welcoming ? 'Babies grow up in three minutes.' : 'The little one will rest in your lagoon.'))}`
}
export function wishes(t: Tank, a: Fish, b: Fish, desired: number) {
  const k = t.keeper,
    available = freshGlows(a.profile.genes, b.profile.genes)
  const enough = k.garden.pearls >= wishPrice
  return `<div class="goal-summary"><span>Pick a glow · ${wishPrice} pearls</span>${btn('beds', motif('sprig') + 'Garden', '', 'game-btn mint')}</div>
    <div class="glow-grid wishes">${options.glow
      .slice(1)
      .map((name, i) => {
        const carried = !available.includes(i + 1)
        const detail = carried ? 'Parent carries it' : k.glowList.includes(i + 1) ? 'Discovered' : 'New to you'
        return btn(
          'wish-glow',
          `<span class="stardust">${glint(i + 1)}</span><strong>${name}</strong>
       <small>${descriptions[i]}</small><span>${carried ? motif('lock') : desired === i + 1 ? motif('tick') : ''}${detail}</span>`,
          i + 1,
          'glow-card',
          carried || !enough,
          pushed(desired === i + 1)
        )
      })
      .join('')}</div>
    <div class="btn-row">${btn('wish-glow', motif('spark') + 'Surprise me · 0 pearls', 0, 'game-btn', false, pushed(!desired))}</div>
    ${bookNote((enough ? 'Only glows missing from both parents are available.' : 'Gather ' + (wishPrice - k.garden.pearls) + ' more pearls in the garden to pick a glow.') + ' The charm and any pearls are spent when you breed.')}`
}

const cradle = (home: number) =>
  `<canvas class="nest-window" data-tank-picture="${home}" width="600" height="338" aria-hidden="true"></canvas>`
export function waiting(t: Tank) {
  const k = t.keeper,
    e = k.egg!
  const [a, b] = e.parents.map((id) => t.roster[id])
  const left = secondsLeft(e.due, k.time)
  const wait = secondsLeft(e.cozyAt + 1.8, k.time)
  return `<div class="hatchery">
    <div class="nest tank-tile ${e.nestStory ? 'lake-nest' : 'tint-0'}">
      ${portrait(a)}
      ${e.nestStory ? cradle(e.nestStory.home) : ''}
      <div class="egg-shake" id="hatching" data-stage="${eggStage(left, e.duration)}">${e.nestStory ? nestArt[eggStage(left, e.duration)].svg('charm roe') : motif(left < 12 ? 'crack' : 'egg')}</div>
      ${portrait(b)}
    </div>
    <h3>${nameOf(a)} + ${nameOf(b)}</h3><p>${species[a.kind].name} · ${e.wish ? options.glow[e.wish] + ' wish' : e.charm ? 'Star charm active' : 'Keeping warm'}</p>
    ${e.nestStory ? `<p class="birth-story">${e.nestStory.natural ? 'Natural nest' : 'Chosen pair'} · ${homeName(e.nestStory.home)} · ${e.nestStory.sky}</p>` : ''}
    <div class="hatch-meter">${meter(1 - left / (e.duration ?? nurserySeconds), 'egg-progress')}<b id="seconds">${clock(left)}</b></div>
    <div class="btn-row">${k.life?.single ? '' : btn('cuddle', motif('heart') + `<span id="cuddle-text">${wait ? 'Cuddle · ' + wait + 's' : 'Cuddle · −5s'}</span>`, '', 'game-btn pink', !!wait)}
    ${btn('close', k.life?.single ? 'Watch the tank' : 'Watch the reef', '', 'game-btn')}</div>
    ${e.plan ? '<div class="btn-row dream-baby">' + btn('check-plan', motif('spark') + 'Breeding plan', 'egg', 'game-btn') + '</div>' : ''}
    ${nestBox(t)}
    ${bookNote(k.life?.away ? 'The egg hatches on its own, even if you close the game.' : 'The egg will hatch on its own while your aquarium is running.')}
  </div>`
}

export function birth(t: Tank, f: Fish) {
  const p = f.profile
  const glow = p.genes.glow[0]
  const parents = relatives(t, f).map(nameOf).join(' &amp; ')
  const trait = glow
    ? glint(glow) + options.glow[glow] + (p.mutation ? ' mutation' : ' glow')
    : motif('heart') + options.nature[p.genes.nature[0]]
  return `<div class="hatchery">
    <div class="arrival tank-tile tint-${p.mutation ? 3 : 1}${p.nestStory ? ' lake-nest' : ''}">${motif('spark')}${p.nestStory ? cradle(p.nestStory.home) : ''}${portrait(f)}${motif('spark')}</div>
    <div class="baby-name"><h3>Welcome, ${nameOf(f)}!</h3>${btn('name-baby', motif('pen'), f.id, 'small-sq', false, 'aria-label="Name your hatchling"')}</div><div class="star-tag">${trait}</div>
    <p>${parents} · Gen ${p.generation} · ${t.keeper.life?.single ? 'Home · ' + homeName(t.keeper.life.addresses[f.id]) : f.swimming ? 'Swimming in the reef' : 'Resting in the lagoon'}</p>
    ${p.dream ? '<div class="btn-row dream-baby">' + btn('from-fish', motif('spark') + 'Dream hatch · See sketch', f.id, 'game-btn gold') + '</div>' : ''}
    ${story(t, f)}
    ${gentle(t) && !t.keeper.tier ? '' : hatchReport(f)}
    ${bookNote(likes[p.genes.nature[0]])}
    <div class="btn-row">${t.keeper.tier === 0 && !gentle(t) ? btn('jump', motif('bowl') + (t.keeper.canUpgrade ? 'See Fern Hollow' : 'Next tank'), 'tanks', 'game-btn gold hatch-next') : ''}${btn('profile', motif('heart') + (adult(f) ? 'Meet your fish' : 'Meet baby'), f.id, 'game-btn pink')}
      ${watch(f.id)}
      ${btn('branch', motif('family') + 'Family tree', f.id, 'game-btn')}
      ${gentle(t) && !t.keeper.tier ? '' : btn('party', canHost(f, t.eco.day) ? 'Hatch party' : 'Party photos', f.id, 'game-btn gold')}
      ${btn('again', gentle(t) ? 'Nursery' : 'New pair', '', 'game-btn mint')}</div>
  </div>`
}

const milestones = ['Goals', 'Guests', 'Levels', 'Glows', 'Logbook']
export function progress(t: Tank, current: string) {
  const k = t.keeper
  const title = `<div class="level-row">${motif('level')}<div><span>Level ${k.level} · ${k.title}</span>
  ${meter(k.progress, 'level-progress')}</div><div>${k.level === levels.length ? 'Max level' : k.xp + ' / ' + k.next + ' XP'}</div></div>`
  return (
    title +
    tabs(milestones, current, 'progress-tab') +
    (current === 'Guests'
      ? guestbook(k)
      : current === 'Levels'
        ? levelTable(k)
        : current === 'Glows'
          ? collection(t)
          : current === 'Logbook'
            ? logbook(t)
            : goalList(t))
  )
}
function nextGoal(t: Tank) {
  const k = t.keeper
  if (!k.journey || k.tier === lastTank) return ''
  const id = k.tier + 1,
    v = vessels[id]
  const tasks = tankGoals(k, t.roster.length, id)
  const done = tasks.filter((task) => task.now >= task.target).length
  const message = k.canUpgrade
    ? 'Ready to move in!'
    : k.tier === 0 && t.roster.length === 2
      ? k.egg
        ? 'One space saved for your egg'
        : 'Breed or adopt a third fish'
      : done + ' of ' + tasks.length + ' requirements met'
  return btn(
    'jump',
    motif('bowl') +
      '<span>Next tank · ' +
      v.name +
      '<small>' +
      message +
      '</small></span>' +
      '<span class="next-spaces">' +
      v.capacity +
      ' spaces</span>' +
      icon('ChevronRight', 17),
    'tanks',
    'next-goal' + (k.canUpgrade ? ' ready' : '')
  )
}

function goalList(t: Tank) {
  const k = t.keeper
  const rank = (g: (typeof goals)[number]) => (k.canClaim(g) ? 0 : k.claimed.includes(g.id) ? 2 : 1)
  const sorted = [...k.milestones].sort((a, b) => rank(a) - rank(b))
  const waiting = k.gifts.length
  const gift = waiting
    ? btn(
        'progress-tab',
        motif('bag') +
          ' ' +
          waiting +
          ' guest gift' +
          (waiting > 1 ? 's' : '') +
          ' waiting ' +
          icon('ChevronRight', 14),
        'Guests',
        'game-btn pink gift-alert'
      )
    : ''
  const count = readyPatches(k.patchwork)
  const qualified = ribbonCount(t)
  const show = btn(
    'go',
    rosettes[1].svg('charm') + 'Reef show' + (qualified ? ' · ' + qualified : ''),
    'fair',
    'game-btn ' + (qualified ? 'gold' : 'pink')
  )
  const favors = btn(
    'go',
    motif('quilt') + 'Fish requests' + (count ? ' · ' + count + ' ready' : ''),
    'requests',
    'game-btn ' + (count ? 'gold' : 'pink')
  )
  return `${nextGoal(t)}${gift}<div class="goal-summary keeper-count">${favors}${show}${btn('go', motif('album') + 'Handbook', 'handbook', 'game-btn mint')}<span>${k.claimed.length} / ${goals.length} goals</span>
    ${k.ready.length ? btn('claim-all', 'Claim all · ' + k.ready.length, '', 'game-btn gold') : '<span>+' + k.perMinute + ' shells each minute</span>'}</div>
  <div class="goals">${sorted
    .map((g) => {
      const done = k.claimed.includes(g.id)
      const ready = k.canClaim(g)
      const count = k.goalCount(g)
      return `<div class="quest ${ready ? 'payday' : done ? 'finished' : ''}">
      <div class="goal-text">${!ready && !done ? btn('lesson', g.label + icon('ChevronRight', 14), lessonFor(g.key), 'learn', false, `aria-label="How to complete ${g.label}"`) : `<strong>${g.label}</strong>`}<p>${g.hint}</p></div>
      <div class="bounty">${cost(g.pay)}<small>+${g.xp} XP</small></div>
      ${
        done
          ? `<span class="owned">${motif('tick')} Done</span>`
          : ready
            ? btn('claim', 'Claim', g.id, 'game-btn gold')
            : `<div class="goal-count">${count}/${g.target}${meter(count / g.target)}</div>`
      }
    </div>`
    })
    .join('')}</div>`
}

function levelTable(k: Keeper) {
  return `${bookNote(k.life?.single ? 'Earn shells and XP by feeding, planting coral and exploring. Pats build friendship. Each new level adds 5 bonus shells.' : 'Earn shells and XP by feeding fish, giving pats, planting coral and completing goals. Each new level adds 25 bonus shells.')}
    <div class="level-list">${levels
      .map(([xp, title], i) => {
        const unlocked = k.level >= i + 1
        const rewards = catalog.filter((p) => p.level === i + 1)
        return `<div class="level-entry ${k.level === i + 1 ? 'current' : ''}"><strong>${motif(unlocked ? 'tick' : 'lock')}${i + 1}. ${title}</strong>
        <small>${xp} XP</small>
        ${rewards.length ? `<p>${i === 0 ? 'Starter shop' : rewards.map((p) => p.name).join(' · ')}</p>` : ''}</div>`
      })
      .join('')}</div>`
}

function collection(t: Tank) {
  const ids = t.keeper.glowList
  const count = firstLights(t).filter(Boolean).length
  const ready = count > t.keeper.starGifts.length
  return `<div class="goal-summary night-match collection-head"><span>Glow collection · ${ids.length} / ${options.glow.length - 1}</span>${btn('go', stardust[7].svg('sky-badge') + proceed('Constellations · ' + count + '/' + constellations.length + (ready ? ' · Gift' : '')), 'stars', 'game-btn ' + (ready ? 'gold' : ''))}</div>
  <div class="glow-grid">${options.glow
    .slice(1)
    .map((name, i) => {
      const first = t.roster.find((f) => f.profile.genes.glow[0] === i + 1)
      return btn(
        'profile',
        `<span class="stardust">${glint(i + 1)}</span><strong>${name}</strong>
      ${first ? `<span>${nameOf(first)}</span>` : `<span>${motif('lock')} Undiscovered</span>`}`,
        first?.id ?? '',
        'glow-card',
        !first
      )
    })
    .join('')}</div>
  <div class="btn-row below">${btn('go', proceed('Nursery'), 'nursery', 'game-btn mint')}</div>
  ${bookNote('Every egg has a 12.5% chance of a new glow. A star charm guarantees one that neither parent carries. Add ' + wishPrice + ' pearls to choose it. Glows can pass to later generations.')}`
}

function logbook(t: Tank) {
  const k = t.keeper,
    c = k.counts
  const stats = [
    ['In the reef', t.fish.length + ' / ' + k.capacity],
    ['In the lagoon', t.roster.length - t.fish.length],
    ['Babies', t.roster.filter((f) => !adult(f)).length],
    ['Eggs hatched', c.hatches],
    ['Mutations', c.mutations],
    ['Best friends', c.besties],
    ['Oldest line', 'Gen ' + Math.max(...t.roster.map((f) => f.profile.generation))],
    ['Reef time', Math.floor(k.minutes / 60) + 'h ' + (k.minutes % 60) + 'm'],
    ['Decorations', c.decor],
    ['Hats', k.hats.length],
    ['Pearls gathered', c.pearls],
    ['Crafted items', c.crafts],
    ['Parcels sent', c.parcels],
    ['Guest stamps', c.stamps + ' / ' + visitors.length],
    ['Star toss', c.plays],
    ['Recipes', k.recipes.length + ' / 6'],
    ['Patches', k.patchwork.made],
    ['Quilts', Math.floor(k.patchwork.made / 12)],
    ['Pats', c.pats],
    ['Meals', t.eco.meals],
    ['Fish adopted', c.adopted],
    ['Total XP', k.xp]
  ]
  return `<div class="goal-summary moments-link"><span>Cozy moments · ${k.moments.length} / 15</span>${btn('go', motif('album') + 'Read stories', 'moments', 'game-btn gold')}</div><div class="kept-stats">${stats.map(([key, n]) => `<div>${key}<strong>${n}</strong></div>`).join('')}</div>
  <div class="btn-row below">${btn('go', motif('album') + 'My fish', 'myfish', 'game-btn mint')}${btn('go', motif('sprig') + 'Reef history', 'history', 'game-btn gold')}${btn('go', motif('sprig') + 'Garden', 'garden', 'game-btn')}</div>`
}

export function guestbook(k: Keeper) {
  const guest = k.visit?.id
  const count = k.memories.length
  const title =
    guest !== undefined
      ? visitors[guest][0] + ' is visiting'
      : 'Next visit in ' + clock(secondsLeft(k.nextVisit, k.time))
  return `<div class="goal-summary"><span>Guests · ${count} / ${visitors.length}</span>${btn('office', motif('post') + 'Pearl post', '', 'game-btn')}<span id="next-guest">${title}</span></div>
    <div class="visitors">${visitors
      .map(([name, species, line, stock], i) => {
        const m = k.memories.find((m) => m.id === i)
        const detail = m ? `Day ${m.day} · ${places[m.place].name} · ${m.sky}` : ''
        const gift = stock === 'bites' ? '3 berry bites' : stock === 'cocoa' ? 'Cozy cocoa' : 'Star charm'
        const description = m
          ? `<div class="stamp-text"><strong>${name}</strong> · ${species}<small>${detail}</small><p>“${line}”</p></div>`
          : `<div class="stamp-text"><strong>${species}</strong><p>Yet to visit</p></div>`
        const action = !m
          ? motif('lock')
          : !m.claimed
            ? btn('gift', motif('bag') + 'Gift', i, 'game-btn gold')
            : guest === i
              ? btn('close', 'Watch', '', 'game-btn mint')
              : btn('invite', 'Invite', i, 'game-btn', guest !== undefined)
        return `<div class="stamp ${m ? '' : 'missing'}">
        <div class="tank-tile tint-${i}">${guestTiles[guestSprite(i, guest === i ? 3 : 0)].svg('guest-art')}</div>
        ${description}<div class="guest-action">${action}${m && !m.claimed ? `<small>${gift} · +${k.life?.single ? 5 : 20} shells</small>` : ''}</div>
      </div>`
      })
      .join('')}</div>
    ${bookNote('All six guests visit in turn, even while the controls are hidden. When the water is quiet, invite an old friend back. Gifts wait here for you.')}`
}
