import { activities, location, neighbors, spotNames } from './comfort.ts'
import { friendArt } from './trinkets.ts'
import { places } from './scenery.ts'
import { btn, bookNote, nameOf, portrait, pushed } from './cards.ts'
import { motif, decorSprites } from './keepsakes.ts'
import { shopDecorCount } from './garden.ts'
import type { Tank, Fish } from './tank.ts'

function art(t: Tank, id: number) {
  const work = id < neighbors ? friendArt[id] : decorSprites[id - neighbors][Number(t.eco.night > 0.45)]
  return work.svg('spot-art')
}
function owned(t: Tank, id: number) {
  return id < neighbors || t.keeper.cabinet.some((d) => d.index === id - neighbors)
}
export function corners(t: Tank, f: Fish, journal: boolean) {
  const k = t.keeper,
    mem = k.moments
  const title = journal
    ? `<span>First visits · ${mem.length} / ${spotNames.length}</span>${btn('go', 'My fish', 'myfish', 'game-btn')}`
    : `<span>Choose a spot for ${nameOf(f)}</span>${btn('go', motif('album') + 'Moments', 'moments', 'game-btn gold')}`
  const score = (id: number) =>
    journal
      ? Number(mem.some((m) => m.spot === id))
      : (f.profile.spot === id ? 50 : 0) + (location(t, id) ? 20 : 0) + (owned(t, id) ? 10 : 0)
  const ids = spotNames.map((_, i) => i).sort((a, b) => score(b) - score(a))
  const grid = ids
    .map((i) => {
      const m = mem.find((r) => r.spot === i)
      const pin = f.profile.spot === i && !journal
      const status = journal
        ? m
          ? nameOf(t.roster[m.fish])
          : 'Not visited'
        : pin
          ? 'Favorite'
          : !owned(t, i)
            ? i - neighbors < shopDecorCount
              ? 'In the shop'
              : 'In workshop'
            : !location(t, i)
              ? 'Stored'
              : activities[i].action
      return btn(
        'spot-info',
        `<span class="tank-tile tint-${i % 6}">${art(t, i)}${pin ? motif('heart') : m ? motif('tick') : !owned(t, i) ? motif('lock') : ''}</span>
     <b>${spotNames[i]}</b><small>${status}</small>`,
        i,
        'mini-card' + (m ? ' recorded' : '') + (!owned(t, i) ? ' unowned' : '')
      )
    })
    .join('')
  const note = journal
    ? 'The first fish to visit each spot leaves a little story here. Fish explore on their own, even with controls hidden.'
    : 'Favorites draw fish back. A little heart marks a favorite, and a check marks a story you’ve collected.'
  return `<div class="goal-summary">${title}</div><div class="card-table spots">${grid}</div>${bookNote(note)}`
}

export function spotPage(t: Tank, f: Fish, id: number, journal: boolean) {
  const k = t.keeper,
    seen = k.moments.find((m) => m.spot === id),
    record = seen ? t.roster[seen.fish] : null
  const can = location(t, id),
    decor = id - neighbors,
    act = activities[id]
  const pinned = f.profile.spot === id
  const mine = owned(t, id)
  const header = journal && record ? record : f
  const memory =
    record && seen
      ? `<div class="moment-page">
   <div>${motif('album')}Day ${seen.day} · ${places[seen.place].name}</div><p>${nameOf(record)} ${act.line}</p>
   <section class="btn-row">${journal ? btn('profile', 'Meet ' + nameOf(record), record.id, 'game-btn') : ''}${btn('moment-print', motif('post') + 'Story card', id, 'game-btn gold')}</section></div>`
      : bookNote('The first fish to visit will add a story to your journal.')
  const visit = can
    ? f.swimming
      ? btn('outing', motif('notes') + 'Watch visit', id, 'game-btn mint')
      : btn('profile', 'Move to reef', f.id, 'game-btn mint')
    : mine
      ? btn('place', 'Place it', decor, 'game-btn mint')
      : decor < shopDecorCount
        ? btn('item', motif('shop') + 'See in shop', 'decor' + decor, 'game-btn mint')
        : btn('plan', motif('pearl') + 'Workshop', decor - shopDecorCount, 'game-btn mint')
  const set = mine
    ? btn(
        'pin-spot',
        motif('heart') + (pinned ? 'Favorite' : 'Set favorite'),
        id,
        'game-btn',
        false,
        pushed(pinned)
      )
    : ''
  const help = can
    ? f.swimming
      ? 'Watch ' + nameOf(f) + ' visit this spot, or set it as their favorite.'
      : 'Bring ' + nameOf(f) + ' out of the lagoon to visit this spot.'
    : mine
      ? 'Place this decoration in your current scene before visiting.'
      : 'Add this decoration to the reef to unlock visits.'
  const actions = journal && record ? btn('go', 'My fish', 'myfish', 'game-btn mint') : visit + set
  return `<div class="spot-stage tank-tile tint-${id % 6}">${portrait(header, true)}${art(t, id)}</div>
   <div class="corner-copy"><h3>${spotNames[id]}</h3><p>${act.action} · ${nameOf(header)}</p></div>
   ${memory}
   ${journal && record ? '' : bookNote(help)}
   <div class="btn-row below">${actions}${btn('back', journal ? 'All moments' : 'All spots', '', 'game-btn')}</div>`
}
