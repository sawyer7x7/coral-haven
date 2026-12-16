import { toys } from './toybox.ts'
import { constellations } from './constellations.ts'
import { treasures } from './ornaments.ts'
import { btn, portrait, productArt, safe, tabs } from './cards.ts'
import { motif } from './keepsakes.ts'
import { icon } from './icons.ts'
import { catalog } from './catalog.ts'
import { searchFish } from './album.ts'
import { readyPatches } from './patchwork.ts'
import { species } from './species.ts'
import { options, word } from './genetics.ts'
import { recipes } from './tea.ts'
import { plants } from './meadow.ts'
import { projects } from './garden.ts'
import type { Tank } from './tank.ts'

type View = { query: string; offset: number; group: string }
type Picture = Parameters<typeof motif>[0]
type Result = {
  title: string
  description: string
  art: () => string
  action: 'jump' | 'item' | 'profile' | 'open'
  id: string
  rank: number
}
const groups = ['All', 'Menus', 'Shop', 'Fish']
const chunk = 8
// Each entry names a destination. A search can open a purchase preview,
// but spending currency always requires a separate action there.
type Place = [string, string, Picture, string, string?]
const places: Place[] = [
  [
    'nursery',
    'Nursery',
    'egg',
    'Pair two adults or check an egg',
    'babies hatch breed children parenting glow wish star charm genetics'
  ],
  [
    'atlas',
    'Reef map',
    'sprig',
    'Earn a travel hat on every island',
    'passport souvenirs trip postcard early unlock challenges tasks outfit hats guide'
  ],
  [
    'seasons',
    'Seasons',
    'sprig',
    'Choose a season for your reef',
    'spring summer fall autumn winter waterwheel pond ducks clover mill calendar month north south snow sunroom'
  ],
  [
    'tides',
    'Moon & tides',
    'pearl',
    'Follow the tide or watch a moon bloom',
    'moonlight coral spawn high low sea waves light lunar almanac night phase sun'
  ],
  [
    'dreams',
    'Dream fish',
    'spark',
    'Sketch a fish and plan a family',
    'pins dreams sketchbook inheritance traits order pair nursery hidden genetics breeding'
  ],
  [
    'myfish',
    'My fish',
    'album',
    'Meet the whole school',
    'residents pets find a fish collection lagoon album rename favorite heart friendship species'
  ],
  [
    'progress',
    'Keeper goals',
    'level',
    'Claim rewards',
    'progress journal experience xp level up earn money coins shell achievements'
  ],
  ['shop', 'Shell shop', 'shop', 'Browse fish and supplies', 'adopt buy purchase'],
  [
    'meadow',
    'Sea garden',
    'sprig',
    'Grow new plants together',
    'mix cuttings seeds flowers pollen kelp algae hybrids growth ' + plants.map((p) => p.name).join(' ')
  ],
  [
    'garden',
    'Coral garden',
    'sprig',
    'Plant, tend and gather pearls',
    'farm harvest grow color flowers crops beds'
  ],
  ['requests', 'Fish requests', 'quilt', 'Stitch a friendship quilt', 'tasks favors quest patches'],
  [
    'treasures',
    'Desk treasures',
    'spark',
    'Decorate the Sunroom',
    'desk toy cozy ornaments photo frame portrait display shelf ' + treasures.map((t) => t.name).join(' ')
  ],
  [
    '!desk',
    'Desk display',
    'notes',
    'Clock, brightness and sleep timer',
    'night dim screen ambient second monitor drift hide timers sunroom window room pet cat kitten pillow cushion'
  ],
  [
    'booth',
    'Photo booth',
    'spark',
    'Frame a picture or clip',
    'camera picture wallpaper record video movie crop save png phone'
  ],
  [
    'tunes',
    'Fish songs',
    'notes',
    'Hear and edit a family tune',
    'music melody inherited genes lullaby recording wav play instrument compose piano'
  ],
  [
    'habitats',
    'Habitats',
    'sprig',
    'Grow wildlife and restore the shore',
    'second screen monitor collection room move relocate reserve residents away time offline auto keeper log income field camera photograph visitor photo journal wildlife current explore exhibit curate pier arch building guide visitors seagrass'
  ],
  [
    'tanks',
    'My tanks',
    'bowl',
    'Expand your school and improve equipment',
    'capacity upgrade bigger space room slots buy tank basket nest lamp wheel income progression pebble fern hollow pearl garden lantern lake sky terrace moon palace'
  ],
  [
    'windows',
    'Sunroom views',
    'sprig',
    'Pick a window, a cat and a frame',
    'seasons coast tea garden pine lodge city lights room wide close kitten'
  ],
  [
    'shelf',
    'My aquariums',
    'album',
    'Switch, copy or name a reef',
    'slots tank new start over lantern cove willow pond sample demo rename save game'
  ],
  [
    '!studio',
    'Tour & music',
    'notes',
    'Camera, sound and glass harp',
    'audio play volume water silence songs soundtrack tank theme instrument marimba fernsong skipping stones mother of pearl bridge lights paper kites silver tide plucks chords chimes night day adaptive auto cloudy rain storm weather tide pool waltz cedar lily pad shelter reeds lantern lullaby camera captions stories favorites winners'
  ],
  [
    '!settings',
    'Settings',
    'sprig',
    'Graphics and display windows',
    'options quality eco scanlines second monitor popout picture in picture floating fullscreen keep screen awake'
  ],
  [
    '!files',
    'Save & photos',
    'bag',
    'Back up or import an aquarium',
    'data storage download upload transfer backup restore load file zip JSON autosave undo recover'
  ],
  [
    '!light',
    'Lighting',
    'spark',
    'Sun, moon and time of day',
    'day night cycle clock real time weather sunset sunrise dusk dawn'
  ],
  [
    '!weather',
    'Weather',
    'pearl',
    'Sky, rain and bubble stone',
    'storm clouds clear sunshine lightning air pump current waves'
  ],
  [
    '!ecosystem',
    'Ecosystem',
    'heart',
    'Check reef health',
    'plant oxygen temperature algae water clarity nutrients'
  ],
  [
    'field',
    'Field notes',
    'album',
    'Watch each species up close',
    'watch habits forage natural behavior field notes observations plankton school closeup'
  ],
  ['!guide', 'Fish guide', 'album', 'Species and their habits', 'field guide varieties facts names unowned'],
  [
    'history',
    'Reef history',
    'sprig',
    'Chart the water over time',
    'oxygen nutrients clarity temperature graph records ecology'
  ],
  [
    'parade',
    'School parade',
    'spark',
    'Give every fish a turn on display',
    'rotate schools rotation families all fish playlist automatic cycle lagoon second monitor watch group screensaver'
  ],
  [
    'route',
    'Scene rotation',
    'spark',
    'Choose a changing backdrop',
    'worlds environment wallpaper backgrounds shuffle'
  ],
  [
    'wildlife',
    'Open water',
    'spark',
    'See wild visitors',
    'wildlife sea angels plankton jellyfish fireflies passage'
  ],
  ['schools', 'My schools', 'album', 'Save a group of swimmers', 'presets join move lagoon lists lineup'],
  [
    'fair',
    'Reef show',
    'level',
    'Win a ribbon for a hatchling',
    'breeding family challenge pin award prize ribbon rosette'
  ],
  ['offshore', 'Offshore fish', 'shop', 'Look beyond the reef', 'new species buy adopt exotic fish'],
  [
    'pond',
    'Pond friends',
    'sprig',
    'Meet five freshwater residents',
    'pond shop lily pad new adopt koi goldfish betta axolotl panda cory freshwater'
  ],
  [
    'toys',
    'Toy box',
    'bag',
    'Invite a swimmer or let a toy float',
    'water toys play ball toys games gifts favorite ' + toys.map((t) => t.name).join(' ')
  ],
  [
    'decor',
    'Decor',
    'pearl',
    'Furnish and arrange the reef',
    'shop objects furniture move flip decorate edit room layout'
  ],
  ['hats', 'Hats', 'heart', 'Unlock a new look', 'shop clothing wardrobe dress up wear'],
  [
    'scenes',
    'Scenes',
    'spark',
    'Look around a new home',
    'shop area biome landscape background preview change'
  ],
  ['supplies', 'Supplies', 'bag', 'Treats and nursery items', 'buy food cocoa charm bites'],
  [
    'index',
    'Trait index',
    'dna',
    'Visible and hidden cards',
    'genetics inherited color patterns markings personality tails mutations'
  ],
  [
    'family',
    'Family tree',
    'family',
    'Start with the latest family',
    'ancestor heritage ancestry map kin lineage parents relatives generations swim family reunion'
  ],
  [
    'cafe',
    'Reef café',
    'bag',
    'Mix a little treat',
    'cook bake favorite flavor recipe berry honey milk mint snack dessert food ' +
      recipes.map((s) => s.name).join(' ')
  ],
  [
    'party',
    'Fish party',
    'heart',
    'Choose guests and a cake',
    'celebration celebrate party photos birthday wish guests candle anniversary hatch day welcome'
  ],
  [
    'scrapbook',
    'Scrapbook',
    'album',
    'Read a fish’s story or save a page',
    'milestone memory notes history favorite milestones family hatch baby record snapshot'
  ],
  ['spots', 'Cozy spots', 'heart', 'Find play spots and moments', 'decoration memories greeting visit watch'],
  ['buddies', 'Swim buddies', 'family', 'Pair two friends', 'friendship play together'],
  ['post', 'Keepsakes', 'album', 'Make a portrait card', 'letter print family photo postcard'],
  [
    'helpers',
    'Reef helpers',
    'sprig',
    'Snail, shrimp and sponge',
    'algae clean water pets leaf picnic cleaners panko spa polish button puff bubble lift'
  ],
  [
    'workshop',
    'Pearl workshop',
    'pearl',
    'Craft decorations',
    'pearls handmade projects ' + projects.map((p) => p.name).join(' ')
  ],
  [
    'parcels',
    'Pearl post',
    'post',
    'Orders and postcards',
    'delivery stamps story collection stories packages deliveries'
  ],
  ['guests', 'Guests', 'post', 'Gifts and invitations', 'visitors gift pack guest book'],
  [
    'stars',
    'Constellations',
    'spark',
    'Match two glows to light up the sky',
    'twinkle moon night cards star charm hidden genetics nursery ' + constellations.map((c) => c[0]).join(' ')
  ],
  [
    'glows',
    'Glow collection',
    'spark',
    'Discover all six glows',
    'mutations magic lights ' + options.glow.slice(1).join(' ')
  ],
  ['levels', 'Keeper levels', 'level', 'Titles and unlocks', 'xp rewards next progress shop catalogue'],
  ['logbook', 'Logbook', 'album', 'Recent events in your reef', 'history activity milestones journal'],
  [
    'handbook',
    'Keeper handbook',
    'album',
    'Read the illustrated guide',
    'help tutorials beginner learn first steps instructions how'
  ],
  [
    'home',
    'Reef menu',
    'shell',
    'Ideas from Captain Coral',
    'octopus start activities shortcuts ideas dashboard'
  ],
  ['!help', 'Controls', 'pen', 'Keys, mouse and touch', 'keyboard shortcuts gamepad controller help']
]
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
function rank(title: string, rest: string, text: string, words: string[]) {
  const name = normalize(title)
  if (!text) return 1
  if (name === text) return 140
  if (name.startsWith(text)) return 114
  if (name.includes(text)) return 105
  const detail = ' ' + name + ' ' + normalize(rest) + ' '
  if (!words.every((w) => detail.includes(w))) return 0
  return (
    40 +
    words.reduce(
      (value, term) =>
        value +
        ((' ' + name).includes(' ' + term)
          ? 26
          : detail.includes(' ' + term + ' ')
            ? 18
            : detail.includes(' ' + term)
              ? 8
              : 0),
      0
    )
  )
}

