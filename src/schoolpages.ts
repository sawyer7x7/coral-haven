import { paradeModes, paradeTurns, nextTurn, groupSizes, turnLengths } from './parade.ts'
import { btn, nameOf, portrait, pushed, bookNote, safe, clock } from './cards.ts'
import { motif } from './keepsakes.ts'
import { maxSchools, matchesSchool, presets, selection } from './schools.ts'
import type { Draft, School, Group } from './schools.ts'
import { searchFish } from './album.ts'
import { maxSwimmers, nameLimit } from './genetics.ts'
import { places } from './scenery.ts'
import { icon } from './icons.ts'
import type { Tank } from './tank.ts'

function preview(t: Tank, g: Group) {
  const scene = g.place ?? t.keeper.place
  const line = g.members
    .slice(0, 5)
    .map((i) => portrait(t.roster[i]))
    .join('')
  const extra = g.members.length > 5 ? '<b>+' + (g.members.length - 5) + '</b>' : ''
  return `<span class="school-picture tank-tile tint-${scene}" aria-hidden="true">${line}${extra}</span>`
}
function saved(t: Tank, g: School, id: number) {
  const current = matchesSchool(t, g)
  const show = btn('show-school', current ? motif('tick') + 'Here' : 'Show', id, 'game-btn mint', current)
  return `<div class="group-tile">${preview(t, g)}
 <div><strong>${safe(g.name)}</strong><small>${g.members.length} fish · ${g.place === null ? 'Any scene' : places[g.place].name}</small></div>
 <div class="btn-row">${btn('edit-school', 'Edit', id, 'game-btn')}${show}</div></div>`
}

export function schools(t: Tank) {
  const s = t.keeper.schools,
    groups = s.groups,
    last = s.previous
  const r = t.keeper.parade
  const link = btn(
    'go',
    motif('spark') + (r.home ? 'Parade on' : 'Parade'),
    'parade',
    'game-btn ' + (r.home ? 'gold' : '')
  )
  const previous =
    !r.home && last && !matchesSchool(t, last)
      ? btn(
          'show-school',
          icon('ArrowLeft', 15) + 'Previous · ' + last.members.length + ' fish',
          -1,
          'game-btn'
        )
      : ''
  const next = groups.length < maxSchools ? 'New school' : 'Choose fish'
  const layout = groups.length
    ? `<div class="group-list">${groups.map((g, i) => saved(t, g, i)).join('')}</div>`
    : `<div class="groups-blank">${preview(t, { members: t.fish.map((f) => f.id), place: null })}
   <h3>Save your first school</h3>
   <p>Choose who swims together. Switch between groups whenever you like. Everyone else rests in the lagoon.</p></div>`
  return `<div class="goal-summary"><span>${t.fish.length} in reef · ${t.roster.length - t.fish.length} in lagoon</span><span>${groups.length} / ${maxSchools} saved</span></div>
 <div class="btn-row school-actions">${btn('edit-school', motif('album') + next, groups.length, 'game-btn mint')}${previous}
    ${link}${btn('close', 'See reef', '', 'game-btn gold')}</div>
 ${layout}
 <div class="school-policy">
 <strong>New arrivals</strong>
 <div class="book-tabs">${btn('join-school', 'Reef first', 1, 'tab', false, pushed(s.join))}${btn('join-school', 'Lagoon', 0, 'tab', false, pushed(!s.join))}</div>
 <p>${s.join ? 'Adoptions, hatchlings and wild fish join the reef while there’s room.' : 'New fish will wait in the lagoon, including hatchlings. They still grow up there.'}</p></div>
 ${groups.length === maxSchools ? bookNote('All school slots are in use. Edit a school or show a temporary group.') : ''}`
}

