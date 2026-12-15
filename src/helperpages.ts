import { helpers, specialAt } from './helpers.ts'
import { helperTiles, spriteNumber } from './helpart.ts'
import { routines } from './companions.ts'
import { motif } from './keepsakes.ts'
import { species } from './species.ts'
import { btn, bookNote, portrait, nameOf, pushed } from './cards.ts'
import { icon } from './icons.ts'
import type { Fish, Tank } from './tank.ts'

export function firstGuest(t: Tank, id: number) {
  const past = t.keeper.helpers.find((h) => h.id === id)?.friends
  return (t.fish.find((f) => !past?.some((row) => row.kind === f.kind)) ?? t.fish[0]).id
}

export function helperFriends(t: Tank, i: number, f: Fish) {
  const h = t.keeper.helpers.find((h) => h.id === i)
  if (!h) return ''
  const info = helpers[i],
    job = routines[i],
    past = h.friends ?? []
  const unlocked = past.length >= specialAt
  const helper = helperTiles[spriteNumber(i, h.coat, 3)].svg('team-mate')
  const reward = unlocked
    ? motif('tick') + info.coats[2] + ' unlocked'
    : Math.min(specialAt, past.length) + ' / ' + specialAt + ' species'
  const colorChoices = info.coats
    .map((c, j) =>
      btn(
        'new-coat',
        `${helperTiles[spriteNumber(i, j, 0)].svg('team-mate')}
   <span>${c}</span>${j === 2 && !unlocked ? motif('lock') : ''}`,
        j,
        'coat-sample',
        j === 2 && !unlocked,
        pushed(j === h.coat)
      )
    )
    .join('')
  const seen = past.some((r) => r.kind === f.kind)
  const names = past
    .slice()
    .reverse()
    .map((r) => {
      const g = t.roster[r.fish]
      return btn(
        'profile',
        `<span class="tank-tile tint-${r.kind % 6}">${portrait(g, true)}</span>
     <strong>${nameOf(g)}</strong><small>${species[g.kind].name}</small>
     <small>Day ${r.day} · ${r.count} ${r.count > 1 ? 'visits' : 'visit'}</small>`,
        r.fish,
        'school-candidate'
      )
    })
    .join('')
  const action = h.active
    ? btn('watch-helpers', motif('heart') + 'Watch together', '', 'game-btn gold', !f.swimming)
    : btn('helper-rest', 'Wake ' + info.name, i, 'game-btn mint')
  return `<div class="helper-talk">
   <h3>${job.title}</h3>
   <p>${job.line}</p>
   <div class="meeting-preview">
     ${btn('invite-fish', icon('ArrowLeft', 18), -1, 'game-btn', t.fish.length < 2, 'aria-label="Previous swimmer"')}
     <div class="team-slot"><div class="tank-tile tint-${i}">${helper}</div>
     <strong>${info.name}</strong><small>${info.kind}</small></div>
     ${motif('heart')}
     <div class="team-slot"><div class="tank-tile tint-${f.kind % 6}">${portrait(f)}</div>
     <strong>${nameOf(f)}</strong><small>${species[f.kind].name}</small></div>
     ${btn('invite-fish', icon('ChevronRight', 18), 1, 'game-btn', t.fish.length < 2, 'aria-label="Next swimmer"')}
   </div>
   <div class="btn-row">${action}${!seen ? '<small>New species · +3 XP</small>' : ''}</div>
   <div class="team-reward"><strong>${info.name}’s colors</strong><small>${reward}</small></div>
   <div class="helper-swatches">${colorChoices}</div>
   ${unlocked ? '' : bookNote('Meet five different species to unlock ' + info.coats[2] + '. Visits can also happen on their own.')}
   ${
     names
       ? `<div class="team-reward"><strong>First friends</strong><small>${past.length} / ${species.length} species</small></div>
    <div class="school-candidates">${names}</div>`
       : ''
   }
 </div>`
}