export function lookup(t: Tank, view: View) {
  const k = t.keeper,
    text = normalize(view.query),
    words = text.split(' '),
    all = view.group === 'All'
  const first = all && !text
  const results: Result[] = []
  if (all || view.group === 'Menus') {
    const n = readyPatches(k.patchwork)
    const highlights: Record<string, [number, string]> = {
      nursery: [
        k.newborn !== null ? 10 : k.egg ? 8 : 0,
        k.newborn !== null ? 'A baby has hatched' : 'An egg is waiting'
      ],
      progress: [
        k.ready.length ? 9 : 0,
        'Claim ' + k.ready.length + (k.ready.length === 1 ? ' reward' : ' rewards')
      ],
      garden: [k.harvest ? 6 : 0, 'Gather ' + k.harvest + (k.harvest === 1 ? ' pearl' : ' pearls')],
      requests: [n ? 7 : 0, 'Stitch ' + n + (n === 1 ? ' patch' : ' patches')],
      guests: [k.gifts.length ? 5 : 0, 'Gifts waiting · ' + k.gifts.length]
    }
    for (const [path, title, pic, desc, more = ''] of places) {
      if (path === 'habitats' && !k.life) continue
      const direct = path.startsWith('!')
      const id = direct ? path.slice(1) : path
      const mark = highlights[id]
      const description = mark?.[0] ? mark[1] : desc
      const score = rank(title, desc + ' ' + description + ' ' + more, text, words)
      if (score)
        results.push({
          title,
          description,
          art: () => motif(pic),
          action: direct ? 'open' : 'jump',
          id,
          rank: score + 2 + (first && mark ? mark[0] : 0)
        })
    }
  }
  if (!first && (all || view.group === 'Shop')) {
    for (const p of catalog) {
      const kind = p.fish,
        index = kind?.kind
      const sub = index !== undefined ? species[index].name : p.category
      const extra = kind
        ? [
            species[kind.kind].latin,
            word('color', kind.color, kind.kind),
            word('tail', kind.tail, kind.kind),
            'adopt'
          ]
        : []
      const score = rank(p.name, [sub, p.category, p.info, 'shop', ...extra].join(' '), text, words)
      if (score)
        results.push({
          action: 'item',
          id: p.id,
          title: p.name,
          description: sub + ' · ' + (k.has(p) ? 'Owned' : p.price + ' shells'),
          art: () => productArt(p),
          rank: score
        })
    }
  }
  if (!first && (all || view.group === 'Fish')) {
    const matches = searchFish(text)
    for (const f of t.roster) {
      const p = f.profile,
        title = p.name
      const description = species[f.kind].name + ' · Gen ' + p.generation
      const score = rank(
        title,
        description + ' ' + (f.swimming ? 'Reef' : 'Lagoon') + ' ' + (p.favorite ? 'favorite' : '') + ' fish',
        text,
        words
      )
      if (score || matches(f))
        results.push({
          action: 'profile',
          id: String(f.id),
          title,
          description,
          art: () => portrait(f),
          rank: (score || 26) + (p.favorite ? 1 : 0)
        })
    }
  }
  results.sort((a, b) => b.rank - a.rank)
  return first ? results.slice(0, chunk) : results
}