export function schoolResults(t: Tank, g: Draft, v: { query: string; offset: number; group: string }) {
  const selected = new Set(g.members)
  const check = searchFish(v.query.toLowerCase().trim())
  const chosen = v.group === 'Chosen'
  const fish = t.roster.filter((f) => (!chosen || selected.has(f.id)) && check(f))
  if (!fish.length)
    return `<div class="empty">${motif('sprig')}<p>${v.query ? 'No matches. Try a name, species or trait.' : 'Choose some swimmers first.'}</p>
   ${btn(v.query ? 'clear' : 'picked-only', v.query ? 'Clear search' : 'See all', '', 'game-btn')}</div>`
  const perPage = 16
  const last = Math.floor((fish.length - 1) / perPage)
  v.offset = Math.min(v.offset, last)
  const pager =
    last > 0
      ? `<div class="pager">${btn('slide', icon('ArrowLeft', 15) + 'Prev', -1, 'game-btn', !v.offset)}
  <span>${v.offset + 1} / ${last + 1}</span>${btn('slide', 'Next' + icon('ChevronRight', 16), 1, 'game-btn', v.offset === last)}</div>`
      : ''
  const rows = fish
    .slice(v.offset * perPage, v.offset * perPage + perPage)
    .map((f) => {
      const active = selected.has(f.id)
      const label = active ? motif('tick') : f.profile.favorite ? motif('heart') : ''
      return btn(
        'pick-swimmer',
        `<span class="tank-tile tint-${f.kind % 6}">${portrait(f)}${label}</span><strong>${nameOf(f)}</strong>
      <small>${f.swimming ? 'Reef' : 'Lagoon'} · Gen ${f.profile.generation}</small>`,
        f.id,
        'school-candidate',
        !active && g.members.length >= maxSwimmers,
        pushed(active)
      )
    })
    .join('')
  return pager + `<div class="school-candidates">${rows}</div>` + pager
}

export function memberCount(g: Draft) {
  return g.members.length + ' / ' + maxSwimmers
}
export function editSchool(t: Tank, g: Draft, v: { query: string; offset: number; group: string }) {
  const groups = t.keeper.schools.groups,
    old = groups[g.index]
  const full = g.index >= maxSchools
  if (g.remove && old)
    return `<div class="groups-blank">${preview(t, old)}
   <h3>Remove ${safe(old.name)}?</h3><p>Only this saved group will disappear. All ${old.members.length} fish stay in your album.</p>
   <div class="btn-row below">${btn('remove-school', 'Keep school', '', 'game-btn')}${btn('confirm-school', 'Remove group', '', 'game-btn pink')}</div></div>`
  const label = full
    ? ''
    : `<label class="school-name"><span>School name</span>
    <input type="text" id="school-name" aria-label="School name" autocomplete="off" maxlength="${nameLimit}" value="${safe(g.name)}"></label>`
  const button =
    t.keeper.places.length > 1
      ? btn(
          'school-scene',
          motif('spark') + (g.place === null ? 'Any scene' : places[g.place].name) + icon('ChevronRight', 15),
          '',
          'game-btn'
        )
      : ''
  const apply = btn(
    'show-draft',
    full ? 'Show' : 'Show once',
    '',
    'game-btn gold',
    !g.members.length || matchesSchool(t, g)
  )
  const save = full ? '' : btn('save-school', 'Save', '', 'game-btn mint', !g.members.length)
  return `<div class="group-tools"><b aria-live="polite">${memberCount(g)}</b>${apply}${save}</div>
    <div class="group-edit">${label}${button}</div>
    <div class="pick-presets">${presets.map((id) => btn('school-preset', id, id, 'filter', id !== 'Clear' && !selection(t, id).length)).join('')}</div>
    <div class="group-search">
      <input type="search" autocomplete="off" id="search-fish" placeholder="Find a fish" aria-label="Search by name, species or trait" maxlength="40" value="${safe(v.query)}">
      ${btn('picked-only', 'Selected only', '', 'game-btn', false, pushed(v.group === 'Chosen'))}
    </div><div id="fish-results">${schoolResults(t, g, v)}</div>
    ${bookNote('Pick up to ' + maxSwimmers + ' swimmers. Save keeps the group in your album. Show changes the reef right away.')}
    ${old ? '<div class="btn-row below">' + btn('remove-school', 'Remove group', '', 'game-btn pink') + '</div>' : ''}`
}

