import { gentle } from './lakeside.ts'
import { catButtons } from './kitten.ts'
import { desktopEdition } from './installation.ts'
import { safe } from './cards.ts'
import { stoneArt } from './stoneart.ts'
import { pumpModes, stoneNames } from './air.ts'
import { miniApi } from './floating.ts'
import { icon } from './icons.ts'
import type { IconName } from './icons.ts'
import { art } from './art.ts'
import { clockText, weatherIcon } from './chrome.ts'
import { skies, initialGrowth, tracks, type Tune } from './ecology.ts'
import { titles } from './scores.ts'
import type { Ecology } from './ecology.ts'
import { species } from './species.ts'
import { anatomy } from './anatomy.ts'
import { motif } from './keepsakes.ts'
import type { ReefFiles } from './files.ts'
import type { Tank } from './tank.ts'

export type Panel =
  | 'light'
  | 'bubble'
  | 'weather'
  | 'ecosystem'
  | 'settings'
  | 'guide'
  | 'help'
  | 'files'
  | 'studio'
  | 'desk'

const tab = (action: string, value: string, label: string, inside = '') =>
  `<button type="button" data-choice="${action}" data-value="${value}" aria-pressed="false">${inside}<span>${label}</span></button>`
const option = (key: string, label: string, description = '') =>
  `<button type="button" data-do="${key}" class="switch-row" role="switch" aria-checked="false"><span>${label}${description ? `<small>${description}</small>` : ''}</span><i></i></button>`
const tiny = (key: string, image: IconName, label: string) =>
  `<button type="button" class="tiny" data-do="${key}" aria-label="${label}">${icon(image, 18)}</button>`
const row = (key: string, label: string, unit: string, pic: IconName) =>
  `<div class="stat">${icon(pic, 17)}<span>${label}</span><b><span data-live="${key}"></span>${unit}</b></div>`
const segment = (key: string, labels: string[][]) =>
  `<div class="segments">${labels.map(([value, text]) => tab(key, value, text || value)).join('')}</div>`
const range = (id: string, label: string, max: number, value: number) =>
  `<input id="${id}" aria-label="${label}" type="range" min="0" max="${max}" value="${value}">`
const navigation = (target: string, title: string, image: IconName) =>
  `<button class="wide" type="button" data-open="${target}">${icon(image, 19)}<span>${title}</span>${icon('ChevronRight', 15)}</button>`

function header(title: string, before = '', back = '', after = '') {
  return `<div class="panel-head">${back ? `<button class="tiny" data-open="${back}" aria-label="Back">${icon('ArrowLeft', 18)}</button>` : before}
    <h2 id="panel-title">${title}</h2>${after}${tiny('close', 'X', 'Close panel')}</div>`
}
export function thumbnail(kind: number) {
  return anatomy[kind].normal.svg('specimen')
}

function lighting(e: Ecology) {
  const presets = [
    ['6.25', 'Dawn', 'Sunrise'],
    ['12', 'Day', 'Sun'],
    ['17.85', 'Dusk', 'Sunset'],
    ['22', 'Night', 'Moon']
  ]
  return (
    header('Lighting', art('light')) +
    `<div class="panel-body">
    <div class="section-line"><span>Time of day</span><strong class="now">${clockText(e.hour)}</strong></div>
    ${range('time', 'Time of day', 1439, Math.floor(e.hour * 60))}
    <div class="tiles">
      ${presets.map(([value, title, image]) => tab('hour', value, title, icon(image as IconName, 25))).join('')}
    </div>
    <div class="section-title">Clock mode</div>
    ${segment('clock', [['Cycle'], ['Fixed'], ['Local', 'Local time']])}
    <div id="duration">
      <div class="section-title">Length of one day</div>
      ${segment('duration', [
        ['2', '2 min'],
        ['30', '30 min'],
        ['120', '2 hr']
      ])}
    </div>
    <p class="note" data-live="clockNote"></p>
    ${navigation('tides', 'Moon & tides', 'Moon')}
    ${navigation('seasons', 'Seasons', 'Leaf')}
  </div>`
  )
}

