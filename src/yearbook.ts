import { btn, pushed } from './cards.ts'
import { postcard } from './landscape.ts'
import { calendars, mill, seasons } from './seasons.ts'
import type { Tank } from './tank.ts'

const highlights = [
  'Pink blossoms ride the current. Fresh plankton brings a little more food.',
  'Green hills frame the river. The water warms and algae grow faster.',
  'Leaves tumble over the bridge. A second plankton bloom feeds the reef.',
  'Snow falls along the shore. Cooler water holds a little more oxygen.'
]
const setting = ['Reef year', 'Northern', 'Southern']

export function yearbook(t: Tank) {
  const e = t.eco,
    k = t.keeper
  const pick = e.prefs.season,
    now = e.season
  const held = seasons[now] === pick
  const owns = k.places.includes(mill)
  const cycle = pick === 'Reef'
  const status = held
    ? 'Season held'
    : cycle
      ? 'Day ' + (((e.day - 1) % 8) + 1) + ' of 8' + (e.prefs.clock === 'Fixed' ? ' · Clock held' : '')
      : setting[calendars.indexOf(pick)] + ' hemisphere'
  const follow = calendars
    .slice(0, 3)
    .map((name, i) => btn('calendar', setting[i], name, 'game-btn', false, pushed(name === pick)))
    .join('')
  const pin = seasons
    .map((name, i) =>
      btn(
        'calendar',
        postcard(mill + i) + '<span>' + name + '</span>',
        name,
        'merch',
        false,
        pushed(pick === name)
      )
    )
    .join('')
  return `<div class="season-open">
    <figure class="shore-card"><div>${postcard(mill + now)}</div><figcaption><span>Clover mill</span><span>${seasons[now]}</span></figcaption></figure>
    <div class="month-text"><h3>${seasons[now]}</h3><b>${status}</b><p>${highlights[now]}</p></div>
 </div>
 <div class="season-settings">
   <h4>Follow a calendar</h4>
   <div class="year-options">${follow}</div>
   <p>Each reef season lasts two reef days. Northern and Southern follow your computer’s calendar.</p>
   <h4>Hold a season</h4>
   <div class="season-samples">${pin}</div>
   <p>Watch the view change outside the Sunroom or visit Clover mill in the shop.</p>
 </div>
 <div class="btn-row year-actions">
    ${cycle && e.prefs.clock === 'Fixed' ? btn('year-cycle', 'Start day cycle', '', 'game-btn pink') : ''}
    ${btn('item', owns ? 'Visit Clover mill' : 'Preview Clover mill', 'scene' + mill, 'game-btn mint')}
    ${btn('go', 'Moon & tides', 'tides', 'game-btn')}
 </div>`
}