export function matchesPage(t: Tank, v: View) {
  const items = lookup(t, v),
    count = items.length
  const intro = v.group === 'All' && !v.query.trim()
  const start = Math.max(0, Math.min(v.offset, Math.floor((count - 1) / chunk) * chunk))
  const title = intro ? 'Around your reef' : count + ' ' + (count === 1 ? 'result' : 'results')
  const page =
    count > chunk
      ? `<div class="find-pages">
   ${btn('slide', 'Prev', -chunk, 'game-btn', start === 0)}
   <b>${start / chunk + 1} / ${Math.ceil(count / chunk)}</b>
   ${btn('slide', 'Next', chunk, 'game-btn', start + chunk >= count)}</div>`
      : ''
  const cards = items
    .slice(start, start + chunk)
    .map((item, i) => {
      const inner = `<span class="find-pic tint-${(i + 1) % 6}">${item.art()}</span><span><strong>${safe(item.title)}</strong>
   <small>${safe(item.description)}</small></span>${icon('ChevronRight', 16)}`
      return item.action === 'open'
        ? `<button type="button" data-open="${item.id}" class="found">${inner}</button>`
        : btn(item.action, inner, item.id, 'found')
    })
    .join('')
  return `<div class="find-summary"><span aria-live="polite">${title}</span>${page}</div>
  <div class="find-list">${cards}</div>
  ${!count ? '<p class="empty-search">Try a shorter word or choose a different tab.</p>' : ''}`
}

export function finder(t: Tank, v: View) {
  return `<div class="finder">
   <div class="search-box">${icon('Focus', 19)}
    <input type="search" autocapitalize="off" autocomplete="off" id="find" maxlength="48" value="${safe(v.query)}" placeholder="Fish, activities, items…" aria-label="Search this reef">
   </div>
   ${tabs(groups, v.group, 'filter')}
   <div id="matches">${matchesPage(t, v)}</div>
   <p class="find-tip">Try “egg”, “music” or a fish’s name.</p>
 </div>`
}
