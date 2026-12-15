import { firstHome } from './aquascape.ts'
import { aquariumNames, sampleIndex, pondIndex } from './aquariums.ts'
import type { Aquariums, AquariumEntry } from './aquariums.ts'
import { btn, cost, fishArt, safe } from './cards.ts'
import { levels } from './catalog.ts'
import { nameLimit } from './genetics.ts'
import { motif } from './keepsakes.ts'
import { seasonAt, seasonMap } from './seasons.ts'
import { postcard } from './landscape.ts'
import { icon } from './icons.ts'
import type { Save, Legacy } from './saves.ts'

function swimmers(data: Legacy | Save) {
  if (data.version === 1) return ''
  const chosen = data.active
    .map((id) => data.residents[id])
    .sort((a, b) => {
      const score = (r: typeof a) =>
        10 * Number(r.profile.favorite) +
        4 * Number(r.profile.genes.glow[0] > 0) +
        2 * Number(r.profile.hat >= 0)
      return score(b) - score(a)
    })
  const displayed = new Set<number>()
  const names = []
  for (const r of chosen) {
    if (displayed.has(r.kind) && !data.keeper.journey) continue
    names.push(fishArt(r.kind, r.profile.genes, r.profile.hat))
    displayed.add(r.kind)
    if (names.length === 3) break
  }
  return names.join('')
}
function empty(id: number) {
  return `<article class="shelf-space free">
   <h3>${motif(id === 1 ? 'shell' : 'sprig')}${aquariumNames[id]}</h3>
   <p>Plant a tank and pick one fish</p>
   <div class="slot-buttons">
   ${btn('slot-fresh', 'Start fresh', id, 'game-btn mint', false, 'aria-label="Start fresh in ' + aquariumNames[id] + '"')}
   ${btn('slot-copy', 'Copy current', id, 'game-btn', false, 'aria-label="Copy current reef into ' + aquariumNames[id] + '"')}
   </div></article>`
}
function card(entry: AquariumEntry, editing: boolean) {
  const { id, current, data, sample, temporary } = entry
  if (entry.broken)
    return `<article class="shelf-space free"><h3>Aquarium ${id + 1}</h3><p>Couldn’t read this reef. Your data is still here.</p></article>`
  if (!data) return empty(id)
  const saved = data.version === 2
  const place = saved ? (data.keeper.place ?? 0) : 0
  const painting =
    saved && data.keeper.journey && !place
      ? firstHome + data.keeper.journey.current
      : seasonMap(place, seasonAt(data.ecology.prefs.season ?? 'Reef', data.ecology.day))
  const xp = saved ? data.keeper.xp : 0
  const name = safe(saved && data.aquarium ? data.aquarium : aquariumNames[id])
  const selecting = current && editing
  const title = selecting
    ? `<div class="edit-name"><input id="new-name" maxlength="${nameLimit}" aria-label="Aquarium name" value="${name}" autocomplete="off">
   ${btn('save-name', 'Save', '', 'game-btn mint') + btn('edit', icon('X', 14), '', 'small-sq', false, 'aria-label="Cancel rename"')}</div>`
    : `<h3>${name}</h3>`
  const balance = saved ? cost(data.keeper.shells) : ''
  const label = current
    ? 'Here now'
    : sample
      ? 'Ready to play'
      : temporary
        ? 'This session'
        : 'Day ' + data.ecology.day
  return `<article class="shelf-space${current ? ' playing-now' : ''}${sample ? ' lantern' : ''}">
   <div class="glass-mini">${postcard(painting)}${swimmers(data)}
     <span class="reef-tab">${label}</span>
   </div>
   ${title}
   <p>Lv. ${levels.filter(([bar]) => bar <= xp).length} · ${data.residents.length} fish ${balance}</p>
   <div class="slot-buttons">
     ${
       current
         ? selecting
           ? ''
           : btn('edit', 'Rename', '', 'game-btn') + btn('close', 'Resume', '', 'game-btn mint')
         : btn(
             sample ? 'slot-sample' : 'slot-open',
             sample ? motif('spark') + (id === pondIndex ? 'Visit pond' : 'Visit night reef') : 'Open aquarium',
             id,
             'game-btn ' + (sample ? 'gold' : 'mint'),
             false,
             'aria-label="Open ' + name + '"'
           )
     }
   </div>
 </article>`
}
export function shelf(files: Aquariums, editing: boolean) {
  const entries = files.entries()
  const order = [0, sampleIndex, pondIndex, 1, 2, 5]
  const notice = files.conflict
    ? files.status
    : entries.some((e) => e.temporary)
      ? 'Some reefs are saved for this session only. Download a backup of each before closing.'
      : 'Each aquarium has its own family tree, wallet and settings. Growing aquariums can earn while you’re away.'
  return `<section class="shelf">${order.map((id) => card(entries[id], editing)).join('')}</section>
 <div class="shelf-info"><p>${notice}</p>
 <button type="button" class="game-btn" data-open="files">${motif('bag')}Save & photos</button></div>`
}