function weather(t: Tank) {
  if (t.keeper.life?.single) {
    const advanced = !gentle(t) || t.keeper.tier > 0
    return (
      header('Lake weather', art('weather')) +
      `<div class="panel-body">
    <div data-forecast=""></div>
    ${t.roster.length > 1 ? navigation('nursery', 'Nursery', 'Fish') : ''}
    ${navigation('light', 'Light & time of day', 'Sun')}
    ${advanced ? navigation('tides', 'Moon & tides', 'Moon') + navigation('seasons', 'Seasons', 'Leaf') + navigation('bubble', 'Bubble stone', 'Bubbles') + navigation('wildlife', 'Open water wildlife', 'Waves') : ''}
    <div class="rule"></div>
    ${row('surface', 'Water surface', '', 'Waves')}
    ${advanced ? row('current', 'Current', ' cm/s', 'Wind') : ''}
    ${row('temp', 'Temperature', '°C', 'Thermometer')}
    ${option('reduce', 'Disable lightning', 'Keep storm lighting steady.')}
    </div>`
    )
  }
  return (
    header('Weather', art('weather')) +
    `<div class="panel-body">
    <div class="tiles">
      ${skies.map((v) => tab('weather', v, v, icon(weatherIcon[v], 26))).join('')}
    </div>
    ${option('auto-weather', 'Automatic weather', 'Conditions change every few minutes.')}
    ${navigation('tides', 'Moon & tides', 'Moon')}
    ${navigation('seasons', 'Seasons', 'Leaf')}
    ${navigation('bubble', 'Bubble stone', 'Bubbles')}
    ${navigation('wildlife', 'Open water wildlife', 'Waves')}
    <div class="rule"></div>
    ${row('surface', 'Water surface', '', 'Waves')}
    ${row('current', 'Current', ' cm/s', 'Wind')}
    ${row('temp', 'Temperature', '°C', 'Thermometer')}
    <div class="rule"></div>
    ${option('reduce', 'Disable lightning', 'Keep storm lighting steady.')}
  </div>`
  )
}
function bubbler(e: Ecology) {
  return (
    header('Bubble stone', '', 'weather') +
    `<div class="panel-body">
    <div class="tiles">
      ${stoneArt.map((art, i) => tab('stone', String(i), stoneNames[i], art.svg('charm', 52))).join('')}
    </div>
    <div class="section-title">Air pump</div>
    ${segment(
      'pump',
      pumpModes.map((m) => [m])
    )}
    <div class="section-line"><span>Position</span><strong data-live="nozzle"></strong></div>
    <input id="nozzle" aria-label="Position from left" type="range" min="8" max="92" value="${e.prefs.nozzle}">
    ${row('lift', 'Upward flow', ' cm/s', 'Wind')}
    ${row('o2', 'Dissolved oxygen', ' mg/L', 'Bubbles')}
    <p class="note" data-live="bubbleNote"></p>
    <button type="button" class="primary wide" data-do="burst">${icon('Bubbles', 19)}<span>Bubble burst</span></button>
  </div>`
  )
}
function ecosystem(tank: Tank) {
  return (
    header('Ecosystem', art('life')) +
    `<div class="panel-body">
    <div class="status-strip">
      <div><strong data-live="fish"></strong>Fish</div>
      <div><strong data-live="kinds"></strong>Species</div>
      <div><strong data-live="corals"></strong>Colonies</div>
    </div>
    ${row('clarity', 'Water clarity', '%', 'Droplets')}
    ${row('o2', 'Dissolved oxygen', ' mg/L', 'Bubbles')}
    ${row('algae', 'Algae cover', '%', 'Leaf')}
    ${row('plankton', 'Plankton', '%', 'Waves')}
    ${row('energy', 'Fish fullness', '%', 'Fish')}
    ${row('growth', 'Coral maturity', '%', 'Sprout')}
    <p class="note" data-live="advice"></p>
    ${navigation('history', 'Reef history', 'Waves')}
    ${navigation('guide', 'Fish guide', 'Fish')}
    ${navigation('garden', 'Coral garden', 'Sprout')}
    ${navigation('meadow', 'Sea garden', 'Leaf')}
    ${navigation('progress', 'Keeper journal', 'Sprout')}
    <button type="button" data-do="plant" class="wide" ${tank.eco.colonies.length >= initialGrowth.length + 3 ? 'disabled' : ''}>
      ${icon('Sprout', 19)}<span>${tank.eco.colonies.length >= initialGrowth.length + 3 ? 'All coral sites planted' : 'Plant a coral'}</span>
      <span class="dim">${tank.eco.colonies.length - initialGrowth.length} / 3</span>
    </button>
  </div>`
  )
}
function guide(tank: Tank) {
  return (
    header(
      'Fish guide',
      '',
      'ecosystem',
      '<button type="button" class="tiny field-tab" data-open="field">Field notes</button>'
    ) +
    `<div class="panel-body guide">
    <p class="note">${new Set(tank.roster.map((f) => f.kind)).size} / ${species.length} species collected · Choose a fish to visit.</p>
    ${species
      .map(
        (s, i) => `<button class="species" data-fish="${i}" type="button">
      ${thumbnail(i)}<span>${s.name}</span><b>×${tank.fish.filter((f) => f.kind === i).length}</b>${icon('ChevronRight', 16)}
    </button>`
      )
      .join('')}
  </div>`
  )
}
function settings(e: Ecology, files: ReefFiles, lake: boolean) {
  return (
    header('Settings', icon('Settings', 23)) +
    `<div class="panel-body">
    ${lake ? option('guided', 'Simple menus', 'Introduce activities as the aquarium grows. Turn off to see all tools.') : ''}
    <button class="wide" type="button" data-open="find" aria-keyshortcuts="/">${icon('Focus', 18)}<span>Find in reef</span><kbd>/</kbd></button>
    <div class="section-line"><span>Camera</span><div class="magnify">${tiny('out', 'Minus', 'Zoom out')}<button type="button" data-do="reset" aria-label="Reset view"></button>${tiny('in', 'Plus', 'Zoom in')}</div></div>
    <div class="section-title">Graphics</div>
    ${segment('quality', [
      ['Auto', 'Classic'],
      ['High', 'Sharp'],
      ['Eco', 'Eco']
    ])}
    <p class="note" data-live="qualityNote"></p>
    <div class="rule"></div>
    <div class="volume-row">${tiny('sound', 'VolumeX', 'Sound')}${range('volume', 'Master volume', 100, Math.round(e.prefs.volume * 100))}<b data-live="volume"></b></div>
    <button class="wide primary" type="button" data-do="display-screen">${icon('Maximize', 18)}<span data-live="screen">Open display window</span></button>
    <button class="wide" type="button" data-do="display-tanks" hidden>${icon('Waves', 18)}<span>All tanks on second screen</span><kbd>E</kbd></button>
    ${miniApi() ? '<button class="wide" type="button" data-do="float-screen">' + icon('Focus', 18) + '<span>Float above other windows</span></button>' : ''}
    <button class="wide" type="button" data-do="close-screen" hidden>${icon('X', 17)}<span>Close display window</span></button>
    ${
      desktopEdition()
        ? `<button class="wide" type="button" data-do="install-app" hidden>${icon('Fish', 18)}<span>Install Coral Haven</span></button>
    <p id="desktop-status" class="note" role="status"></p>`
        : ''
    }
    ${navigation('desk', 'Room, clock & sleep timer', 'Moon')}
    ${navigation('studio', 'Camera tour & music', 'Focus')}
    ${option('hide', 'Auto-hide controls', 'Move the pointer to bring controls back. Full screen always hides them while idle.')}
    ${navigator.wakeLock ? option('awake', 'Keep screen awake', 'Only during full screen in this session.') : ''}
    ${option('scanlines', 'Scanlines', 'A subtle CRT display effect.')}
    ${navigation('shelf', 'My aquariums', 'Waves')}
    ${navigation('files', 'Save & photos', 'Fish')}
    ${document.body.dataset.storage !== 'saved' ? '<p class="note" role="status">' + files.status + '</p>' : ''}
    ${navigation('handbook', 'Keeper handbook', 'CircleHelp')}
    ${navigation('help', 'Controls & shortcuts', 'CircleHelp')}
  </div>`
  )
}
function desk() {
  return (
    header('Desk display', '', 'settings') +
    `<div class="panel-body">
    ${option('sunroom', 'Sunroom · W', 'Show the desk when the controls hide and in the display window.')}
    <div class="cat-options">${catButtons()}</div>
    <p class="note">Pick a cat, then hide controls. Tap the cat to wake it. Tap the desk to return.</p>
    ${navigation('windows', 'Sunroom views · U', 'Sun')}
    ${navigation('treasures', 'Desk treasures', 'Fish')}
    <div class="section-title">Local clock <b id="desk-preview"></b></div>
    ${segment('desk', [['Off'], ['12h', '12 hr'], ['24h', '24 hr']])}
    <p class="note">Device time appears when controls hide and in the display window.</p>
    <div id="desk-place"><div class="section-title">Clock position</div>
    ${segment('position', [['Left'], ['Right'], ['Drift'], ['Table']])}
    <p class="note" data-live="clockPosition"></p></div>
    <div class="section-title">Display brightness</div>
    <div class="volume-row">${icon('Moon', 20)}<input type="range" min="15" max="100" id="brightness" aria-label="Display brightness" value="100"><b data-live="brightness"></b></div>
    <div class="rule"></div>
    <div class="section-title">Sleep timer</div>
    ${segment('timer', [
      ['0', 'Off'],
      ['15', '15m'],
      ['30', '30m'],
      ['60', '1h'],
      ['120', '2h']
    ])}
    <p class="note" data-live="timerHelp"></p>
    <button class="wide primary" type="button" data-do="desk-start">${icon('Moon', 18)}<span data-live="deskStart"></span></button>
    <p class="note">Tap or press H to return. The timer only affects Coral Haven.</p>
  </div>`
  )
}
function studio() {
  const symbols: Record<Tune, IconName> = {
    Day: 'Sun',
    Cloudy: 'Cloudy',
    Rain: 'CloudRain',
    Storm: 'CloudLightning',
    Night: 'Moon'
  }
  const playlist = tracks
    .map(
      (t) =>
        `<button type="button" data-choice="music" data-value="${t}" aria-pressed="false" title="${titles[t]}" aria-label="${t} · ${titles[t]}">${icon(symbols[t], 21)}<span>${t}</span></button>`
    )
    .join('')
  return (
    header('Tour & music', '', 'settings') +
    `<div class="panel-body">
    <div class="score-card">
      <div class="score-disc">
      <div class="score-art" aria-hidden="true"></div>
      <div class="score-info">
        <div class="score-heading"><span data-live="musicState"></span><div class="score-pulse" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div></div>
        <strong data-live="musicTitle"></strong>
        <span data-live="musicNote"></span>
      </div>
      </div>
      <div class="score-home" hidden>
        <div class="score-place"><span data-live="musicHome"></span><b data-live="musicTheme"></b></div>
        <div class="score-ensemble" role="group" aria-label="Parts in this tank’s music">
          <div role="meter" aria-valuemin="0" aria-valuemax="100" data-part="fish" title="Resident fish add plucked replies">${icon('Fish', 16)}Plucks<i></i></div>
          <div role="meter" aria-valuemin="0" aria-valuemax="100" data-part="plants" title="Plants and coral sustain warm chords">${icon('Sprout', 16)}Chords<i></i></div>
          <div role="meter" aria-valuemin="0" aria-valuemax="100" data-part="upgrades" title="Gear, projects and exhibits add chimes">${icon('Settings', 16)}Chimes<i></i></div>
        </div>
      </div>
    </div>
    <div class="segments score-mode">${tab('music', 'Adaptive', 'Auto · Follow weather')}${tab('music', 'Off', 'Off')}</div>
    <div class="tiles score-tiles" role="group" aria-label="Stay on one track">${playlist}</div>
    <p class="note"><span data-live="musicHelp"></span></p>
    <div class="section-title score-save">Music volume<button type="button" data-do="save-score" title="Save a full arrangement of this theme as a stereo WAV">Save WAV</button></div>
    <div class="volume-row music-level"><span aria-hidden="true" class="note-icon">${motif('notes')}</span>${range('melody', 'Music volume', 100, 0)}<b data-live="melody"></b></div>
    <div class="section-title">Water sounds</div>
    <div class="volume-row">${icon('CloudRain', 20)}${range('ambience', 'Water volume', 100, 0)}<b data-live="ambience"></b></div>
    <div class="section-title">Master volume</div>
    <div class="volume-row">${tiny('sound', 'VolumeX', 'Sound')}${range('volume', 'Master volume', 100, 0)}<b data-live="volume"></b></div>
    ${navigation('tunes', 'Fish songs', 'Fish')}
    ${option('harp', 'Glass harp', 'Tap open water or use keys 1–8 to play along.')}
    ${option('effects', 'Menu & reward sounds')}
    <div class="rule"></div>
    <div class="section-title">Camera when controls hide</div>
    ${segment('tour', [['Still'], ['School'], ['Favorites'], ['Winners']])}
    <p class="note" data-live="tourNote"></p>
    <div class="section-title">Tour captions</div>
    ${segment('captions', [['Off'], ['Names'], ['Stories']])}
    ${option('tourSongs', 'Play each fish’s song', 'During a tour, the music follows the swimmer.')}
    <button type="button" data-do="tour" class="wide primary">${icon('Focus', 17)}<span>Start tour</span><kbd>T</kbd></button>
    ${navigation('route', 'Scene rotation', 'Waves')}
    ${navigation('parade', 'School parade', 'Fish')}
    <p class="note">Space holds the camera. Right arrow moves on. Tap the water or press T again to return.</p>
  </div>`
  )
}
function backups(files: ReefFiles) {
  const p = files.pending,
    slot = files.importing ? files.freeSlot : -1
  const top =
    p || files.choices.length
      ? header('Save & photos', tiny('load-back', 'ArrowLeft', 'Back'))
      : header('Save & photos', '', 'settings')
  if (!p && files.choices.length) {
    const list = files.choices
      .map((reef, i) => {
        const name = reef.version === 2 && reef.aquarium ? safe(reef.aquarium) : 'Aquarium ' + (i + 1)
        const f = reef.version === 2 ? reef.residents[reef.active[0]] : undefined
        const art = f ? anatomy[f.kind].normal.svg('specimen') : motif('album')
        return `<button type="button" class="wide file-choice" data-do="choose-reef" data-reef="${i}">
        ${art}<span class="file-name">${name}<small>Day ${reef.ecology.day} · ${reef.residents.length} fish</small></span>${icon('ChevronRight', 15)}
      </button>`
      })
      .join('')
    return (
      top +
      `<div class="panel-body"><div class="section-title">Choose a reef</div>
      <p class="note">Open one aquarium from this ZIP. You can review it before making any changes.</p>
      ${list}
      <button type="button" class="wide" data-do="cancel-load">${icon('X', 16)}<span>Cancel</span></button>
    </div>`
    )
  }
  if (p)
    return (
      top +
      `<div class="panel-body">
    <div class="section-title">Open this reef?</div>
    ${p.version === 2 && p.aquarium ? '<strong class="file-name">' + safe(p.aquarium) + '</strong>' : ''}
    <p class="description">Day ${p.ecology.day} · ${p.residents.length} fish${p.version === 2 ? ' · ' + p.keeper.shells + ' shells' + (p.keeper.egg ? ' · 1 egg' : '') : ''}</p>
    ${slot >= 0 ? '<button type="button" class="wide primary" data-do="open-another" data-slot="' + slot + '">' + icon('Plus', 18) + '<span>Open in a free spot</span></button>' : ''}
    <p class="note">Open reef replaces ${safe(files.name)}. You can undo this change in Save & photos.</p>
    <button type="button" class="wide primary" data-do="confirm-load">${motif('tick')}<span>Open reef</span></button>
    <button type="button" class="wide" data-do="cancel-load">${icon('X', 16)}<span>Cancel</span></button>
    </div>`
    )
  return (
    top +
    `<div class="panel-body">
    ${files.note ? '<p class="description" role="status">' + files.note + '</p>' : ''}
    ${navigation('shelf', 'My aquariums', 'Waves')}
    <div class="section-title file-name">${safe(files.name)}</div>
    <p class="note">${files.status}</p>
    <button type="button" class="wide primary" data-do="save-json">${motif('bag')}<span>Download backup</span></button>
    <button type="button" class="wide" data-do="load-json">${motif('album')}<span>Open backup file</span></button>
    <input type="file" id="save-file" accept="application/json,.json,application/zip,.zip" hidden>
    ${files.canUndo ? '<button type="button" class="wide" data-do="undo-load">' + icon('ArrowLeft', 17) + '<span>Undo last import</span></button>' : ''}
    <button type="button" class="wide" data-do="save-all">${icon('Waves', 17)}<span>Back up all aquariums · ZIP</span></button>
    <p class="note">Keep eggs, families and photos together. Open a JSON file or choose a reef from a ZIP.</p>
    <button type="button" class="wide" data-do="save-game">${icon('Fish', 17)}<span>Save offline game · HTML</span></button>
    <p class="note">Download a fresh game for your desktop. Use a separate backup to bring your fish along.</p>
    <div class="rule"></div>
    ${navigation('booth', 'Photo booth', 'Focus')}
    <p class="note">Frame a picture or record a silent clip in supported browsers.</p>
    <button type="button" class="wide" data-do="photo">${motif('spark')}<span>Save photo</span></button>
    <p class="note">Download a PNG of the aquarium without controls.</p>
    </div>`
  )
}
function help() {
  const shortcuts = [
    ['Find in reef', '/'],
    ['Inspect a fish', 'Click a fish'],
    ['Say hello', 'Tap a crab, clam or star'],
    ['Make a ripple', 'Click water'],
    ['Stir a current', 'Drag in open water'],
    ['Feed at a spot', 'Hold on water'],
    ['Zoom in or out', 'Scroll / pinch'],
    ['Move camera', 'Drag when zoomed'],
    ['Reset camera', '0'],
    ['Navigate menus', 'Arrow keys / D-pad'],
    ['Next or previous', 'Tab / Shift + Tab'],
    ['Feed fish', 'F'],
    ['Shell shop', 'S'],
    ['My fish', 'B'],
    ['My aquariums', 'A'],
    ['Saved schools', 'L'],
    ['School parade or next group', 'X'],
    ['Nursery', 'N'],
    ['Keeper goals', 'P'],
    ['Tanks and equipment', 'K'],
    ['Habitats and tank room', 'E'],
    ['Sunroom views', 'U'],
    ['Fish requests', 'Q'],
    ['Reef history', 'J'],
    ['Reef map', 'D'],
    ['Reef menu', 'O'],
    ['Toy box', 'Y'],
    ['Keeper handbook', 'I'],
    ['Scene rotation', 'V'],
    ['Coral garden', 'G'],
    ['Save photo', 'C'],
    ['Photo booth', 'Shift + C'],
    ['Toggle sound', 'M'],
    ['Glass harp (if on)', '1–8'],
    ['Start or end a tour', 'T'],
    ['Hold a tour shot', 'Space'],
    ['Next swimmer', 'Right arrow'],
    ['Sunroom', 'W'],
    ['Hide controls', 'H'],
    ['Full screen', 'Enter'],
    ['Close / return', 'Esc']
  ]
  return (
    header('Controls', '', 'settings') +
    `<div class="panel-body help">
    ${navigation('handbook', 'Keeper handbook', 'CircleHelp')}
    ${shortcuts.map(([label, action]) => `<div class="section-line"><span>${label}</span><kbd>${action}</kbd></div>`).join('')}
    <p class="note">For a second monitor, open a display window in Settings. Move it across and double-click for full screen. Keep this tab open. In the display window, press Z to fit or fill. Press E for all tanks. Click one to look closer or press T to tour them.</p>
    <p class="note">On a standard gamepad, use the lower button to select, right to go back, left to feed and top for the fish guide. Use the shoulder buttons to step through controls. Start hides them.</p>
    <p class="note">${document.body.dataset.storage === 'session' ? 'Browser storage is unavailable. Progress lasts for this session.' : document.body.dataset.storage === 'another' ? 'Another window is saving your reef. Autosave here is paused.' : 'Your reef saves in this browser.'} In a growing aquarium, see Habitats → Keeper log to change time away and automatic gathering.</p>
  </div>`
  )
}
export function panelContent(panel: Panel, tank: Tank, files: ReefFiles) {
  switch (panel) {
    case 'light':
      return lighting(tank.eco)
    case 'weather':
      return weather(tank)
    case 'bubble':
      return bubbler(tank.eco)
    case 'ecosystem':
      return ecosystem(tank)
    case 'desk':
      return desk()
    case 'studio':
      return studio()
    case 'files':
      return backups(files)
    case 'settings':
      return settings(tank.eco, files, !!tank.keeper.life?.single)
    case 'guide':
      return guide(tank)
    case 'help':
      return help()
  }
}
