import { art } from './art.ts'
import { icon } from './icons.ts'
import { motif } from './keepsakes.ts'
import { btn, portrait, pushed, safe } from './cards.ts'
import { toysAt } from './toyart.ts'
import { cuttings } from './seaart.ts'
import { dishes } from './tea.ts'
import { deskArt } from './deskart.ts'
import { moonMark } from './dreamart.ts'
import { partyHats } from './partyart.ts'
import { glowArt } from './auras.ts'
import { fieldArt } from './fieldart.ts'
import { helperTiles } from './helpart.ts'
import { friendArt } from './trinkets.ts'
import { stardust } from './starart.ts'
import { rosettes } from './rosettes.ts'
import { reefIdeas } from './ideas.ts'
import { pierW, pierH } from './pier.ts'
import { vessels } from './journey.ts'
import { places } from './scenery.ts'
import { lunarIcon } from './moonart.ts'
import type { Tank } from './tank.ts'

const flags: Record<string, string[]> = {
  Play: ['requests'],
  Family: ['nursery', 'fair', 'stars'],
  Grow: ['habitats', 'tanks', 'progress', 'garden', 'guests'],
  Explore: ['atlas'],
  Watch: []
}
export const shelves = Object.keys(flags)
type Place = [id: string, label: string, picture: string, key?: string]
function shortcuts(t: Tank, group: string): Place[] {
  const f = t.roster.find((f) => f.profile.favorite) ?? t.roster[0]
  const desk = (n: number) => deskArt(n, f).svg()
  const star = (n: number) => stardust[n].svg()
  switch (group) {
    case 'Family':
      return [
        ['nursery', 'Nursery', motif(t.keeper.newborn === null ? 'egg' : 'crack'), 'N'],
        ['dreams', 'Dream fish', moonMark],
        ['family', 'Family tree', motif('family')],
        ['index', 'Trait index', motif('dna')],
        ['glows', 'Glows', glowArt[5].svg()],
        ['stars', 'Constellations', star(7)],
        ['fair', 'Reef show', rosettes[1].svg()],
        ['schools', 'My schools', desk(0), 'L']
      ]
    case 'Grow':
      return [
        t.keeper.journey
          ? ['tanks', 'My tanks', motif('bowl'), 'K']
          : ['!ecosystem', 'Ecosystem', motif('bowl')],
        ['garden', 'Coral garden', fieldArt[1].svg(), 'G'],
        ['meadow', 'Sea garden', cuttings[3].svg()],
        t.keeper.life?.single
          ? ['habitats', 'Habitats', motif('sprig'), 'E']
          : ['helpers', 'Reef helpers', helperTiles[0].svg()],
        ['workshop', 'Workshop', motif('pearl')],
        ['progress', 'Keeper goals', motif('level'), 'P'],
        ['parcels', 'Pearl post', motif('post')],
        ['guests', 'Guests', friendArt[2].svg()]
      ]
    case 'Explore':
      return [
        ['atlas', 'Reef map', desk(9), 'D'],
        ['scenes', 'Scenes', desk(7)],
        ['seasons', 'Seasons', glowArt[1].svg()],
        ['tides', 'Moon & tides', lunarIcon(5)],
        ['wildlife', 'Open water', star(14)],
        ['field', 'Field notes', motif('pen')],
        ['!weather', 'Weather', art('weather')],
        ['!light', 'Lighting', art('sun')]
      ]
    case 'Watch':
      return [
        ['@room', 'Sunroom', star(12), 'W'],
        ['!desk', 'Desk display', desk(4)],
        ['!studio', 'Tour & music', art('light')],
        ['parade', 'School parade', star(4), 'X'],
        ['tunes', 'Fish songs', motif('notes')],
        ['booth', 'Photo booth', desk(0)],
        ['route', 'Scene rotation', star(10), 'V'],
        ['shelf', 'My aquariums', desk(8), 'A']
      ]
    default:
      return [
        ['myfish', 'My fish', portrait(f), 'B'],
        ['toys', 'Toy box', toysAt[1].tile.svg(), 'Y'],
        ['cafe', 'Reef café', dishes[5].svg()],
        ['shop', 'Shell shop', motif('shop'), 'S'],
        ['party', 'Fish party', partyHats[0].svg()],
        ['requests', 'Requests', motif('quilt'), 'Q'],
        ['buddies', 'Swim buddies', motif('heart')],
        ['scrapbook', 'Scrapbook', motif('album')]
      ]
  }
}
function action(id: string, html: string, css: string, act = 'jump', extra = '') {
  if (id[0] === '!')
    return `<button type="button" data-open="${id.slice(1)}" class="${css}" data-return-menu ${extra}>${html}</button>`
  if (id === '@room')
    return `<button type="button" data-do="visit-room" class="${css}" ${extra}>${html}</button>`
  return btn(act, html, id, css, false, extra)
}
export function reefMenu(t: Tank, tab: string, num: number) {
  const { ideas, dots } = reefIdeas(t)
  const n = num % ideas.length
  const idea = ideas[n]
  const picker = shelves
    .map((group) => {
      const available = flags[group].some((id) => dots.has(id))
      const hint = available ? ' aria-label="' + group + ' · Ready"' : ''
      return btn(
        'shelf-group',
        group,
        group,
        available ? 'tab activity' : 'tab',
        false,
        pushed(group === tab) + hint
      )
    })
    .join('')
  const cards = shortcuts(t, tab)
    .map(([id, text, pic, key], i) => {
      const badge = dots.has(id) ? '<span class="harbor-dot"><span class="reader"> · Ready</span></span>' : ''
      const keycap = key ? `<span aria-hidden="true" class="harbor-key">${key}</span>` : ''
      return action(
        id,
        `<span class="harbor-ill">${pic}</span><span class="harbor-label">${text}${badge}</span>${keycap}`,
        'harbor-link berth-' + i,
        'jump',
        key ? `aria-keyshortcuts="${key}"` : ''
      )
    })
    .join('')
  return `<div class="harbor">
   <div class="jetty">
     <canvas class="pier-scene" width="${pierW}" height="${pierH}" aria-hidden="true"></canvas>
     <div class="captain">
       <h3>Captain Coral <span>${t.keeper.journey && !t.keeper.place ? vessels[t.keeper.journey.current].name : places[t.keeper.place].name}</span></h3>
       <p aria-live="polite">${safe(idea.text)}</p>
       <div class="captain-choice">
        ${action(idea.id, idea.label + icon('ChevronRight', 13), 'game-btn gold try-idea', idea.act)}
        ${btn('suggest', 'Next idea', '', 'game-btn next-idea')}
       </div>
     </div>
   </div>
   <div class="book-tabs">${picker}</div>
   <div class="harbor-hall">${cards}</div>
 </div>`
}
export function reefTools() {
  return (
    btn(
      'go',
      icon('Focus', 18) + '<span>Find</span>',
      'find',
      'balance family-jump',
      false,
      'aria-label="Find in reef" aria-keyshortcuts="/"'
    ) +
    action(
      'handbook',
      motif('album') + '<span>Guide</span>',
      'balance family-jump',
      'jump',
      'aria-label="Keeper handbook" aria-keyshortcuts="I"'
    ) +
    action('!settings', icon('Settings', 23), 'book-x', 'jump', 'aria-label="Settings"')
  )
}