export function paradePage(t: Tank) {
  const k = t.keeper,
    r = k.parade,
    active = !!r.home
  const turns = paradeTurns(t),
    next = nextTurn(t, turns),
    g = turns[next]
  const mode = r.mode,
    custom = mode === 'Schools',
    saved = k.schools.groups
  const labels = { Everyone: 'Everyone', Families: 'Families', Schools: 'Saved' }
  const modes = paradeModes
    .map((key) => btn('parade-mode', labels[key], key, 'tab', active && key !== mode, pushed(key === mode)))
    .join('')
  const interval = turnLengths
    .map((n) => btn('parade-timer', n / 60 + 'm', n, 'tab', false, pushed(n === r.interval)))
    .join('')
  const size =
    mode !== 'Everyone' || active
      ? ''
      : `<div class="parade-row"><strong>Up to</strong><div class="book-tabs">${groupSizes
          .map((n) => btn('parade-size', '' + n, n, 'tab', false, pushed(n === r.limit)))
          .join('')}</div></div>`
  const details = active
    ? ''
    : custom
      ? 'Select the schools to show in turn. Their own scenes take priority over scene rotation.'
      : mode === 'Families'
        ? 'Swim with both parents and their little ones. The newest family goes first.'
        : 'Even fish in the lagoon get a turn. The reef keeps a place for every new arrival.'
  const upcoming = g
    ? `<div class="parade-card">
   ${preview(t, g)}<div><small>${active ? 'Next in ' + clock(Math.ceil(r.interval - r.elapsed)) : 'First up'} · ${turns.length} turns</small>
   <strong>${safe(g.name)}</strong><span>${g.members.length} fish · ${g.place !== null ? places[g.place].name : 'Any scene'}</span></div></div>`
    : `<div class="parade-empty">${motif('album')}<p>${custom ? (!saved.length ? 'Save a school to choose its fish and scene.' : 'Pick at least one school different from the current group.') : mode === 'Families' ? 'Hatch a baby to start a new family.' : 'Choose a smaller group so everyone gets a turn.'}</p></div>`
  const start = btn('parade-start', motif('spark') + 'Start parade', '', 'game-btn gold', !g)
  const play = btn('watch-route', motif('spark') + 'Watch', '', 'game-btn gold')
  const skip = btn('parade-next', 'Next school', '', 'game-btn mint', !g)
  const goBack = btn('parade-end', 'Return home', 'restore', 'game-btn')
  const keep = btn('parade-end', 'Keep this group', 'keep', 'game-btn')
  const change = btn('go', motif('album') + 'My schools', 'schools', 'game-btn')
  const checks =
    custom && !active
      ? saved
          .map((row, index) => {
            const chosen = !r.omit.includes(index)
            return btn(
              'parade-check',
              preview(t, row) +
                `<span><strong>${safe(row.name)}</strong><small>${row.members.length} fish · ${row.place === null ? 'Any scene' : places[row.place].name}</small></span>
    ${chosen ? motif('tick') : '<i></i>'}`,
              index,
              'group-tile',
              false,
              pushed(chosen)
            )
          })
          .join('')
      : ''
  return `<div class="parade">
   <div class="book-tabs">${modes}</div>
   ${details ? '<p>' + details + '</p>' : ''}
   ${upcoming}${size}
   <div class="parade-row"><strong>Each turn</strong><div class="book-tabs">${interval}</div></div>
   <div class="btn-row">${active ? play + skip : start + (custom ? change : '')}</div>
   ${
     active
       ? `<div class="school-policy">
     <strong>Back to ${r.home!.members.length} fish · ${places[r.home!.place!].name}</strong>
     <p>Pause here as long as you like. Press X while watching to skip ahead.</p>
     <div class="btn-row">${goBack}${keep}</div></div>`
       : checks
         ? '<div class="group-list">' + checks + '</div>'
         : ''
   }
   ${bookNote(active ? 'Return home ends the parade and restores your original reef. Keep this group leaves it under Previous in My schools.' : 'Plays with controls hidden or a display window open. End the parade here to bring your original group and scenery back.')}
 </div>`
}
