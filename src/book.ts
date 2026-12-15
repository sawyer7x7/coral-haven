import {
  gentle,
  lakeHome,
  smallSchool,
  lakeProfile,
  lakeShop,
  earlyShore,
  naturalNests,
  nurseryKey
} from './lakeside.ts'
import { nestArt, eggStage } from './poolart.ts'
import { setNatural, courtReport } from './courtship.ts'
import { fieldShutter, saveWildlife } from './fieldcamera.ts'
import { openExhibit, suggest, exhibits } from './exhibits.ts'
import { studio, savePrint } from './curator.ts'
import { habitatBook, paintHomes, pages as habitatPages, type HabitatView } from './habitats.ts'
import { homeName, buildProject, maySwap, rehouse, restoreHome, works, pioneer } from './estates.ts'
import { settled, sites } from './shallows.ts'
import { vessels, equipment, unlocked } from './journey.ts'
import { tankBook, fillTankCards, suggestedTank } from './tankbook.ts'
import { windowBook, WindowPreview, roomDraft } from './windowbook.ts'
import { windows, coats, type WindowView, type Coat } from './sunroom.ts'
import type { WindowDraft } from './roomview.ts'
import { pickPlayer, toyBox, toyView, playerLabel, playPriority } from './playshelf.ts'
import { toys, owns, purchaseToy } from './toybox.ts'
import { useToy, busyWith } from './toywater.ts'
import { refreshSky, saveSky } from './skyprint.ts'
import { starReward, starPlan, starMethods, constellations, constellation } from './constellations.ts'
import { matchStars, sky, stars, starFish, starTracker } from './observatory.ts'
import {
  atlas,
  passport,
  souvenir,
  refreshMap,
  drawPort,
  firstIsland,
  stamp,
  upcoming,
  markAt,
  saveMap
} from './mapbook.ts'
import { islandHat, souvenirs } from './genetics.ts'
import { treasurePage, treasuresPage } from './treasurepages.ts'
import { treasures, displayTreasure, purchaseTreasure, picture } from './ornaments.ts'
import { meadowPage, chooseBed, cuttingPage, refreshCuttings } from './plantpages.ts'
import { plants } from './meadow.ts'
import { themes, ribbonCount } from './ribbons.ts'
import { rosettes } from './rosettes.ts'
import { fair, contest, nomination, matchShow, tracking, diploma } from './reefshow.ts'
import { reefMenu, reefTools, shelves as menuGroups } from './hub.ts'
import { refreshPier } from './pier.ts'
import { finder, matchesPage } from './finder.ts'
import { musicPage } from './songbook.ts'
import type { SongEditor } from './songbook.ts'
import { boothPage } from './booth.ts'
import type { Booth } from './booth.ts'
import { shelf } from './shelf.ts'
import type { ReefFiles } from './files.ts'
import { begin } from './begin.ts'
import type { OpenMode } from './aquariums.ts'
import { helperFriends, firstGuest } from './helperpages.ts'
import { helpers, hire, helperAction, chooseColor } from './helpers.ts'
import { freshChart, spans } from './readings.ts'
import type { Chart } from './readings.ts'
import { lineagePage, mountTree } from './lineage.ts'
import { mapView } from './pedigree.ts'
import type { MapView } from './pedigree.ts'
import { historyPage, showChart, moveChart } from './charts.ts'
import { requests, quiltPage } from './requestpages.ts'
import { drawQuilt } from './quilt.ts'
import {
  stockNotes,
  stitch,
  swapNote,
  patchShells,
  patchXp,
  patchesPerQuilt,
  oldestQuilt,
  quiltNumber
} from './patchwork.ts'
import { changeSchool, finishParade, paradeModes, turnLengths, groupSizes, type ParadeMode } from './parade.ts'
import { schools, schoolResults, editSchool, paradePage } from './schoolpages.ts'
import { fileSchool, unfileSchool, openDraft, toggleMember, selection, maxSchools } from './schools.ts'
import type { Draft, Preset } from './schools.ts'
import { linkIndex, kinName } from './kin.ts'
import { kinGroups, includeKin, orderKin, startTrace, relationship, traceView } from './familylinks.ts'
import type { Trace } from './familylinks.ts'
import type { Pattern } from './passage.ts'
import type { PrintSize } from './fieldbook.ts'
import { allNotes, fieldPress, fieldSheet, saveField, entry as fieldEntry } from './fieldbook.ts'
import { currentWildlife, wildlife } from './wildlife.ts'
import { places } from './scenery.ts'
import { itinerary } from './itinerary.ts'
import { corners, spotPage } from './corners.ts'
import { inCard, orderBy, orders, searchFish } from './album.ts'
import type { Selection, Order } from './album.ts'
import { traitIndex, cardDetail, selectionTag, albumOrder } from './indexcards.ts'
import { handbook, lesson } from './handbook.ts'
import { buddyOf, beBuddies, separate } from './buddies.ts'
import { friendship } from './friends.ts'
import { delivery } from './postoffice.ts'
import { partyRoom, partyFrame, saveParty } from './candles.ts'
import { canHost, invitation, inviteGuest, occasion, type Invitation } from './party.ts'
import { scrapbook, snapshot, savePage } from './scrapbook.ts'
import { writeNote, moments, memories, type EventId } from './milestones.ts'
import { yearbook } from './yearbook.ts'
import { mill, calendars, type Calendar } from './seasons.ts'
import { almanac, refreshShore } from './almanac.ts'
import { validPhase } from './lunar.ts'
import { moonMark } from './dreamart.ts'
import { firstSketch, dreamOf, copySketch, newIdea, sameSketch, validDream } from './dreams.ts'
import type { Dream, Tracked } from './dreams.ts'
import { dreamPlan } from './dreamplan.ts'
import { sketch, kinds, pins, unpin, strategy, special, trackingDream } from './sketchbook.ts'
import { planning } from './planning.ts'
import { addWish, firstWish, startOf } from './planner.ts'
import type { Wish, Target } from './planner.ts'
import type { Gene } from './genetics.ts'
import { garden, project, price, dyes, updateGarden, updateHelpers } from './gardening.ts'
import { projects, coralColors, bedNames, shopDecorCount } from './garden.ts'
import { messagePage, postPage, proof, downloadPrint, renderProof, downloadProof } from './post.ts'
import type { Print } from './post.ts'
import { cafe } from './cafe.ts'
import { recipes, flavors, favoriteDish, recipeFor, dishes } from './tea.ts'
import { visitors } from './guests.ts'
import { icon } from './icons.ts'
import { motif, vendor } from './keepsakes.ts'
import {
  btn,
  bookNote,
  clock,
  cost,
  fishCard,
  fishProfile,
  itemDetail,
  nameOf,
  prediction,
  pushed,
  safe,
  shelves,
  traitPage,
  wardrobe
} from './cards.ts'
import { adult, secondsLeft, bondMax } from './keeper.ts'
import {
  genes,
  freshGlows,
  wishPrice,
  options,
  youthLeft,
  nurserySeconds,
  maxSwimmers,
  trinkets
} from './genetics.ts'
import { listing, catalog, quote } from './catalog.ts'
import type { Product, Category } from './catalog.ts'
import { species, aisleOf, type Aisle } from './species.ts'
import { trio } from './reunion.ts'
import { birth, couple, meetFamily, familyTree, pairDefaults, progress, waiting, wishes } from './family.ts'
import type { Fish, Tank } from './tank.ts'

export type BookRoot =
  | 'habitats'
  | 'tanks'
  | 'windows'
  | 'home'
  | 'toys'
  | 'stars'
  | 'parade'
  | 'atlas'
  | 'seasons'
  | 'tides'
  | 'dreams'
  | 'field'
  | 'treasures'
  | 'meadow'
  | 'find'
  | 'tunes'
  | 'booth'
  | 'shelf'
  | 'history'
  | 'requests'
  | 'schools'
  | 'wildlife'
  | 'route'
  | 'handbook'
  | 'garden'
  | 'myfish'
  | 'progress'
  | 'nursery'
  | 'shop'
  | 'fish'
type SourcePanel =
  | 'guide'
  | 'settings'
  | 'files'
  | 'help'
  | 'studio'
  | 'weather'
  | 'ecosystem'
  | 'desk'
  | 'light'
  | null
type Page =
  | BookRoot
  | 'pool'
  | 'toy-pal'
  | 'sky'
  | 'sky-plan'
  | 'team'
  | 'passport'
  | 'souvenir'
  | 'traveler'
  | 'party'
  | 'hosts'
  | 'invite'
  | 'scrapbook'
  | 'pinned'
  | 'sketch-kind'
  | 'dream-plan'
  | 'unpin-sketch'
  | 'carrier'
  | 'fieldprint'
  | 'fieldnote'
  | 'treasure'
  | 'sitter'
  | 'reunion'
  | 'bedswap'
  | 'cutting'
  | 'fair'
  | 'contest'
  | 'nominate'
  | 'match-show'
  | 'lineage'
  | 'quilts'
  | 'swimmers'
  | 'kin'
  | 'compare'
  | 'trace'
  | 'moments'
  | 'spots'
  | 'spot'
  | 'index'
  | 'card'
  | 'order'
  | 'lesson'
  | 'wishes'
  | 'buddies'
  | 'pal'
  | 'parcel'
  | 'planner'
  | 'plan'
  | 'colors'
  | 'message'
  | 'post'
  | 'arrival'
  | 'cafe'
  | 'item'
  | 'dress'
  | 'traits'
  | 'family'
  | 'parent'
  | 'odds'
  | 'swap'
  | 'wear'
type Archive = {
  details?: boolean
  habitat?: HabitatView
  leader?: number
  tankId?: number
  gear?: boolean
  room?: WindowDraft
  homeTab?: string
  homeIdea?: number
  port: number
  party?: Invitation
  seat?: 0 | 1
  milestone?: EventId
  dream: Dream
  editingGene: Gene
  trackDream?: Tracked
  orderCard?: Target
  printSize?: PrintSize
  page: Page
  fish: number
  draft?: Draft
  chart?: Chart
  map?: MapView
  trace: Trace
  against: number
  offer: Product
  category: Category
  aisle?: Aisle
  selectedCard: Selection | null
  fromLog: boolean
  pickFabric?: number
  chapter: number
  plot: number
  show?: number
  showMode?: number
  trackStar?: number
  starMode?: number
  trackShow?: number
  print: Print
  smile: boolean
  scene: number
  seal: number
  mix: number[]
  desired: number
  wish: Wish
  samples: number
  pair: [number, number]
  pick: 0 | 1
  charm: boolean
  group: string
  tab: string
  query: string
  offset: number
  scroll: number
  focus: string
}
type Events = {
  files: ReefFiles
  createBooth: () => Booth
  createSong: (id: number) => SongEditor
  switched: () => void
  select: (f: Fish) => void
  moved: () => void
  together: (f: Fish, b: Fish) => void
  reunite: () => void
  play: (f: Fish, key: boolean) => void
  close: () => void
  notify: (text: string) => void
  outing: (f: Fish, id: number | 'habit') => void
  watchToy: () => void
  watchStars: (f: Fish) => void
  watchTeam: (f: Fish, id: number) => boolean
  frame: () => HTMLCanvasElement
  watchRoute: () => void
  winners: () => void
  arrange: () => void
  position: (index: number) => void
  preview: (index: number, season?: number) => void
  partySong: (f: Fish) => void
  reward: () => void
}
const groups = ['All', 'Favorites', 'Babies', 'Reef', 'Lagoon', 'Glows']
const pageSize = 24
const listPage = (page: Page) =>
  [
    'toy-pal',
    'traveler',
    'hosts',
    'invite',
    'sitter',
    'myfish',
    'wear',
    'parent',
    'swap',
    'pal',
    'kin',
    'swimmers'
  ].includes(page)
const shortTitle: Record<Page, [string, Parameters<typeof motif>[0]]> = {
  home: ['Reef menu', 'shell'],
  toys: ['Toy box', 'bag'],
  pool: ['Water toys', 'bag'],
  'toy-pal': ['Pick a swimmer', 'heart'],
  stars: ['Constellations', 'spark'],
  sky: ['Star story', 'spark'],
  'sky-plan': ['Find pairs', 'egg'],
  team: ['Reef helpers', 'sprig'],
  parade: ['School parade', 'spark'],
  atlas: ['Reef map', 'sprig'],
  passport: ['Passport', 'album'],
  souvenir: ['Travel card', 'post'],
  traveler: ['Choose a guide', 'heart'],
  habitats: ['Habitats', 'sprig'],
  tanks: ['My tanks', 'bowl'],
  windows: ['Sunroom', 'sprig'],
  party: ['Fish party', 'heart'],
  hosts: ['Pick a host', 'heart'],
  invite: ['Choose a guest', 'album'],
  scrapbook: ['Scrapbook', 'album'],
  seasons: ['Seasons', 'sprig'],
  tides: ['Moon & tides', 'pearl'],
  dreams: ['Dream fish', 'spark'],
  'sketch-kind': ['Choose species', 'spark'],
  pinned: ['Pinned sketches', 'album'],
  'dream-plan': ['Breeding plan', 'family'],
  'unpin-sketch': ['Unpin sketch', 'heart'],
  carrier: ['Special order', 'dna'],
  fieldprint: ['Print studio', 'album'],
  field: ['Field notes', 'album'],
  fieldnote: ['Field notes', 'album'],
  treasures: ['Desk treasures', 'spark'],
  treasure: ['Desk treasures', 'spark'],
  sitter: ['Pick a portrait', 'album'],
  fair: ['Reef show', 'level'],
  contest: ['Show ribbon', 'level'],
  nominate: ['Your winner', 'level'],
  'match-show': ['Find pairs', 'egg'],
  find: ['Find in reef', 'album'],
  tunes: ['Fish songs', 'notes'],
  booth: ['Photo booth', 'spark'],
  shelf: ['My aquariums', 'album'],
  reunion: ['Family swim', 'heart'],
  meadow: ['Sea garden', 'sprig'],
  bedswap: ['Choose a plant', 'sprig'],
  cutting: ['Sea plants', 'sprig'],
  lineage: ['Ancestry map', 'family'],
  history: ['Reef history', 'sprig'],
  requests: ['Fish requests', 'post'],
  quilts: ['My quilts', 'quilt'],
  schools: ['My schools', 'album'],
  swimmers: ['Choose fish', 'album'],
  kin: ['Find relatives', 'family'],
  compare: ['Family link', 'family'],
  trace: ['Follow a trait', 'dna'],
  wildlife: ['Open water', 'spark'],
  route: ['Scene rotation', 'spark'],
  moments: ['Cozy moments', 'album'],
  spots: ['Cozy spots', 'heart'],
  spot: ['Cozy spots', 'heart'],
  index: ['Trait index', 'dna'],
  card: ['Trait index', 'dna'],
  order: ['Sort my fish', 'album'],
  handbook: ['Keeper handbook', 'album'],
  lesson: ['Keeper handbook', 'album'],
  wishes: ['Glow wish', 'spark'],
  buddies: ['Swim buddies', 'notes'],
  pal: ['Pick a buddy', 'heart'],
  parcel: ['Pearl post', 'post'],
  planner: ['Trait planner', 'dna'],
  garden: ['Coral garden', 'sprig'],
  plan: ['Workshop', 'pearl'],
  colors: ['Coral colors', 'sprig'],
  message: ['A letter for you', 'heart'],
  post: ['Keepsakes', 'album'],
  arrival: ['Nursery', 'egg'],
  cafe: ['Reef café', 'bag'],
  shop: ['Shell shop', 'shop'],
  item: ['Shell shop', 'shop'],
  myfish: ['My fish', 'album'],
  progress: ['Keeper journal', 'level'],
  nursery: ['Nursery', 'egg'],
  fish: ['Fish profile', 'heart'],
  dress: ['Dressing room', 'sprig'],
  traits: ['Genetics & traits', 'dna'],
  family: ['Family tree', 'family'],
  parent: ['Choose a parent', 'egg'],
  odds: ['Trait odds', 'dna'],
  swap: ['Swap a swimmer', 'album'],
  wear: ['Choose a fish', 'sprig']
}
export function gamePage(page: string | null): page is BookRoot {
  return (
    !!page &&
    [
      'habitats',
      'tanks',
      'windows',
      'home',
      'toys',
      'stars',
      'parade',
      'atlas',
      'shop',
      'progress',
      'nursery',
      'fish',
      'myfish',
      'garden',
      'handbook',
      'route',
      'wildlife',
      'schools',
      'requests',
      'history',
      'shelf',
      'booth',
      'tunes',
      'find',
      'meadow',
      'treasures',
      'field',
      'dreams',
      'tides',
      'seasons'
    ].includes(page)
  )
}
function info(button: HTMLElement | null) {
  if (!button) return ''
  return ['act', 'id', 'do', 'open'].map((d) => button.dataset[d] ?? '').join('|')
}
function fresh(page: BookRoot, fish: number, t: Tank): Archive {
  return {
    page,
    fish,
    port: page === 'atlas' ? firstIsland(t.keeper) : 0,
    dream: t.keeper.dreams.at(-1) ?? firstSketch,
    editingGene: 'color',
    trace: startTrace(t.roster[fish]),
    against: 0,
    selectedCard: null,
    fromLog: false,
    seal: -1,
    wish: firstWish,
    samples: 0,
    desired: 0,
    chapter: 0,
    plot: 0,
    scene: t.keeper.place,
    print: 'Portrait',
    smile: false,
    mix: [],
    offer: catalog[0],
    category: 'Fish',
    pair: page === 'nursery' ? pairDefaults(t) : [0, 1],
    pick: 0,
    charm: false,
    group: 'All',
    tab: page === 'garden' ? 'Garden' : 'Goals',
    query: '',
    offset: 0,
    scroll: 0,
    focus: ''
  }
}
const blankList = { selectedCard: null, query: '', offset: 0, scroll: 0, focus: '', group: 'All' }

// One menu stack serves mouse, touch, keys and gamepad. A saved view
// carries its search, page, pair, scroll position and focus into Back.
export class Book {
  private box: HTMLElement
  private t: Tank
  private event: Events
  private view: Archive
  private stack: Archive[] = []
  private editing = false
  private notice = ''
  private undoNotice = 0
  private arrived = ''
  private idea = 0
  private seen = -1
  song?: SongEditor
  booth?: Booth
  windowPreview?: WindowPreview
  private pageTree?: ReturnType<typeof mountTree>
  private ageSnapshot = ''
  private lastHeartbeat = -1
  private showingCrack = false
  private sourcePanel: SourcePanel = null
  private keyMode = false
  private order: Order = orders[0]
  constructor(node: HTMLElement, t: Tank, events: Events) {
    this.box = node
    this.t = t
    this.event = events
    this.view = fresh('myfish', 0, t)
  }
  get page() {
    return this.view.page
  }
  private get fish() {
    return this.t.roster[this.view.fish]
  }
  private get scroll() {
    return this.box.querySelector<HTMLElement>('.book-content')
  }
  start(
    page: BookRoot,
    selected: Fish | null,
    sourcePanel: SourcePanel,
    key: boolean,
    shopKind?: number,
    goal?: string
  ) {
    this.stop()
    this.keyMode = key
    this.sourcePanel = sourcePanel
    // A save switch can replace the selected fish or load a smaller family.
    const focus = page === 'tunes' ? this.t.roster[this.t.eco.prefs.singer] : selected
    const index = focus && this.t.roster[focus.id] === focus ? focus.id : 0
    this.view = fresh(page, index, this.t)
    const k = this.t.keeper
    if (page === 'habitats' && goal && k.life && k.journey) {
      const id = k.journey.current
      if (goal === 'log') this.view.habitat = { zone: 3 }
      if (goal === 'shore') this.view.habitat = { zone: 0 }
      if (goal === 'room') this.view.habitat = { zone: 1 }
      if (goal === 'studio') this.view.habitat = { zone: 0, studio: studio(this.t, id) }
      if (goal === 'wild') this.view.habitat = { zone: 2 }
      if (goal.startsWith('photo')) {
        const spot = Number(goal.slice(5))
        if (Number.isInteger(spot) && spot >= 0 && spot < 24) this.view.habitat = { zone: 2, spot }
      }
    }
    if (shopKind !== undefined) {
      const offer = catalog.find((p) => p.fish?.kind === shopKind)
      if (offer) this.view = { ...this.view, page: 'item', offer, category: 'Fish', aisle: aisleOf(shopKind) }
    }
    this.render(false)
  }
  shortcut(id: BookRoot) {
    const link = this.box.querySelector<HTMLButtonElement>('[aria-keyshortcuts][data-id="' + id + '"]')
    if (link) this.handle(link, true)
    else {
      this.keyMode = true
      this.jump(id)
    }
  }
  rememberMenu(button: HTMLButtonElement, key: boolean) {
    this.remember()
    const page = { ...this.view, focus: info(button) },
      history = this.stack.slice()
    const source = this.sourcePanel
    return () => {
      this.stop()
      this.keyMode = key
      this.sourcePanel = source
      this.stack = history
      this.view = page
      this.render(false)
    }
  }
  private acknowledge() {
    const k = this.t.keeper
    if (this.box.dataset.page === 'arrival' && k.newborn === this.view.fish) {
      k.newborn = null
      k.version++
    }
  }
  stop() {
    this.booth?.close()
    this.booth = undefined
    this.windowPreview = undefined
    this.song = undefined
    this.pageTree = undefined
    this.acknowledge()
    this.stack = []
    this.editing = false
    this.arrived = ''
    this.notice = ''
    this.box.removeAttribute('data-page')
    clearTimeout(this.undoNotice)
  }
  private remember() {
    this.view.scroll = this.scroll?.scrollTop ?? 0
    const focused = this.box.querySelector<HTMLElement>('button:focus')
    if (focused) this.view.focus = info(focused)
  }
  private go(page: Page, patch: Partial<Archive> = {}, edit = false) {
    this.acknowledge()
    this.remember()
    this.stack.push({ ...this.view })
    if (this.stack.length > 60) this.stack.shift()
    const clean = listPage(page) ? blankList : { scroll: 0, focus: '' }
    this.view = {
      ...this.view,
      ...clean,
      details: false,
      page,
      ...(page === 'item' ? { orderCard: undefined } : {}),
      ...(page === 'nursery' ? { trackDream: undefined, trackShow: undefined, trackStar: undefined } : {}),
      ...patch
    }
    this.editing = edit
    this.arrived = ''
    this.notice = ''
    this.render(false)
  }
  back() {
    if (this.page === 'swimmers' && this.view.draft?.remove) {
      this.view.draft.remove = false
      this.render()
      return true
    }
    if (this.editing) {
      this.editing = false
      this.render()
      return true
    }
    this.acknowledge()
    const before = this.stack.pop()
    if (!before) {
      if (this.sourcePanel) {
        this.box.querySelector<HTMLButtonElement>('.book-head [data-open]')?.click()
        return true
      }
      return false
    }
    this.view = before
    this.notice = ''
    this.arrived = ''
    this.render(false)
    return true
  }
  private tell(text: string, spark = false) {
    this.notice = text
    const announce = document.getElementById('announcer')
    if (announce) announce.textContent = text
    const node = this.box.querySelector<HTMLElement>('.book-status')
    if (node) {
      node.textContent = text
      node.hidden = false
    }
    if (spark) this.event.reward()
    window.clearTimeout(this.undoNotice)
    this.undoNotice = window.setTimeout(() => {
      this.notice = ''
      if (!this.box.classList.contains('book')) return
      const n = this.box.querySelector<HTMLElement>('.book-status')
      if (n) n.hidden = true
    }, 3100)
  }
  private readiness(f: Fish) {
    return !adult(f) ? 'growing' : f.profile.restUntil > this.t.keeper.time ? 'resting' : 'adult'
  }
  private ageState() {
    const f = this.fish,
      k = this.t.keeper
    if (this.page === 'souvenir' || this.page === 'party' || this.page === 'scrapbook' || this.page === 'hosts')
      return String(this.t.eco.day)
    if (this.page === 'seasons') return [k.season, this.t.eco.day].join('|')
    if (this.page === 'item' && this.view.offer.category === 'Scenes' && this.view.offer.art === mill)
      return String(k.season)
    if (this.page === 'habitats' && k.life?.single) return this.t.eco.sky
    if (this.page === 'home' && this.simple()) return this.t.eco.sky + Math.floor(this.t.eco.hour * 60)
    if (this.page === 'arrival') return this.readiness(f)
    if (
      (this.page === 'sky-plan' || this.page === 'dream-plan' || this.page === 'match-show') &&
      (k.egg || k.newborn !== null)
    )
      return k.egg ? 'eggs' : 'hatch'
    if (
      this.page === 'sky-plan' ||
      this.page === 'planner' ||
      this.page === 'match-show' ||
      this.page === 'dream-plan'
    )
      return String(this.t.roster.reduce((n, r) => n + Number(!k.eligible(r)), 0))
    if (this.page === 'fish')
      return [f.profile.bond, adult(f), f.happy > 0, f.profile.restUntil > k.time].join('|')
    if (this.page === 'nursery') {
      if (k.egg)
        return k.life?.single && k.life.berth !== k.journey?.current ? 'egg' + nurseryKey(this.t) : 'egg'
      if (k.newborn !== null) return 'baby' + k.newborn
      return (
        (k.life?.single ? nurseryKey(this.t) : '') +
        this.view.pair.map((id) => (id >= 0 ? this.readiness(this.t.roster[id]) : '')).join('|')
      )
    }
    return ''
  }
  private simple() {
    const v = this.view
    if (!gentle(this.t) || v.details) return false
    if (v.page === 'home' || v.page === 'arrival') return true
    if (v.page === 'nursery') return !v.charm && !v.trackDream && !v.trackShow && v.trackStar === undefined
    if (v.page === 'fish') return true
    if (v.page === 'myfish') return !v.selectedCard && v.group === 'All' && !v.query
    if (v.page === 'shop') return this.t.keeper.tier < 3 && v.category === 'Fish' && !v.aisle
    if (this.t.keeper.tier !== 0) return false
    if (v.page === 'habitats')
      return (
        !v.habitat?.zone &&
        !v.habitat?.camera &&
        !v.habitat?.studio &&
        !v.habitat?.watch &&
        v.habitat?.house === undefined
      )
    return false
  }
  private header() {
    const page = this.page,
      k = this.t.keeper
    const [title, image] = shortTitle[page]
    const shop = page === 'shop' || page === 'item'
    const back = this.stack.length
      ? btn('back', icon('ArrowLeft', 20), '', 'book-x', false, 'aria-label="Back"')
      : this.sourcePanel
        ? `<button type="button" class="book-x" data-open="${this.sourcePanel}" aria-label="Back to ${this.sourcePanel === 'guide' ? 'fish guide' : this.sourcePanel}">${icon('ArrowLeft', 20)}</button>`
        : ''
    let tools = ''
    if (page === 'home') tools = reefTools()
    else if (page === 'tanks' || page === 'habitats') {
      tools = btn(
        'jump',
        motif('album') + '<span>Saves</span>',
        'shelf',
        'balance family-jump',
        false,
        'aria-label="Save slots"'
      )
      tools += btn(
        'earn',
        cost(k.shells),
        '',
        'balance',
        false,
        'aria-label="' + k.shells + ' shells · See goals"'
      )
    } else if (page === 'nursery' || page === 'arrival') {
      const ready = ribbonCount(this.t)
      tools = btn(
        'go',
        moonMark + '<span>Dream fish</span>',
        'dreams',
        'balance family-jump dream-jump',
        false,
        'aria-label="Dream fish"'
      )
      tools += btn(
        'go',
        rosettes[1].svg('charm') + '<span>Reef show' + (ready ? ' · ' + ready : '') + '</span>',
        'fair',
        'balance family-jump',
        false,
        'aria-label="Reef show"'
      )
    } else if (page === 'dreams' || page === 'dream-plan') {
      tools = btn(
        'go',
        motif('album') + '<span>Pins · ' + k.dreams.length + '</span>',
        'pinned',
        'balance family-jump',
        false,
        'aria-label="Pinned sketches"'
      )
    } else if (page === 'toys' || page === 'pool' || page === 'carrier') {
      tools = btn(
        'earn',
        cost(k.shells),
        '',
        'balance',
        false,
        'aria-label="' + k.shells + ' shells · See goals"'
      )
    } else if (page === 'stars' || page === 'sky') {
      const label = page === 'stars' ? 'Save poster' : 'Save sky'
      tools = btn(
        'save-sky',
        motif('album') + '<span>' + label + '</span>',
        '',
        'balance family-jump',
        false,
        'aria-label="' + label + ' · 4K picture"'
      )
    } else if (page === 'atlas') {
      tools = btn(
        'go',
        motif('album') + '<span>Passport</span><small>' + k.passport.length + '/10</small>',
        'passport',
        'balance family-jump',
        false,
        'aria-label="Island passport · ' + k.passport.length + ' stamps"'
      )
    } else if (page === 'passport') {
      tools = btn(
        'save-atlas',
        motif('album') + '<span>Save map</span>',
        '',
        'balance family-jump',
        false,
        'aria-label="Save island map"'
      )
    } else if (page === 'scrapbook') {
      if (!this.editing)
        tools = btn(
          'save-page',
          motif('album') + '<span>Save page</span>',
          '',
          'balance family-jump',
          false,
          'aria-label="Save scrapbook page"'
        )
    } else if (page === 'field' || page === 'fieldnote') {
      tools = btn(
        'field-print',
        motif('album') + '<span>' + (page === 'field' ? 'Poster' : 'Print') + '</span>',
        '',
        'balance family-jump',
        false,
        'aria-label="Print field notes"'
      )
    } else if (page === 'lineage') {
      tools = btn(
        'map-save',
        motif('album') + '<span>Save tree</span>',
        '',
        'balance family-jump',
        false,
        'aria-label="Save family tree"'
      )
    } else if (page === 'wildlife' || page === 'tides' || page === 'seasons') {
      tools = btn('watch-route', motif('spark') + 'Watch', '', 'balance watch-wild')
    } else if (
      page === 'wishes' ||
      page === 'parcel' ||
      page === 'garden' ||
      page === 'plan' ||
      page === 'colors'
    ) {
      tools = '<div class="balance garden-coins">' + price(k.garden.pearls) + '</div>'
    } else if (page === 'treasure' || page === 'treasures') {
      tools = btn(
        'earn',
        cost(k.shells),
        '',
        'balance',
        false,
        'aria-label="' + k.shells + ' shells · See goals"'
      )
    } else if (shop || page === 'progress') {
      tools = btn(
        page === 'progress' ? 'go' : 'earn',
        cost(k.shells),
        'shop',
        'balance',
        false,
        `aria-label="${k.shells} shells · ${shop ? 'See goals' : 'Shop'}"`
      )
      if (page === 'shop')
        tools =
          btn(
            'jump',
            motif('bowl') + '<span>Tanks</span>',
            'tanks',
            'balance family-jump',
            false,
            'aria-label="Tank upgrades"'
          ) + tools
      if (page === 'progress')
        tools =
          btn(
            'go',
            motif(upcoming(k) >= 0 ? 'spark' : 'sprig') + '<span>Reef map</span>',
            'atlas',
            'balance family-jump island-jump',
            false,
            'aria-label="Reef map"'
          ) + tools
    } else if (page === 'fish') {
      tools = btn(
        'prints',
        motif('album') + '<span>' + (this.fish.profile.bond === bondMax ? 'Letter' : 'Cards') + '</span>',
        this.fish.profile.bond === bondMax ? 'Letter' : 'Portrait',
        'balance family-jump',
        false,
        'aria-label="Open keepsakes"'
      )
    } else if (page === 'family' || page === 'traits') {
      const tree = page === 'traits'
      tools = btn(
        'go',
        motif(tree ? 'family' : 'dna') + '<span>' + (tree ? 'Family' : 'Traits') + '</span>',
        tree ? 'family' : 'traits',
        'balance family-jump',
        false,
        'aria-label="' + (tree ? 'Family tree' : 'Genetics and traits') + '"'
      )
    } else if (page === 'myfish') {
      const sample = this.t.roster
        .slice()
        .reverse()
        .find((f) => f.profile.parents)
      tools = btn(
        'go',
        motif('dna') + '<span>Trait index</span>',
        'index',
        'balance index-jump',
        false,
        'aria-label="Trait index"'
      )
      if (sample)
        tools += btn(
          'branch',
          motif('family') + '<span>Family tree</span>',
          sample.id,
          'balance family-jump',
          false,
          'aria-label="View most recent family tree"'
        )
    }
    if (this.simple())
      return `<div class="book-head">${back}${motif(image)}
     <div class="book-status" aria-hidden="true" ${this.notice ? '' : 'hidden'}>${safe(this.notice)}</div>
     <h2 id="panel-title">${page === 'home' ? 'Coral Haven' : page === 'habitats' ? 'Habitats' : title}</h2>
     <button type="button" class="book-x close-book" data-do="close" aria-label="Close panel">${icon('X', 17)}</button>
     </div>`
    return `<div class="book-head ${shop ? 'merchant' : ''}">${back}
      ${shop ? vendor.svg('mascot') : page === 'cafe' ? dishes[0].svg('charm') : page === 'dreams' ? moonMark : motif(image)}
      <div class="book-status" aria-hidden="true" ${this.notice ? '' : 'hidden'}>${safe(this.notice)}</div>
      <h2 id="panel-title">${title}</h2>${tools}
      <button type="button" class="book-x close-book" data-do="close" aria-label="Close panel">${icon('X', 17)}</button>
    </div>`
  }
  private render(keep = true) {
    if (keep) {
      if (this.box.querySelector('button:focus-visible') || document.body.classList.contains('pad-mode'))
        this.keyMode = true
      this.remember()
    }
    const v = this.view,
      t = this.t,
      k = t.keeper
    if (v.page === 'nursery' && !k.egg && k.newborn !== null) {
      v.page = 'arrival'
      v.fish = k.newborn
    }
    if (['wishes', 'planner', 'nursery', 'odds'].includes(v.page)) {
      if (!k.stock.charm) v.charm = false
      if (
        v.desired &&
        (!v.charm ||
          k.garden.pearls < wishPrice ||
          v.pair[1] < 0 ||
          !freshGlows(t.roster[v.pair[0]].profile.genes, t.roster[v.pair[1]].profile.genes).includes(v.desired))
      ) {
        v.desired = 0
        this.tell('Wish cleared · Check your pair and pearls')
      }
    }
    if (v.page === 'nursery' && v.trackDream && !k.egg && v.trackDream.goal.kind !== t.roster[v.pair[0]].kind) {
      v.trackDream = undefined
      this.tell('New species · Sketch set aside')
    }
    if (v.page === 'requests') stockNotes(t)
    if (v.page === 'quilts')
      v.plot = Math.min(quiltNumber(k.patchwork), Math.max(oldestQuilt(k.patchwork), v.plot))
    const f = this.fish
    this.box.dataset.page = v.page
    this.event.select(f)
    this.seen = k.version
    this.ageSnapshot = this.ageState()
    this.lastHeartbeat = Math.floor(k.time)
    let markup = ''
    switch (v.page) {
      case 'habitats':
        if (!v.habitat) v.habitat = { zone: k.returned && !gentle(t) ? 3 : 0 }
        if (v.habitat.zone === 3 && k.returned) {
          k.returned = false
          k.version++
        }
        markup = this.simple() ? earlyShore(t) : habitatBook(t, v.habitat)
        break
      case 'tanks':
        markup = tankBook(t, this.event.files, (v.tankId ??= suggestedTank(t)), !!v.gear, v.leader)
        break
      case 'windows':
        markup = windowBook(t, (v.room ??= roomDraft(t.eco.prefs)))
        break
      case 'toys':
        markup = toyBox(t)
        break
      case 'pool':
        markup = toyView(t, v.plot, f)
        break
      case 'stars':
        markup = stars(t)
        break
      case 'sky':
        markup = sky(t, v.plot, v.fish)
        break
      case 'sky-plan':
        markup = matchStars(t, v.plot, v.starMode ?? 0)
        break
      case 'atlas':
        markup = atlas(t, v.port)
        break
      case 'passport':
        markup = passport(k)
        break
      case 'souvenir':
        markup = souvenir(t, v.port, f)
        break
      case 'party':
        if (t.roster.length < 3) {
          markup =
            '<div class="show-wait"><h3>A table for three</h3></div>' +
            bookNote(
              'Invite two guests to a fish party. Hatch a baby or adopt one more friend to celebrate together.'
            ) +
            '<div class="btn-row">' +
            btn('jump', 'Visit nursery', 'nursery', 'game-btn mint') +
            btn('jump', 'Adopt a fish', 'shop', 'game-btn gold') +
            '</div>'
          break
        }
        if (!v.party || (v.party.open && !canHost(f, t.eco.day))) v.party = invitation(t, f)
        if (v.party.open) {
          v.party.photo.place = k.place
          v.party.photo.season = t.eco.season
        }
        markup = partyRoom(t, f, v.party)
        break
      case 'scrapbook':
        v.milestone ??= memories(t, f)[0].event
        markup = scrapbook(t, f, v.milestone, this.editing)
        break
      case 'seasons':
        markup = yearbook(t)
        break
      case 'tides':
        markup = almanac(t)
        break
      case 'dreams':
        markup = sketch(t, v.dream, v.editingGene)
        break
      case 'sketch-kind':
        markup = kinds(v.dream)
        break
      case 'pinned':
        markup = pins(t)
        break
      case 'unpin-sketch':
        markup = unpin(v.dream)
        break
      case 'dream-plan':
        markup = strategy(t, v.dream)
        break
      case 'carrier':
        markup = special(t, v.offer, v.editingGene, v.orderCard)
        break
      case 'field':
        markup = allNotes(t)
        break
      case 'fieldprint':
        markup = fieldPress(v.printSize!, v.plot)
        break
      case 'fieldnote':
        markup = fieldEntry(t, v.plot)
        break
      case 'lineage':
        markup = lineagePage((v.map ??= mapView()))
        break
      case 'fair':
        markup = fair(t)
        break
      case 'contest':
        markup = contest(t, v.show!, v.offset)
        break
      case 'nominate':
        markup = nomination(t, v.show!, f)
        break
      case 'match-show':
        markup = matchShow(t, v.show!, v.showMode ?? 0)
        break
      case 'home':
        if (this.simple()) {
          markup = lakeHome(t)
          break
        }
        markup = reefMenu(t, v.homeTab ?? 'Play', v.homeIdea ?? 0)
        break
      case 'find':
        markup = finder(t, v)
        break
      case 'tunes':
        markup = musicPage()
        break
      case 'booth':
        markup = boothPage(t)
        break
      case 'shelf':
        markup = shelf(this.event.files, this.editing)
        break
      case 'history':
        markup = historyPage((v.chart ??= freshChart()))
        break
      case 'requests':
        markup = requests(t)
        break
      case 'quilts':
        markup = quiltPage(t, v.plot, v.pickFabric ?? 0)
        break
      case 'parade':
        markup = paradePage(t)
        break
      case 'schools':
        markup = schools(t)
        break
      case 'swimmers':
        markup = editSchool(t, v.draft!, v)
        break
      case 'wildlife':
        markup = wildlife(k)
        break
      case 'route':
        markup = itinerary(k)
        break
      case 'moments':
      case 'spots':
        markup = corners(t, f, v.page === 'moments')
        break
      case 'spot':
        markup = spotPage(t, f, v.plot, v.fromLog)
        break
      case 'index':
        markup = traitIndex(t, v.selectedCard?.key ?? 'color')
        break
      case 'card':
        markup = cardDetail(t, v.selectedCard!.key, v.selectedCard!.choice)
        break
      case 'order':
        markup = albumOrder(this.order)
        break
      case 'handbook':
        markup = handbook(t)
        break
      case 'lesson':
        markup = lesson(t, v.chapter)
        break
      case 'treasures':
        markup = treasuresPage(t)
        break
      case 'treasure':
        markup = treasurePage(t, v.plot)
        break
      case 'shop':
        markup = this.simple() ? lakeShop(t) : shelves(k, v.category, v.aisle)
        break
      case 'item': {
        const before = this.stack.at(-1)
        const forPair = v.offer.fish && (before?.page === 'nursery' || before?.page === 'parent')
        markup = itemDetail(t, v.offer, this.arrived === v.offer.id, v.orderCard)
        if (forPair)
          markup += bookNote(
            'Adopt as a partner for ' + nameOf(t.roster[v.pair[0]]) + '. You can choose when to breed them.'
          )
        break
      }
      case 'trace':
        markup = traceView(t, f, v.trace, v.offset)
        break
      case 'compare':
        markup = relationship(t, f, t.roster[v.against], v.offset)
        break
      case 'toy-pal':
      case 'traveler':
      case 'hosts':
      case 'invite':
      case 'sitter':
      case 'kin':
      case 'myfish':
      case 'parent':
      case 'wear':
      case 'pal':
      case 'swap':
        markup = this.simple() ? smallSchool(t) : this.roster()
        break
      case 'buddies':
        markup = friendship(t, f)
        break
      case 'fish':
        if (this.simple()) {
          markup = lakeProfile(t, f, this.editing)
          break
        }
        markup = fishProfile(t, f, this.editing)
        break
      case 'message':
        markup = messagePage(f)
        break
      case 'parcel':
        markup = delivery(k, v.plot)
        break
      case 'meadow':
        markup = meadowPage(t)
        break
      case 'bedswap':
        markup = chooseBed(t, v.plot)
        break
      case 'cutting':
        markup = cuttingPage(t, v.plot)
        break
      case 'team':
        markup = helperFriends(t, v.plot, f)
        break
      case 'garden':
        markup = garden(t, v.tab)
        break
      case 'plan':
        markup = project(t, v.plot)
        break
      case 'colors':
        markup = dyes(k, v.plot)
        break
      case 'post':
        markup = postPage(t, f, v.scene, v.print, v.smile, v.seal, v.plot)
        break
      case 'cafe':
        markup = cafe(k, f, v.mix)
        break
      case 'traits':
        markup = traitPage(t, f)
        break
      case 'reunion':
        markup = meetFamily(t, f)
        break
      case 'family':
        markup = familyTree(t, f)
        break
      case 'dress':
        markup = wardrobe(k, f)
        break
      case 'progress':
        markup = progress(t, v.tab)
        break
      case 'wishes':
        markup = wishes(t, t.roster[v.pair[0]], t.roster[v.pair[1]], v.desired)
        break
      case 'planner':
        markup = planning(t, t.roster[v.pair[0]], v.wish, v.charm, v.desired)
        break
      case 'odds':
        markup = prediction(t.roster[v.pair[0]], t.roster[v.pair[1]], v.charm, v.samples, v.desired)
        break
      case 'arrival':
        markup = birth(t, f)
        break
      case 'nursery':
        this.showingCrack = !!k.egg && secondsLeft(k.egg.due, k.time) < 12
        markup = k.egg
          ? waiting(t)
          : couple(t, t.roster[v.pair[0]], t.roster[v.pair[1]], v.charm, v.desired, !!v.trackDream)
        if (k.life?.single) {
          if (!k.egg && this.simple()) markup = naturalNests(t, true)
          else markup += naturalNests(t)
        }
        if (!k.egg && v.trackDream) {
          const [a, b] = v.pair.map((i) => t.roster[i])
          markup = trackingDream(v.trackDream, a, b, v.charm, v.desired) + markup
        }
        if (!k.egg && v.trackStar !== undefined) {
          const [a, b] = v.pair.map((i) => t.roster[i])
          markup = starTracker(v.trackStar, a, b, v.charm, v.desired, !b || !!k.restriction(a, b)) + markup
        }
        if (!k.egg && v.trackShow !== undefined) {
          const [a, b] = v.pair.map((i) => t.roster[i])
          markup = tracking(v.trackShow, a, b, v.charm, v.desired, !b || !!k.restriction(a, b)) + markup
        }
        break
    }
    this.box.classList.toggle('lake-simple', this.simple())
    this.box.innerHTML = this.header() + `<div class="book-content">${markup}</div>`
    if (this.booth) {
      this.booth.close()
      this.booth = undefined
    }
    this.song = v.page === 'tunes' ? this.event.createSong(f.id) : undefined
    if (v.page === 'booth') this.booth = this.event.createBooth()
    if (v.page === 'tanks' || v.page === 'arrival' || v.page === 'nursery') fillTankCards(this.box, t)
    if (v.page === 'habitats') paintHomes(this.box, t)
    this.windowPreview = v.page === 'windows' ? new WindowPreview(this.box, t, v.room!) : undefined
    this.windowPreview?.tick(this.event.frame())
    const card = this.box.querySelector<HTMLImageElement>('#proof')
    this.pageTree = v.page === 'lineage' ? mountTree(this.box, t, f.id, v.map!) : undefined
    if (v.page === 'home') {
      if (this.simple()) fillTankCards(this.box, t)
      else refreshPier(this.box, t)
    }
    if (v.page === 'sky') refreshSky(this.box, t, v.plot)
    if (v.page === 'atlas') refreshMap(this.box, t, v.port)
    const travel = this.box.querySelector<HTMLImageElement>('.island-post')
    if (travel) renderProof(travel, (c) => drawPort(c, t, v.port, f))
    if (v.page === 'party' && v.party) partyFrame(this.box, t, f, v.party!)
    if (v.page === 'tides') refreshShore(this.box, t)
    if (v.page === 'history') showChart(this.box, t, v.chart!)
    const ticket = this.box.querySelector<HTMLImageElement>('#diploma')
    if (ticket) renderProof(ticket, (c) => diploma(c, t, v.show!))
    const quilt = this.box.querySelector<HTMLImageElement>('#quilt')
    if (quilt) renderProof(quilt, (c) => drawQuilt(c, t, v.plot, v.pickFabric ?? 0))
    const field = this.box.querySelector<HTMLImageElement>('.field-proof')
    if (field) renderProof(field, (c) => fieldSheet(c, t, v.printSize!, v.plot, true))
    const memory = this.box.querySelector<HTMLImageElement>('#milestone-photo')
    if (memory) renderProof(memory, (c) => snapshot(c, t, f, memory.dataset.event as EventId))
    if (card) proof(card, t, f, v.scene, v.print, v.smile, v.seal, v.plot)
    if (this.scroll) this.scroll.scrollTop = v.scroll
    if (this.editing) {
      const input = this.box.querySelector<HTMLInputElement>('#new-name')
      input?.focus()
      input?.select()
    } else if (v.page === 'habitats' && v.habitat?.camera) {
      this.box.querySelector<HTMLButtonElement>('.lens,.negative button')?.focus({ preventScroll: true })
    } else if (this.keyMode && v.page === 'find' && !v.focus) {
      this.box.querySelector<HTMLInputElement>('#find')?.focus({ preventScroll: true })
    } else if (this.keyMode) {
      const buttons = Array.from(this.box.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'))
      const target =
        buttons.find((b) => info(b) === v.focus) ??
        (v.focus.startsWith('slide|') ? buttons.find((b) => b.dataset.act === 'slide') : null) ??
        buttons[0]
      target?.focus({ preventScroll: true })
      if (target && this.scroll?.contains(target)) {
        const item = target.getBoundingClientRect(),
          box = this.scroll.getBoundingClientRect()
        if (item.top < box.top || item.bottom > box.bottom)
          target.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      }
    }
  }
  // A resident can be on the last row of a long list. Bring the
  // destination buttons into view after selection or a profile jump.
  private showDestinations() {
    const panel = this.box.querySelector<HTMLElement>('.home-swap, .hab-move')
    const first = panel?.querySelector<HTMLButtonElement>('button:enabled')
    if (!panel || !first) return
    panel.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    if (this.keyMode) first.focus({ preventScroll: true })
  }
  private roster() {
    const t = this.t,
      v = this.view
    const current = t.roster[v.pair[0]]
    const title =
      v.page === 'parent'
        ? v.pick === 0
          ? 'Pick any adult. We’ll suggest a partner of the same species.'
          : 'Choose an unrelated ' + species[current.kind].name + ' for ' + nameOf(current) + '.'
        : v.page === 'toy-pal'
          ? 'Choose a swimmer to play with the ' + toys[v.plot].name.toLowerCase() + '.'
          : v.page === 'traveler'
            ? 'Choose a guide for ' + places[v.port].name + '. They’ll sign your postcard.'
            : v.page === 'hosts'
              ? 'Choose a party or look back at past photos.'
              : v.page === 'invite'
                ? 'Pick a guest for ' + nameOf(this.fish) + ' from the reef or lagoon.'
                : v.page === 'sitter'
                  ? 'Pick a portrait for your desk.'
                  : v.page === 'kin'
                    ? 'Pick another ' +
                      species[this.fish.kind].name.toLowerCase() +
                      ' to compare with ' +
                      nameOf(this.fish) +
                      '.'
                    : v.page === 'pal'
                      ? 'Pick a free buddy for ' + nameOf(this.fish) + '. Any species or age can join.'
                      : v.page === 'swap'
                        ? 'Choose who will rest in the lagoon in place of ' + nameOf(this.fish) + '.'
                        : v.page === 'wear'
                          ? 'Who should wear the ' + trinkets[v.offer.art].toLowerCase() + '?'
                          : t.keeper.life?.single
                            ? t.roster.length +
                              ' fish · ' +
                              (t.keeper.tier + 1) +
                              ' ' +
                              (t.keeper.tier ? 'tanks' : 'tank')
                            : t.fish.length +
                              ' / ' +
                              t.keeper.capacity +
                              ' in reef · ' +
                              (t.roster.length - t.fish.length) +
                              ' in lagoon'
    const filter =
      v.page === 'traveler' ||
      v.page === 'hosts' ||
      v.page === 'invite' ||
      v.page === 'sitter' ||
      v.page === 'myfish' ||
      v.page === 'kin'
        ? `<div class="filters">${(v.page === 'kin' ? kinGroups : groups).map((g) => btn('filter', g, g, 'filter', false, pushed(g === v.group))).join('')}</div>`
        : ''
    return `<div class="filter-bar">
              <span>${title}</span>${v.page === 'myfish' ? btn('go', motif('album') + 'Schools', 'schools', 'game-btn schools-jump') + btn('go', this.order === orders[0] ? 'Sort' : this.order, 'order', 'game-btn sort-btn', false, `aria-label="Sort fish · ${this.order}"`) : ''}<input type="search" autocomplete="off" id="search-fish" placeholder="Find a fish" aria-label="Search by name, species or trait" maxlength="40" value="${safe(v.query)}">
       </div>${v.page === 'myfish' && v.selectedCard ? selectionTag(v.selectedCard) : ''}${filter}<div id="fish-results">${this.results()}</div>`
  }
  private results() {
    const v = this.view,
      t = this.t,
      k = t.keeper
    const a = t.roster[v.pair[0]]
    const choosing = v.page === 'parent'
    const filter = v.query.toLowerCase().trim()
    const relatives = v.page === 'kin' ? linkIndex(t.roster, this.fish.id) : null
    const match = searchFish(filter)
    const list = t.roster.filter((f) => {
      if (relatives && (f === this.fish || f.kind !== this.fish.kind || !includeKin(v.group, relatives[f.id])))
        return false
      if (choosing && v.pick === 1 && (f === a || f.kind !== a.kind)) return false
      if (v.page === 'invite' && (f === this.fish || f.id === v.party?.photo.guests[1 - (v.seat ?? 0)]))
        return false
      if (v.page === 'pal' && (f === this.fish || buddyOf(t, f))) return false
      if ((v.page === 'toy-pal' || v.page === 'swap') && !f.swimming) return false
      const p = f.profile
      if (!inCard(f, v.selectedCard) || !match(f)) return false
      switch (v.group) {
        case 'Favorites':
          return p.favorite
        case 'Glows':
          return !!p.genes.glow[0]
        case 'Reef':
          return f.swimming
        case 'Babies':
          return !adult(f)
        case 'Lagoon':
          return !f.swimming
        default:
          return true
      }
    })
    if (!list.length) {
      const message = filter
        ? 'No matches. Try another name, species or trait.'
        : v.selectedCard
          ? 'This card has no matches in that group. Try All or clear the card.'
          : choosing
            ? 'No other ' + species[a.kind].name + ' yet.'
            : v.page === 'invite'
              ? 'No other guests in this group. Try All.'
              : v.page === 'kin'
                ? 'No other fish in this group. Check All or welcome a new swimmer.'
                : v.page === 'pal'
                  ? 'Everyone has a buddy. Unpair two friends to make a new match.'
                  : v.group === 'Favorites'
                    ? 'Tap the heart by a fish’s name to favorite it.'
                    : v.group === 'Lagoon'
                      ? k.life?.single
                        ? 'All your fish are swimming here.'
                        : 'The lagoon is empty. It’s a resting place for fish outside your reef.'
                      : v.group === 'Babies'
                        ? 'Your whole school has grown up.'
                        : 'A star charm can give your next hatchling a glow.'
      return `<div class="empty">${motif('sprig')}<p>${message}</p>
        ${filter ? btn('clear', 'Clear search', '', 'game-btn') : v.selectedCard ? btn('clear-card', 'Clear card', '', 'game-btn') : choosing ? btn('match-shop', 'Find a partner', '', 'game-btn gold') : v.group === 'Babies' || v.group === 'Glows' ? btn('go', 'Visit nursery', 'nursery', 'game-btn mint') : ''}</div>`
    }
    const reason = (f: Fish) => (v.pick === 0 ? k.eligible(f) : k.restriction(a, f))
    if (relatives) list.sort((a, b) => orderKin(relatives[a.id], relatives[b.id]) || b.id - a.id)
    else if (choosing) list.sort((a, b) => Number(!!reason(a)) - Number(!!reason(b)))
    else if (v.page === 'toy-pal') list.sort((a, b) => playPriority(k, b, v.plot) - playPriority(k, a, v.plot))
    else if (v.page === 'pal')
      list.sort(
        (a, b) =>
          Number(b.swimming) - Number(a.swimming) ||
          Number(b.profile.favorite) - Number(a.profile.favorite) ||
          b.id - a.id
      )
    else list.sort((a, b) => orderBy(v.page === 'myfish' ? this.order : orders[0], a, b))
    const last = Math.floor((list.length - 1) / pageSize)
    v.offset = Math.min(v.offset, last)
    const pagination = last
      ? `<div class="pager">${btn('slide', icon('ArrowLeft', 16) + ' Prev', -1, 'game-btn', v.offset === 0)}<span>${v.offset + 1} / ${last + 1}</span>${btn('slide', 'Next ' + icon('ChevronRight', 16), 1, 'game-btn', v.offset === last)}</div>`
      : ''
    return `${pagination}<div class="roster-grid">${list
      .slice(v.offset * pageSize, (v.offset + 1) * pageSize)
      .map((f) => {
        if (choosing) {
          const why = reason(f)
          return fishCard(f, 'choose-parent', why || species[f.kind].name, !!why)
        }
        if (v.page === 'toy-pal') return fishCard(f, 'toy-buddy', playerLabel(k, f, v.plot))
        if (v.page === 'traveler')
          return fishCard(f, 'pick-guide', v.fish === f.id ? 'Your guide' : species[f.kind].name)
        if (v.page === 'hosts')
          return fishCard(f, 'party', canHost(f, t.eco.day) ? occasion(f, t.eco.day) : 'Party photos')
        if (v.page === 'invite')
          return fishCard(
            f,
            'party-pick',
            f.id === v.party?.photo.guests[v.seat ?? 0] ? 'Invited' : species[f.kind].name
          )
        if (v.page === 'sitter')
          return fishCard(f, 'frame-fish', k.ornaments.photo === f.id ? 'In the frame' : species[f.kind].name)
        if (relatives) return fishCard(f, 'compare', kinName(this.fish, f, relatives[f.id]))
        if (v.page === 'pal')
          return fishCard(
            f,
            'pick-buddy',
            options.nature[f.profile.genes.nature[0]] + ' · ' + (f.swimming ? 'Reef' : 'Lagoon')
          )
        if (v.page === 'myfish') {
          const detail =
            this.order === 'Species'
              ? species[f.kind].name
              : this.order === 'Friendship'
                ? f.profile.bond === bondMax
                  ? 'Best friends'
                  : f.profile.bond + ' / ' + bondMax + ' points'
                : this.order === 'Newest'
                  ? 'Day ' + f.profile.born + ' · Gen ' + f.profile.generation
                  : ''
          return fishCard(f, 'profile', detail)
        }
        return fishCard(f, v.page === 'wear' ? 'put-on' : v.page === 'swap' ? 'swap-fish' : 'profile')
      })
      .join('')}</div>${pagination}
    ${choosing ? bookNote('Fish can pair when they are grown, rested and have no shared ancestors.') + btn('match-shop', 'Adopt a new fish', '', 'game-btn') : ''}`
  }
  scrub(at: number) {
    if (this.page === 'history') moveChart(this.box, this.t, this.view.chart!, at)
  }
  search(input: HTMLInputElement) {
    if (this.page === 'find' && input.id === 'find') {
      this.view.query = input.value
      this.view.offset = 0
      this.box.querySelector('#matches')!.innerHTML = matchesPage(this.t, this.view)
      if (this.scroll) this.scroll.scrollTop = 0
      return
    }
    if (this.page === 'swimmers' && input.id === 'school-name') {
      this.view.draft!.name = input.value
      return
    }
    const results = this.box.querySelector('#fish-results')
    if (!results || input.id !== 'search-fish') return
    this.view.query = input.value
    this.view.offset = 0
    results.innerHTML =
      this.page === 'swimmers' ? schoolResults(this.t, this.view.draft!, this.view) : this.results()
    if (this.scroll) this.scroll.scrollTop = 0
  }
  private saveName() {
    const input = this.box.querySelector<HTMLInputElement>('#new-name')
    if (input && this.page === 'scrapbook') {
      writeNote(this.t, this.fish, input.value)
      this.editing = false
      this.render()
      this.tell(this.fish.profile.note ? 'Note saved' : 'Note cleared')
      return
    }
    if (input && this.page === 'shelf') {
      if (!this.event.files.rename(input.value)) {
        this.tell('Choose a name first.')
        return
      }
      this.editing = false
      this.render()
      this.tell('Aquarium renamed')
      return
    }
    if (input && this.t.keeper.rename(this.fish, input.value)) {
      this.editing = false
      this.render()
      this.tell('Hello, ' + this.fish.profile.name + '!')
    } else this.tell('Choose a name first.')
  }
  inputKey(input: HTMLInputElement, event: KeyboardEvent) {
    if (input.id === 'find' && !event.isComposing) {
      const first = this.box.querySelector<HTMLButtonElement>('.found')
      if (event.key === 'ArrowDown' || event.key === 'Enter') {
        event.preventDefault()
        if (event.key === 'Enter') first?.click()
        else first?.focus()
        return
      }
      if (event.key === 'Escape' && !input.value) {
        event.preventDefault()
        if (!this.back()) this.event.close()
        return
      }
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      if ((input.id === 'search-fish' || input.id === 'find') && input.value) {
        input.value = ''
        this.search(input)
      } else if (this.editing) this.back()
      else input.blur()
    } else if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault()
      if (input.id === 'inscription') input.blur()
      else if (input.id === 'new-name') this.saveName()
      else if (this.page === 'swimmers') {
        const target =
          input.id === 'school-name' ? '#search-fish' : '#fish-results .school-candidate:not(:disabled)'
        this.box.querySelector<HTMLElement>(target)?.focus()
      } else this.box.querySelector<HTMLButtonElement>('#fish-results button.resident:not(:disabled)')?.focus()
    }
  }

  private jump(id: string) {
    const k = this.t.keeper
    switch (id) {
      case 'family': {
        const fish =
          this.t.roster
            .slice()
            .reverse()
            .find((f) => f.profile.parents)?.id ?? this.view.fish
        this.go('family', { fish })
        return
      }
      case 'party':
        this.go('hosts')
        return
      case 'cafe':
      case 'scrapbook':
      case 'buddies':
      case 'spots':
      case 'post': {
        const fish = this.t.roster.find((f) => f.profile.favorite)?.id ?? this.view.fish
        this.go(id, {
          fish,
          scene: k.place,
          print: 'Portrait',
          mix: [],
          fromLog: false,
          smile: false,
          seal: -1,
          milestone: undefined
        })
        return
      }
      case 'tunes':
        this.go('tunes', { fish: this.t.eco.prefs.singer })
        return
      case 'offshore':
      case 'pond':
        this.go('shop', { category: 'Fish', aisle: id, details: true })
        return
      case 'decor':
        this.go('shop', { category: 'Decor' })
        return
      case 'hats':
        this.go('shop', { category: 'Hats' })
        return
      case 'scenes':
        this.go('shop', { category: 'Scenes' })
        return
      case 'supplies':
        this.go('shop', { category: 'Supplies' })
        return
      case 'helpers':
        this.go('garden', { tab: 'Helpers' })
        return
      case 'workshop':
        this.go('garden', { tab: 'Workshop' })
        return
      case 'parcels':
        this.go('garden', { tab: 'Pearl post' })
        return
      case 'guests':
        this.go('progress', { tab: 'Guests' })
        return
      case 'glows':
        this.go('progress', { tab: 'Glows' })
        return
      case 'levels':
        this.go('progress', { tab: 'Levels' })
        return
      case 'logbook':
        this.go('progress', { tab: 'Logbook' })
        return
      default:
        this.menu(id as Page)
    }
  }
  private menu(page: Page) {
    if (page === 'tanks') this.go(page, { tankId: suggestedTank(this.t), gear: false, leader: undefined })
    else if (page === 'habitats') this.go(page, { habitat: { zone: this.t.keeper.returned ? 3 : 0 } })
    else if (page === 'windows') this.go(page, { room: roomDraft(this.t.eco.prefs) })
    else if (page === 'find') this.go(page, blankList)
    else if (page === 'atlas') this.go('atlas', { port: firstIsland(this.t.keeper) })
    else if (page === 'scrapbook') this.go(page, { milestone: undefined })
    else if (page === 'dreams')
      this.go(page, {
        dream: this.view.trackDream?.goal ?? this.t.keeper.dreams.at(-1) ?? firstSketch,
        editingGene: 'color'
      })
    else if (page === 'lineage') this.go(page, { map: mapView() })
    else if (page === 'trace') this.go(page, { trace: startTrace(this.fish), offset: 0 })
    else if (page === 'nursery') this.go(page, { pair: pairDefaults(this.t), charm: false, desired: 0 })
    else if (page === 'garden') this.go(page, { tab: 'Garden' })
    else if (page === 'progress') this.go(page, { tab: 'Goals' })
    else if (page === 'cafe') this.go(page, { mix: [] })
    else this.go(page)
  }
  private visitShop(id: string) {
    const offer = listing(id)
    if (offer) this.go('item', { offer, category: offer.category })
  }
  private buy(button: HTMLButtonElement) {
    const k = this.t.keeper,
      v = this.view,
      p = v.offer
    if (
      p.fish &&
      (button.dataset.residents !== String(this.t.roster.length) ||
        button.dataset.quote !== String(quote(p, this.t.roster.length, v.orderCard)))
    ) {
      this.render()
      this.tell('Another fish arrived. Review the updated offer.')
      return
    }
    const result = k.purchase(p.id, v.orderCard)
    if (!result) {
      this.tell(k.unavailable(p, v.orderCard))
      return
    }
    const newcomer = result.adopted
    if (newcomer) {
      const where = k.life?.single ? homeName(k.life.addresses[newcomer.id]) : null
      const previous = this.stack.at(-1)
      if (previous?.page === 'dream-plan' || previous?.page === 'sky-plan') {
        previous.scroll = 0
        this.back()
        this.tell(
          newcomer.profile.name +
            ' joined your ' +
            (where ?? (newcomer.swimming ? 'reef' : 'lagoon')) +
            '! · Plan updated',
          true
        )
        return
      }
      const picker = previous?.page === 'shop' ? this.stack.at(-2) : previous
      if (picker?.page === 'parent' || picker?.page === 'nursery') {
        const first = this.t.roster[picker.pair[0]]
        const forFirst = picker.page === 'parent' && picker.pick === 0
        if (forFirst || first.kind === newcomer.kind) {
          const original = this.stack
            .slice()
            .reverse()
            .find((state) => state.page === 'nursery')
          if (original) {
            original.pair = forFirst ? pairDefaults(this.t, newcomer) : [first.id, newcomer.id]
            while (this.stack.at(-1) !== original) this.stack.pop()
            this.back()
            this.tell(
              newcomer.profile.name +
                ' joined the nursery! · ' +
                (where ?? (newcomer.swimming ? 'In reef' : 'In lagoon')),
              true
            )
            return
          }
        }
      }
      this.go('fish', { fish: newcomer.id })
      this.tell(
        'Welcome, ' + newcomer.profile.name + '! · ' + (where ?? (newcomer.swimming ? 'In reef' : 'In lagoon')),
        true
      )
    } else if (p.category === 'Hats' && this.stack.at(-1)?.page === 'dress') {
      k.wear(this.fish, p.art)
      this.back()
      this.tell(p.name + ' unlocked for everyone!', true)
    } else {
      this.arrived = p.id
      this.render()
      this.tell(p.name + ' · ' + p.price + ' shells spent', true)
    }
  }
  private move(swap?: Fish) {
    const f = this.fish
    if (!f.swimming && !this.t.keeper.space && !swap) {
      this.go('swap')
      return
    }
    if (this.t.move(f, swap)) {
      this.event.moved()
      if (swap) this.back()
      else this.render()
      this.tell(f.profile.name + (f.swimming ? ' is back in the reef!' : ' is resting in the lagoon.'))
    }
  }
  handle(button: HTMLButtonElement, key: boolean) {
    const action = button.dataset.act,
      id = button.dataset.id ?? ''
    const v = this.view,
      t = this.t,
      k = t.keeper,
      f = this.fish
    this.keyMode = key
    v.focus = info(button)
    switch (action) {
      case 'lake-once': {
        if (v.page !== 'nursery' || !k.life?.single || k.egg) return
        const pair = courtReport(t, k.journey!.current).pair
        if (pair?.join('-') === id && k.start(t.roster[pair[0]], t.roster[pair[1]])) {
          v.scroll = 0
          this.event.reward()
        }
        break
      }
      case 'lake-auto': {
        const court = k.life?.places[+id]?.court
        if (court && k.journey?.current === +id) setNatural(t, +id, !court.on)
        break
      }
      case 'lake-more':
        this.go(v.page, { ...v, scroll: 0, details: true, focus: '' })
        return
      case 'lake-buy': {
        const offer = listing(id)
        if (!offer?.fish || v.page !== 'shop') return
        v.offer = offer
        v.orderCard = undefined
        this.buy(button)
        return
      }
      case 'back':
        if (!this.back()) this.event.close()
        return
      case 'close':
        this.event.close()
        return
      case 'tank-next':
        if (vessels[+id]) this.go('tanks', { tankId: +id, gear: false, leader: undefined })
        return
      case 'hab-hub':
        this.go('habitats', { habitat: { zone: Number(id) } })
        return
      case 'hab-tab':
      case 'hab-zone': {
        const zone = action === 'hab-zone' ? +id : habitatPages.findIndex((p) => p === id)
        if (zone < 0 || zone >= habitatPages.length) return
        v.habitat = { zone, guideId: v.habitat?.guideId, spot: v.habitat?.spot }
        v.scroll = 0
        this.render(false)
        return
      }
      case 'hab-flow': {
        if (!k.localLife || !Number.isInteger(+id) || +id < 0 || +id > 3) return
        k.localLife.focus = +id
        k.version++
        break
      }
      case 'hab-guide': {
        const [n, site] = id.split('-').map(Number)
        if (t.investigate(t.roster[n], site)) {
          this.event.close()
          this.event.notify(t.roster[n].profile.name + ' is exploring ' + sites[site])
        } else this.tell('Choose a guide swimming in this tank.')
        return
      }
      case 'hab-pick':
      case 'hab-house':
        if (
          action === 'hab-house' &&
          (!k.life ||
            (!k.life.places[+id] &&
              !(+id === vessels.length && k.life.single && k.life.places.length === vessels.length)))
        )
          return
        v.habitat = { ...v.habitat, house: action === 'hab-pick' ? -1 : +id, transfer: undefined, firstFish: 0 }
        break
      case 'hab-location': {
        if (!k.life?.single || !t.roster[+id]) return
        const house = k.life.addresses[+id]
        const offset = k.life.addresses.slice(0, +id).filter((h) => h === house).length
        this.go('habitats', { habitat: { zone: 1, house, firstFish: Math.floor(offset / 15), transfer: +id } })
        this.showDestinations()
        return
      }
      case 'hab-elect':
        if (!t.roster[+id]?.swimming) return
        v.habitat = { ...v.habitat, house: undefined, guideId: +id, zone: 0 }
        break
      case 'hab-next':
        v.habitat = { ...v.habitat, firstFish: +id }
        break
      case 'hab-select':
        v.habitat = { ...v.habitat, transfer: +id }
        this.render()
        this.showDestinations()
        return
      case 'hab-swap': {
        const [fish, from, to] = id.split('-').map(Number)
        if (
          !k.life ||
          v.habitat?.transfer !== fish ||
          v.habitat.house !== from ||
          k.life.addresses[fish] !== from ||
          !maySwap(k.life, fish, to)
        )
          return
        this.go('habitats', { habitat: { zone: 1, house: to, swap: { from, fish } } })
        return
      }
      case 'hab-swap-confirm': {
        const offer = v.habitat?.swap,
          to = v.habitat?.house,
          other = Number(id)
        if (!offer || to === undefined || other !== v.habitat?.transfer) return
        if (!rehouse(t, offer.fish, offer.from, to, other)) {
          this.tell('Check where both fish live and try again.')
          return
        }
        this.event.moved()
        const before = this.stack.at(-1)?.habitat
        if (before) before.transfer = undefined
        this.back()
        this.tell(
          t.roster[offer.fish].profile.name + ' and ' + t.roster[other].profile.name + ' swapped homes.',
          true
        )
        return
      }
      case 'hab-move': {
        const [n, from, to] = id.split('-').map(Number)
        if (v.habitat?.transfer !== n || !rehouse(t, n, from, to))
          this.tell('Keep one fish at home and check the space in the other tank.')
        else {
          v.habitat.transfer = undefined
          this.event.moved()
          this.tell(t.roster[n].profile.name + ' moved to ' + homeName(to) + '.', true)
        }
        break
      }
      case 'hab-build':
        if (buildProject(t, +id)) this.tell(works[+id][0] + ' restored', true)
        break
      case 'hab-fish':
        if (t.roster[+id]) this.go('fish', { fish: +id })
        return
      case 'look-for':
      case 'see-photo': {
        const n = Number(id),
          home = n >> 2,
          site = n % 4
        const p = k.life?.places[home]
        if (!p || !Number.isInteger(n) || n < 0 || n >= 24 || !settled(home, p, site)) return
        const habitat = { zone: 2, spot: n, camera: { id: n, print: action === 'see-photo' } }
        if (v.habitat?.camera) {
          v.habitat = habitat
          v.focus = ''
          this.render(false)
        } else this.go('habitats', { habitat })
        return
      }
      case 'film': {
        if (!v.habitat?.camera || v.habitat.camera.print) return
        const shot = fieldShutter(this.box)
        if (!shot) return
        if (shot.earned) this.event.reward()
        v.habitat = { zone: 2, spot: shot.id, camera: shot }
        const previous = this.stack.at(-1)
        if (previous?.habitat?.zone === 2) previous.habitat = { ...previous.habitat, spot: shot.id }
        v.focus = ''
        this.render(false)
        return
      }
      case 'film-save':
        void saveWildlife(this.box)
          .catch(() => false)
          .then((ok) => this.event.notify(ok ? 'Wildlife print saved · PNG' : 'Could not save the print.'))
        return
      case 'hab-wild':
        v.habitat = { ...v.habitat, zone: 2, spot: +id, house: undefined }
        break
      case 'hab-pin': {
        const p = k.localLife,
          h = k.journey?.current,
          n = +id % 4
        if (h === undefined || h !== Number(id) >> 2 || !p || !settled(h, p, n)) return
        p.pin = p.pin === n ? -1 : n
        k.version++
        if (p.pin !== -1) {
          if (k.place) k.travel(0)
          if (k.natural) {
            this.event.close()
            return
          }
          this.tell('Turn on Lakeside artwork in Keeper log to see your wildlife.')
        }
        break
      }
      case 'curate':
      case 'recast':
        if (!k.life || !exhibits[+id]) return
        v.habitat = { zone: 0, studio: studio(t, +id, action === 'recast') }
        v.scroll = 0
        this.render(false)
        return
      case 'feature-fish':
      case 'curator-page':
      case 'exhibit-suggest':
      case 'exhibit-shown':
      case 'visit-exhibit':
      case 'dedicate':
      case 'print-exhibit': {
        const editor = v.habitat?.studio
        if (!editor || !k.life) return
        const { picks, home } = editor
        const p = k.life.places[home]
        if (!p) return
        if (action === 'visit-exhibit') {
          if (k.openTank(home)) {
            this.event.moved()
            v.habitat!.studio = studio(t, home)
          }
        } else if (action === 'print-exhibit') {
          void savePrint(t, home)
            .catch(() => false)
            .then((ok) => this.event.notify(ok ? 'Exhibit print saved · PNG' : 'Could not save the print.'))
          return
        } else if (action === 'exhibit-shown') {
          if (!p.exhibit) return
          p.exhibit.shown = !p.exhibit.shown
          k.version++
        } else if (action === 'curator-page') {
          editor.page = Math.max(0, +id)
        } else if (action === 'exhibit-suggest') {
          editor.picks = picks.length ? [] : suggest(t, home)
        } else if (action === 'feature-fish') {
          if (k.life.addresses[+id] !== home) return
          if (picks.includes(+id)) editor.picks = picks.filter((n) => n !== +id)
          else if (picks.length < exhibits[home].need) picks.push(+id)
        } else if (action === 'dedicate') {
          if (!openExhibit(t, home, picks)) return
          v.habitat!.studio = studio(t, home)
          this.event.reward()
          this.tell(exhibits[home].name + ' · Exhibit open', true)
        }
        break
      }
      case 'hab-wall':
        v.habitat = { ...v.habitat, watch: !v.habitat?.watch }
        v.scroll = 0
        this.render(false)
        return
      case 'hab-visit':
        if (!k.life?.places[+id]) return
        if (k.journey?.current !== +id || k.place !== 0) {
          if (!k.openTank(+id)) return
        } else if (k.life?.single) restoreHome(t, +id)
        this.event.moved()
        this.event.close()
        return
      case 'hab-setting':
        if (k.life && (id === 'collect' || id === 'natural' || id === 'away')) {
          k.life[id] = !k.life[id]
          k.version++
          k.settle()
          if (id === 'natural') {
            document.body.classList.toggle('waterside', k.life.natural)
            window.dispatchEvent(new Event('resize'))
          }
        }
        break
      case 'tank-leader':
        if (pioneer(t, +id) === +id) v.leader = +id
        break
      case 'tank-page':
        v.gear = id === 'tools'
        v.scroll = 0
        this.render(false)
        return
      case 'tank-pick':
        if (!vessels[+id]) return
        v.tankId = +id
        v.gear = false
        this.render()
        return
      case 'buy-gear': {
        const [i, n] = id.split('-').map(Number)
        if (!k.buyGear(i, n)) return
        this.tell(equipment[i].name + ' · Rank ' + (n + 1), true)
        break
      }
      case 'tank-buy':
      case 'tank-open': {
        const buy = action === 'tank-buy'
        if (v.tankId !== +id || !k.openTank(+id, buy, v.leader ?? -1)) {
          this.tell('Please check the upgrade goals.')
          break
        }
        const place = vessels[+id]
        this.event.moved()
        this.event.close()
        this.event.reward()
        this.event.notify(
          buy
            ? place.name + ' · ' + place.capacity + ' spaces! · ' + place.reward
            : 'Welcome to ' + place.name + '!'
        )
        return
      }
      case 'room-lock':
        if (vessels[+id]) this.go('tanks', { tankId: +id, gear: false })
        return
      case 'room-pick':
        if (!v.room || !windows.includes(id as WindowView)) return
        v.room.windowView = id as WindowView
        break
      case 'room-cat':
        if (!v.room || !coats.includes(id as Coat)) return
        v.room.coat = id as Coat
        break
      case 'room-size':
        if (!v.room) return
        v.room.wideRoom = !!+id
        break
      case 'room-start':
        if (!v.room || !unlocked(v.room.windowView, k.journey)) return
        Object.assign(t.eco.prefs, v.room, { sunroom: true })
        this.event.watchRoute()
        return
      case 'shelf-group':
        if (!menuGroups.includes(id)) return
        v.homeTab = id
        break
      case 'suggest':
        v.homeIdea = (v.homeIdea ?? 0) + 1
        break
      case 'map':
        this.pageTree?.action(id)
        return
      case 'star':
        if (constellations[+id]) this.go('sky', { plot: +id, starMode: 0 })
        return
      case 'sky-change':
        v.plot = (v.plot + Number(id) + constellations.length) % constellations.length
        break
      case 'sky-other': {
        const others = t.roster.filter((r) => constellation(r.profile.genes.glow) === v.plot)
        const index = others.findIndex((r) => r.id === v.fish)
        if (others.length) v.fish = others[(Math.max(0, index) + 1) % others.length].id
        break
      }
      case 'sky-gift':
        if (v.page === 'sky' && v.plot === +id && starReward(t, +id))
          this.tell('Star charm + ' + wishPrice + ' pearls + 15 XP', true)
        break
      case 'sky-watch': {
        const actor = starFish(t, v.plot, v.fish)
        if (actor?.swimming && actor.id === +id) this.event.watchStars(actor)
        return
      }
      case 'water-toy':
        if (toys[+id])
          this.go('pool', {
            plot: +id,
            fish: v.page === 'fish' || v.page === 'traits' ? f.id : pickPlayer(t, +id).id
          })
        return
      case 'toy-buddy': {
        const back = this.stack.at(-1)
        if (back?.page === 'pool' && t.roster[+id]?.swimming) {
          back.fish = +id
          this.back()
        }
        return
      }
      case 'buy-toy-water':
        if (v.page === 'pool' && v.plot === +id && purchaseToy(k, +id))
          this.tell(toys[+id].name + ' is yours! · +5 XP', true)
        break
      case 'toy-store':
        if (useToy(t, -1)) this.tell('Back in the toy box')
        break
      case 'toy-tap':
        if (t.toy?.tap(t)) this.event.watchToy()
        return
      case 'invite-toy':
      case 'float-toy': {
        if (v.page !== 'pool' || !owns(k.toys, v.plot)) return
        if (t.play || k.preview !== null || k.editing) {
          this.tell('Return to your reef first.')
          return
        }
        const visiting = action === 'invite-toy'
        if (visiting) {
          if (!f.swimming) {
            this.tell('Choose a fish in your reef.')
            return
          }
          if (t.feeding || f.meal || f.eating > 0) {
            this.tell('Let them finish eating first.')
            return
          }
          if (busyWith(t, f) || t.change) {
            this.tell(f.profile.name + ' is on a visit. Try again in a moment.')
            return
          }
        }
        useToy(t, v.plot)
        if (visiting && !t.toy?.invite(t, f)) {
          this.tell('Try another swimmer.')
          return
        }
        this.event.watchToy()
        return
      }
      case 'sky-mode':
        v.starMode = +id
        break
      case 'sky-start': {
        const [mode, a, b, desired] = id.split('-').map(Number)
        if (
          k.egg ||
          k.newborn !== null ||
          v.page !== 'sky-plan' ||
          !t.roster[a] ||
          !t.roster[b] ||
          k.restriction(t.roster[a], t.roster[b])
        )
          return
        if ((mode && !k.stock.charm) || (desired && k.garden.pearls < wishPrice)) return
        this.go('nursery', { pair: [a, b], charm: !!mode, desired })
        return
      }
      case 'sky-pair': {
        if (k.egg || k.newborn !== null || v.page !== 'sky-plan') return
        const mode = v.starMode ?? 0
        const match = starPlan(t, v.plot, starMethods[mode]).find((m) => m.a.id + '-' + m.b.id === id)
        if (!match || (mode && !k.stock.charm) || (match.wish && k.garden.pearls < wishPrice)) return
        this.go('nursery', {
          pair: [match.a.id, match.b.id],
          charm: mode > 0,
          desired: match.wish,
          trackStar: v.plot
        })
        return
      }
      case 'untrack-sky':
        v.trackStar = undefined
        break
      case 'save-sky':
        button.disabled = true
        void saveSky(
          t,
          v.page === 'stars' ? undefined : v.plot,
          v.page === 'sky' ? starFish(t, v.plot, v.fish) : undefined
        )
          .then(() => {
            if (this.view === v) this.tell('Night sky saved · 4K PNG', true)
          })
          .catch(() => {
            if (this.view === v) this.tell('Could not save the picture. Try another browser.')
          })
          .finally(() => {
            button.disabled = false
          })
        return
      case 'island':
        if (places[+id]) this.go('atlas', { port: +id })
        return
      case 'chart-pin':
      case 'chart-next': {
        const offset = (v.port + Number(id) + places.length) % places.length
        const island = action === 'chart-next' ? offset : +id
        if (places[island]) {
          v.port = island
          this.render()
        }
        return
      }
      case 'souvenir':
        this.go('souvenir', { port: +id })
        return
      case 'pick-guide': {
        const parent = this.stack.at(-1)
        if (parent?.page === 'souvenir' && t.roster[+id]) {
          parent.fish = +id
          this.back()
        }
        return
      }
      case 'stamp-island': {
        if (v.page === 'souvenir' && v.port === +id && stamp(t, v.port, f)) {
          v.scroll = 0
          v.focus = 'save-port|||'
          this.render(false)
          this.event.reward()
          this.tell(souvenirs[v.port] + ' unlocked · +12 XP', true)
        }
        return
      }
      case 'travel-hat': {
        const m = markAt(k, +id)
        if (m) {
          const actor = t.roster[m.fish]
          const hat = islandHat(+id)
          k.wear(actor, actor.profile.hat === hat ? -1 : hat)
          this.tell(
            actor.profile.hat === hat
              ? actor.profile.name + ' is wearing the ' + souvenirs[+id].toLowerCase() + '!'
              : 'Hat put away',
            true
          )
        }
        break
      }
      case 'challenge':
        if (id === 'feed') {
          if (t.feed(0, 1.4)) {
            this.event.reward()
            this.tell('Food scattered · Your fish are on their way!', true)
          } else this.tell('Food is still in the water')
          break
        }
        if (id === 'pat' || id === 'friend') {
          this.go('fish')
          return
        }
        this.jump(id)
        return
      case 'save-port': {
        const node = this.box.querySelector<HTMLImageElement>('.island-post')
        if (
          node &&
          downloadProof(node, 'Coral-Haven-' + places[v.port].name.replaceAll(' ', '-') + '-Postcard.png')
        )
          this.tell('Postcard ready · PNG', true)
        return
      }
      case 'save-atlas':
        button.disabled = true
        void saveMap(t)
          .then(() => {
            if (this.page === 'passport') this.tell('Island map ready · PNG', true)
          })
          .catch(() => this.tell('Could not save this picture. Try another browser.'))
          .finally(() => (button.disabled = false))
        return
      case 'party': {
        const who = t.roster[+id]
        if (who) this.go('party', { fish: who.id, party: t.roster.length < 3 ? undefined : invitation(t, who) })
        return
      }
      case 'seat':
        if (v.party?.open) this.go('invite', { seat: +id ? 1 : 0 })
        return
      case 'party-pick':
        if (v.party && inviteGuest(t, f, v.party, v.seat ?? 0, +id)) this.back()
        return
      case 'icing':
        if (v.party?.open && Number.isInteger(+id) && +id >= 0 && +id < 4) v.party.photo.icing = +id
        break
      case 'wish-party':
        if (v.party && k.celebrate(f, v.party)) {
          this.event.partySong(f)
          v.scroll = 0
          v.focus = 'party-save|||'
          this.render(false)
          this.tell('Wish made · Photo added!', true)
        }
        return
      case 'party-replay':
        if (v.party && !v.party.open) {
          v.party.start = t.frameTime
          this.event.partySong(f)
          this.tell('Party replay')
        }
        return
      case 'party-photo':
        if (f.profile.parties?.[+id]) {
          v.party = invitation(t, f, +id)
          v.focus = (+id === 0 ? 'party-save' : 'party-photo') + '|||'
          this.render(false)
        }
        return
      case 'party-save':
        if (v.party && !v.party.open)
          void saveParty(t, f, v.party)
            .then(() => {
              if (this.page === 'party') this.tell('Party photo saved · PNG', true)
            })
            .catch(() => this.tell('Unable to save this picture. Try another browser.'))
        return
      case 'kept':
        if (!moments.includes(id as EventId)) return
        v.milestone = id as EventId
        v.scroll = 0
        v.focus = 'save-page|||'
        this.editing = false
        this.render(false)
        return
      case 'save-page':
        if (!v.milestone) return
        void savePage(t, f, v.milestone)
          .then(() => {
            if (this.page === 'scrapbook') this.tell('Scrapbook saved · PNG', true)
          })
          .catch(() => this.tell('Unable to save this picture. Try another browser.'))
        return
      case 'map-save': {
        const shown = this.pageTree
        if (shown)
          void shown
            .save()
            .then((format) => {
              if (this.pageTree === shown) this.tell('Family tree · ' + format + ' ready', true)
            })
            .catch(() => {
              if (this.pageTree === shown) this.tell('Could not save the tree. Try another browser.')
            })
        return
      }
      case 'path-gene':
        v.map!.gene = id === 'all' ? null : (id as Gene)
        v.map!.side = 0
        break
      case 'path-side':
        v.map!.side = v.map!.side ? 0 : 1
        break
      case 'lookback': {
        const span = spans.find((s) => s === +id)
        if (span) {
          v.chart!.span = span
          v.chart!.at = null
        }
        break
      }
      case 'measure':
        v.chart!.metric = +id
        break
      case 'now':
        v.chart!.at = null
        showChart(this.box, t, v.chart!)
        return
      case 'winners':
        this.event.winners()
        return
      case 'show':
        this.go('contest', { show: +id, offset: 0 })
        return
      case 'nominate':
        this.go('nominate', { fish: +id })
        return
      case 'award': {
        const previous = this.stack.at(-1)
        if (previous?.page !== 'contest' || !k.enterShow(+id, f)) return
        previous.scroll = 0
        previous.focus = ''
        this.back()
        this.tell(f.profile.name + ' · +' + themes[+id].pay + ' shells', true)
        return
      }
      case 'pin': {
        if (!k.wearRibbon(+id)) return
        this.tell('Ribbon updated')
        break
      }
      case 'print-ribbon': {
        const node = this.box.querySelector<HTMLImageElement>('#diploma')
        if (node && downloadProof(node, 'Coral-Haven-Ribbon-' + (+id + 1) + '.png'))
          this.tell('Award portrait ready · PNG', true)
        else this.tell('Portrait is still drawing. Try again in a moment.')
        return
      }
      case 'pair-show':
        this.go('match-show', { show: +id, showMode: 0 })
        return
      case 'show-mode':
        v.showMode = +id
        break
      case 'show-pair': {
        const [a, b] = id.split('-').map(Number)
        if (k.egg || k.newborn !== null || k.restriction(t.roster[a], t.roster[b])) return
        const charm = !!v.showMode,
          desired = v.showMode === 2 ? (themes[v.show!].rules.find((q) => q.key === 'glow')?.value ?? 0) : 0
        if ((charm && !k.stock.charm) || (desired && k.garden.pearls < wishPrice)) return
        this.go('nursery', { pair: [a, b], charm, desired, trackShow: v.show })
        return
      }
      case 'untrack-show':
        v.trackShow = undefined
        break
      case 'quilts':
        this.go('quilts', { plot: quiltNumber(k.patchwork), pickFabric: 0 })
        return
      case 'change-quilt':
        v.plot += Number(id)
        v.scroll = 0
        this.render(false)
        return
      case 'fabric':
        v.pickFabric = +id
        break
      case 'save-quilt': {
        const node = this.box.querySelector<HTMLImageElement>('#quilt')
        if (node && downloadProof(node, 'Coral-Haven-Quilt-' + v.plot + '.png'))
          this.tell('Wallpaper ready · PNG', true)
        return
      }
      case 'skip-note':
        swapNote(t, +id)
        break
      case 'stitch':
        if (stitch(t, +id)) {
          const finished = k.patchwork.made % patchesPerQuilt === 0
          if (finished) this.go('quilts', { plot: quiltNumber(k.patchwork), pickFabric: 0 })
          else this.render()
          this.tell(
            finished
              ? 'Quilt complete! · +1 star charm'
              : 'Patch sewn! · +' + patchShells + ' shells · +' + patchXp + ' XP',
            true
          )
        }
        return
      case 'favor': {
        const n = k.patchwork.notes[+id]
        if (!n || n.done) return
        const subject = t.roster[n.fish]
        if (!subject?.swimming) {
          this.render()
          return
        }
        switch (n.kind) {
          case 'visit':
            this.event.outing(subject, n.target)
            return
          case 'swim':
            this.event.together(subject, t.roster[n.target])
            return
          case 'play':
            this.event.play(subject, key)
            return
          case 'taste':
            this.go('cafe', { fish: n.fish, mix: recipes[n.target].mix.slice() })
            return
          case 'hat':
            k.wear(subject, n.target)
            break
          case 'pat':
            k.pat(subject)
            break
        }
        break
      }
      case 'parade-mode': {
        if (!k.parade.home && paradeModes.includes(id as ParadeMode)) k.parade.mode = id as ParadeMode
        break
      }
      case 'parade-timer': {
        if (turnLengths.includes(+id)) {
          k.parade.interval = +id
          k.parade.elapsed = 0
        }
        break
      }
      case 'parade-size': {
        if (!k.parade.home && groupSizes.includes(+id)) k.parade.limit = +id
        break
      }
      case 'parade-check': {
        const r = k.parade
        if (r.home || !k.schools.groups[+id]) return
        if (r.omit.includes(+id)) r.omit = r.omit.filter((i) => i !== +id)
        else r.omit.push(+id)
        break
      }
      case 'parade-next':
      case 'parade-start': {
        if (changeSchool(t, action === 'parade-start')) {
          this.event.moved()
          this.event.watchRoute()
        } else if (t.feeding) this.tell('Let the fish finish eating first.')
        else if (!k.parade.home && action === 'parade-next') {
          this.render(false)
          this.tell('Parade finished. Pick a different school.')
        } else this.tell('Finish watching this fish first.')
        return
      }
      case 'parade-end': {
        if (finishParade(t, id === 'restore')) {
          this.event.moved()
          this.event.close()
          this.event.notify(
            id === 'restore' ? 'Welcome home · Parade ended' : 'Parade ended · Original group in My schools'
          )
        }
        return
      }
      case 'edit-school':
        this.go('swimmers', { draft: openDraft(t, +id) })
        return
      case 'show-school':
      case 'show-draft': {
        const g = action === 'show-draft' ? v.draft! : +id < 0 ? k.schools.previous : k.schools.groups[+id]
        if (g && t.showSchool(g)) {
          this.event.moved()
          this.event.close()
          this.event.notify(t.fish.length + ' swimming · Previous group in My schools')
        }
        return
      }
      case 'join-school':
        k.schools.join = !!+id
        k.version++
        break
      case 'save-school': {
        const g = v.draft!
        if (fileSchool(t, g.index, g)) {
          this.back()
          this.tell(k.schools.groups[g.index].name + ' saved · ' + g.members.length + ' fish', true)
        } else
          this.tell(
            g.index >= maxSchools ? 'All school slots are in use.' : 'Choose a name and at least one fish.'
          )
        return
      }
      case 'remove-school':
        v.draft!.remove = !v.draft!.remove
        v.scroll = 0
        this.render(false)
        return
      case 'confirm-school':
        if (v.draft?.remove && unfileSchool(t, v.draft.index)) {
          v.draft.remove = false
          this.back()
          this.tell('Group removed · All fish kept')
        }
        return
      case 'school-scene': {
        const cycle = [null, ...k.places]
        v.draft!.place = cycle[(cycle.indexOf(v.draft!.place) + 1) % cycle.length]
        break
      }
      case 'pick-swimmer':
        toggleMember(v.draft!, +id, t.roster.length)
        break
      case 'school-preset': {
        const members = selection(t, id as Preset)
        v.draft!.members = members.slice(0, maxSwimmers)
        if (members.length > maxSwimmers)
          this.tell('First ' + maxSwimmers + ' of ' + members.length + ' selected')
        v.group = 'All'
        v.query = ''
        v.scroll = 0
        v.offset = 0
        this.render(false)
        return
      }
      case 'picked-only':
        v.group = v.group === 'All' ? 'Chosen' : 'All'
        v.offset = 0
        v.scroll = 0
        this.render(false)
        return
      case 'kin-group':
        this.go('kin', { group: id })
        return
      case 'compare':
        this.go('compare', { against: +id, offset: 0 })
        return
      case 'kin-pair':
        if (!k.egg && k.newborn === null && !linkIndex(t.roster, f.id)[+id])
          this.go('nursery', { pair: [f.id, +id], charm: false, desired: 0 })
        return
      case 'trace-key':
      case 'trace-side':
      case 'trace-dir':
        v.trace =
          action === 'trace-key'
            ? { ...v.trace, key: id as Gene }
            : action === 'trace-side'
              ? { ...v.trace, slot: +id as 0 | 1 }
              : { ...v.trace, forward: !!+id }
        v.offset = 0
        v.scroll = 0
        this.render(false)
        return
      case 'continue-trace': {
        const [fish, slot] = id.split('-').map(Number)
        if (fish === f.id) this.go('traits')
        else
          this.go('trace', {
            fish,
            offset: 0,
            trace: { key: v.trace.key, slot: slot as 0 | 1, forward: v.trace.forward }
          })
        return
      }
      case 'see-room':
        t.eco.prefs.sunroom = true
        this.event.watchRoute()
        return
      case 'treasure':
        this.go('treasure', { plot: +id })
        return
      case 'frame-fish':
        if (picture(t, +id)) {
          this.back()
          this.tell(t.roster[+id].profile.name + ' framed!', true)
        }
        return
      case 'buy-toy':
        if (purchaseTreasure(k, v.plot)) this.tell(treasures[v.plot].name + ' is yours! · +5 XP', true)
        break
      case 'mount-toy':
      case 'put-away': {
        const remove = action === 'put-away'
        if ((id === 'left' || id === 'right') && displayTreasure(t, remove ? -1 : v.plot, id)) {
          this.tell(remove ? 'Back in your collection' : 'Placed on the ' + id + '!', !remove)
        }
        break
      }
      case 'jump':
        this.jump(id)
        return
      case 'go':
        this.menu(id as Page)
        return
      case 'album-order': {
        if (!orders.includes(id as Order)) return
        this.order = id as Order
        const before = this.stack.at(-1)
        if (before?.page === 'myfish') {
          before.offset = 0
          before.scroll = 0
        }
        this.back()
        return
      }
      case 'card-section':
        v.selectedCard = { key: id as Gene, choice: 0, slot: 0 }
        v.scroll = 0
        this.render(false)
        return
      case 'open-card':
        this.go('card', { selectedCard: { key: v.selectedCard?.key ?? 'color', choice: +id, slot: 0 } })
        return
      case 'find-card':
        this.go('myfish', { selectedCard: { ...v.selectedCard!, slot: +id as 0 | 1 } })
        return
      case 'clear-card':
        v.selectedCard = null
        v.offset = 0
        v.scroll = 0
        this.render(false)
        return
      case 'plan-card': {
        if (k.egg || k.newborn !== null || !v.selectedCard) {
          this.menu('nursery')
          return
        }
        const { key, choice } = v.selectedCard
        const wish = { pinned: false, target: { key, choice } }
        this.go('nursery', { pair: pairDefaults(t), wish, desired: 0, charm: false })
        this.go('planner')
        return
      }
      case 'lesson':
        this.go('lesson', { chapter: +id })
        return
      case 'contents': {
        if (this.stack.at(-1)?.page === 'handbook') this.back()
        else this.go('handbook')
        return
      }
      case 'glow-book':
        this.go('progress', { tab: 'Glows' })
        return
      case 'earn':
        this.go('progress', { tab: 'Goals' })
        return
      case 'gift': {
        if (k.gift(+id)) {
          const type = visitors[+id][3]
          this.tell(
            '+' +
              (type === 'bites' ? '3 berry bites' : type === 'cocoa' ? '1 cozy cocoa' : '1 star charm') +
              (k.life?.single ? ' · +5 shells · +4 XP' : ' · +20 shells · +15 XP'),
            true
          )
        }
        break
      }
      case 'invite':
        if (k.invite(+id)) {
          this.event.close()
          this.event.notify(visitors[+id][0] + ' is on the way!')
        }
        return
      case 'office':
        this.go('garden', { tab: 'Pearl post' })
        return
      case 'guests':
        this.go('progress', { tab: 'Guests' })
        return
      case 'parcel':
        this.go('parcel', { plot: +id })
        return
      case 'pack': {
        const sent = k.pack(+id)
        if (sent) {
          v.scroll = 0
          this.render(false)
          this.tell(
            'Parcel delivered! · ' + (sent.discovery ? 'New recipe · +5 shells · +17 XP' : '+10 XP'),
            true
          )
          return
        }
        break
      }
      case 'postcard': {
        const favorite = t.roster.find((r) => r.profile.favorite)
        this.go('post', {
          print: 'Portrait',
          fish: favorite?.id ?? v.fish,
          scene: k.place,
          smile: true,
          seal: +id
        })
        return
      }
      case 'stamp': {
        const choices = [-1, ...k.stamps.map((m) => m.id)]
        v.seal = choices[(choices.indexOf(v.seal) + 1) % choices.length]
        break
      }
      case 'workshop':
        this.go('garden', { tab: 'Workshop' })
        return
      case 'beds':
        this.go('garden', { tab: 'Garden' })
        return
      case 'plant-slot':
        this.go('bedswap', { plot: +id })
        return
      case 'cutting':
        this.go('cutting', { plot: +id })
        return
      case 'plant-first':
        if (k.meadow.slots.every((n) => n === -1)) {
          for (const n of [0, 1, 2]) k.transplant(n, n)
          this.tell('Three cuttings planted!', true)
        }
        break
      case 'plant-care':
        if (k.growCuttings(true)) this.tell('A little boost for the garden!', true)
        break
      case 'start-mix':
      case 'add-cut':
      case 'put-cut': {
        const mix = action === 'start-mix'
        const byLocation = action === 'add-cut'
        const n = byLocation ? +id : v.plot
        let slot = byLocation ? v.plot : +id
        if (!byLocation && slot === -1) slot = k.meadow.slots.indexOf(n)
        const change = mix ? k.prepareCross(v.plot) : k.transplant(slot, +id === -1 ? -1 : n)
        if (!change) return
        while (this.page !== 'meadow' && this.stack.length) this.back()
        this.tell(mix ? 'Growing together!' : +id < 0 ? 'Plant stored' : plants[n].name + ' planted!', true)
        return
      }
      case 'garden-tab':
        v.tab = id
        v.scroll = 0
        this.render(false)
        return
      case 'helper-friends':
        if (k.helpers.some((h) => h.id === +id)) this.go('team', { fish: firstGuest(t, +id), plot: +id })
        return
      case 'invite-fish':
        v.fish = t.fish[(t.fish.indexOf(f) + t.fish.length + (+id < 0 ? -1 : 1)) % t.fish.length].id
        break
      case 'watch-helpers':
        if (!this.event.watchTeam(f, v.plot))
          this.tell(
            t.feeding
              ? 'Let the fish finish eating.'
              : t.change
                ? 'Wait for this school to settle.'
                : 'Choose an active helper and a fish in the reef.'
          )
        return
      case 'new-coat':
        chooseColor(t, v.plot, +id)
        break
      case 'adopt-helper':
        if (hire(t, +id)) this.tell('Welcome, ' + helpers[+id].name + '! · +8 XP', true)
        break
      case 'coat':
      case 'helper-rest':
        helperAction(t, +id, action === 'coat' ? 'coat' : 'rest')
        break
      case 'garden-plant': {
        const before = k.shells
        if (k.plant()) {
          k.settle()
          this.tell(bedNames[+id] + ' planted! · +' + (k.shells - before) + ' shells', true)
        }
        break
      }
      case 'colors':
        this.go('colors', { plot: +id })
        return
      case 'shade':
        if (k.recolor(v.plot, +id)) this.tell(coralColors[+id][0] + ' · Color changed!')
        break
      case 'tend':
        if (k.tend(+id)) this.tell(bedNames[+id] + ' is growing!', true)
        break
      case 'gather': {
        const n = k.gather()
        if (n) this.tell('+' + n + (n === 1 ? ' pearl' : ' pearls') + ' · +' + n * 3 + ' XP', true)
        break
      }
      case 'plan':
        this.go('plan', { plot: +id })
        return
      case 'craft':
        if (k.craft(+id)) this.tell(projects[+id].name + ' crafted! · +8 XP', true)
        break
      case 'progress-tab':
        v.tab = id
        break
      case 'fish-aisle':
        v.aisle = id as Aisle
        v.scroll = 0
        this.render(false)
        return
      case 'category':
        v.category = id as Category
        break
      case 'sketch-gene':
        v.editingGene = id as Gene
        break
      case 'pick-card': {
        const key = v.editingGene
        if (v.page === 'carrier') v.orderCard = { key, choice: +id }
        else {
          v.dream = copySketch(v.dream)
          v.dream.picks[genes.indexOf(key)] = +id
        }
        break
      }
      case 'carrier':
        if (v.offer.fish) this.go('carrier', { editingGene: v.orderCard?.key ?? 'color' })
        return
      case 'order-reset':
        v.orderCard = undefined
        break
      case 'apply-order': {
        const previous = this.stack.at(-1)
        if (previous?.page === 'item' && previous.offer === v.offer) {
          previous.orderCard = v.orderCard
          this.back()
        }
        return
      }
      case 'order-idea': {
        const idea = dreamPlan(t, v.dream).orders.find((s) => s.p.id === id)
        if (idea) this.go('item', { offer: idea.p, category: 'Fish', orderCard: idea.order })
        return
      }
      case 'new-idea': {
        for (let n = 0; n < 12; n++) {
          const d = newIdea(t, ++this.idea, v.dream.kind)
          if (!sameSketch(d, v.dream)) {
            v.dream = d
            break
          }
        }
        v.editingGene = genes[v.dream.picks.findIndex((n) => n >= 0)] ?? 'color'
        break
      }
      case 'blank-sketch':
        this.go('dreams', { dream: { kind: v.dream.kind, picks: genes.map(() => -1) }, editingGene: 'color' })
        return
      case 'sketch-as': {
        const previous = this.stack.at(-1)
        if (previous?.page === 'dreams' && species[+id]) {
          previous.dream = { ...previous.dream, kind: +id }
          previous.scroll = 0
          this.back()
        }
        return
      }
      case 'choose-sketch':
        if (k.dreams[+id]) this.go('dream-plan', { dream: k.dreams[+id] })
        return
      case 'from-fish':
        this.go('dreams', { dream: dreamOf(t.roster[+id]), editingGene: 'color' })
        return
      case 'pin-sketch':
        if (k.pin(v.dream)) this.tell('Sketch pinned! · ' + k.dreams.length + ' saved', true)
        break
      case 'unpin':
        this.go('unpin-sketch')
        return
      case 'remove-pin':
        if (k.unpin(v.dream)) {
          this.back()
          this.tell('Sketch unpinned')
        }
        return
      case 'sketch-plan':
        if (validDream(v.dream)) this.go('dream-plan')
        return
      case 'revise-dream':
        if (this.stack.at(-1)?.page === 'dreams') this.back()
        else this.go('dreams', { editingGene: 'color' })
        return
      case 'check-plan': {
        const plan = id === 'egg' ? k.egg?.plan : t.roster[+id].profile.plan
        if (plan) this.go('dream-plan', { dream: plan.goal })
        return
      }
      case 'review-dream':
        if (v.trackDream) this.go('dream-plan', { dream: v.trackDream.goal })
        return
      case 'dream-pair':
      case 'dream-step': {
        const [x, y, method] = id.split('-'),
          a = +x,
          b = +y
        const charm = method !== 'natural',
          desired = method === 'wish' ? v.dream.picks[4] : 0
        if (
          k.egg ||
          k.newborn !== null ||
          k.restriction(t.roster[a], t.roster[b]) ||
          (charm && !k.stock.charm) ||
          (desired && k.garden.pearls < wishPrice)
        )
          return
        const choice = dreamPlan(t, v.dream)
        const route = choice.route
        const bridge = action === 'dream-step'
        if (
          bridge
            ? !route || route.order[0].id !== a || route.order[1].id !== b
            : !choice.pairs.some((p) => p.a.id === a && p.b.id === b && p.method === method)
        ) {
          this.render()
          this.tell('Pairs updated. Pick again.')
          return
        }
        const trackDream = { goal: v.dream, carry: bridge ? route?.carry[0] : undefined }
        this.go('nursery', { pair: [a, b], charm, desired, trackDream })
        return
      }
      case 'item':
      case 'restock':
        this.visitShop(id)
        return
      case 'buy':
        this.buy(button)
        return
      case 'preview-season':
        this.event.preview(mill, +id)
        return
      case 'preview':
        this.event.preview(+id)
        return
      case 'travel':
        if (k.travel(+id)) {
          this.event.close()
          this.event.moved()
          this.event.notify('Welcome to ' + places[+id].name + '!')
        }
        return
      case 'moment-print': {
        const m = k.moments.find((r) => r.spot === +id)
        if (m) this.go('post', { print: 'Story', fish: m.fish, plot: m.spot, scene: m.place, smile: true })
        return
      }
      case 'spot-info':
        this.go('spot', { plot: +id, fromLog: v.page === 'moments' })
        return
      case 'pin-spot':
        if (f.profile.spot === +id) delete f.profile.spot
        else f.profile.spot = +id
        k.version++
        break
      case 'field-print':
        this.go('fieldprint', {
          printSize: v.page === 'field' ? 'Wide' : 'Card',
          plot: v.page === 'field' ? -1 : v.plot
        })
        return
      case 'field-size':
        v.printSize = id as PrintSize
        this.render(true)
        return
      case 'save-field': {
        button.disabled = true
        void saveField(t, v.printSize!, v.plot)
          .then(() => {
            if (this.view === v) this.tell('Field notes ready · PNG', true)
          })
          .catch(() => {
            if (this.view === v) this.tell('Could not save the picture. Try another browser.')
          })
          .finally(() => {
            button.disabled = false
          })
        return
      }
      case 'field-kind':
        this.go('fieldnote', { plot: +id })
        return
      case 'watch-habit': {
        const subject = t.roster[+id]
        if (!subject?.swimming) {
          this.tell('Move this fish to the reef first.')
          return
        }
        if (t.play) {
          this.tell('Finish star toss to watch.')
          return
        }
        this.event.outing(subject, 'habit')
        return
      }
      case 'outing':
        this.event.outing(f, +id)
        return
      case 'wild':
        k.wildlife(id as Pattern)
        break
      case 'every':
        k.rotateEvery(+id)
        break
      case 'include':
        k.includeScene(+id)
        break
      case 'skip-scene':
        if (k.nextScene()) {
          this.event.close()
          this.event.moved()
          this.event.notify(places[k.place].name)
        }
        return
      case 'show-scenes':
        this.go('shop', { category: 'Scenes' })
        return
      case 'calendar':
        if (calendars.includes(id as Calendar)) t.eco.prefs.season = id as Calendar
        break
      case 'year-cycle':
        t.eco.prefs.season = 'Reef'
        t.eco.prefs.clock = 'Cycle'
        this.tell('Reef calendar running')
        break
      case 'phase':
        if (validPhase(+id)) t.eco.prefs.phase = +id
        break
      case 'bloom-night':
        t.eco.prefs.phase = 4
        t.eco.setHour(22)
        this.tell('Full moon · Clock held at 10 PM')
        break
      case 'moon-cycle':
        t.eco.prefs.phase = -1
        t.eco.prefs.clock = 'Cycle'
        this.tell('Moon and day cycles running')
        break
      case 'watch-route':
        this.event.watchRoute()
        return
      case 'arrange':
        this.event.arrange()
        return
      case 'place':
        this.event.position(+id)
        return
      case 'hide-decor': {
        const decor = k.cabinet.find((d) => d.index === +id)
        if (decor) {
          decor.shown = false
          k.version++
        }
        this.tell(
          'Stored in the ' + (+id >= shopDecorCount ? 'workshop' : 'shop') + '. Place it again for free.'
        )
        break
      }
      case 'wear-pick':
        this.go('wear')
        return
      case 'put-on':
        k.wear(t.roster[+id], v.offer.art)
        this.go('fish', { fish: +id })
        this.tell(v.offer.name + ' equipped!', true)
        return
      case 'hat':
        k.wear(f, +id)
        break
      case 'name-baby':
        this.go('fish', { fish: +id }, true)
        return
      case 'pick-buddy': {
        const other = t.roster[+id]
        if (beBuddies(t, f, other)) {
          this.back()
          this.tell(f.profile.name + ' and ' + other.profile.name + ' are swim buddies!', true)
        }
        return
      }
      case 'unpair':
        if (separate(t, f)) this.tell('Both friends can choose a new buddy.')
        break
      case 'family-swim':
      case 'bring-family': {
        const child = t.roster[+id],
          family = trio(t, child)
        if (!family) return
        if (!family.every((g) => g.swimming)) {
          if (action === 'family-swim') {
            this.go('reunion', { fish: child.id })
            return
          }
          if (!t.showSchool({ members: family.map((g) => g.id), place: null })) {
            this.tell('Finish playing to bring the family together.')
            return
          }
          this.event.moved()
        }
        if (t.watchFamily(child)) this.event.reunite()
        else this.tell('Finish playing before your family swim.')
        return
      }
      case 'duet': {
        const b = buddyOf(t, f)
        if (b) this.event.together(f, b)
        return
      }
      case 'profile':
        this.go('fish', { fish: +id })
        return
      case 'source':
        this.go('traits', { fish: +id })
        return
      case 'branch':
        this.go('family', { fish: +id })
        return
      case 'favorite':
        f.profile.favorite = !f.profile.favorite
        k.version++
        break
      case 'edit':
        this.editing = !this.editing
        break
      case 'save-name':
        this.saveName()
        return
      case 'slot-fresh':
        void begin().then((choice) => {
          if (!choice) return
          const files = this.event.files
          if (files.switchTo(+id, 'fresh', undefined, choice)) this.event.switched()
          else {
            this.render()
            this.tell(
              files.conflict
                ? 'Another window is saving. Keep a backup before reloading.'
                : 'The saved aquariums changed. Please choose again.'
            )
          }
        })
        return
      case 'slot-open':
      case 'slot-sample':
      case 'slot-copy': {
        const files = this.event.files
        if (files.switchTo(+id, action.slice(5) as OpenMode)) this.event.switched()
        else {
          this.render()
          this.tell(
            files.conflict
              ? 'Another window is saving. Keep a backup before reloading.'
              : 'The saved aquariums changed. Please choose again.'
          )
        }
        return
      }
      case 'pat': {
        const before = k.shells
        if (k.pat(f)) {
          k.settle()
          this.tell(
            f.profile.name +
              ' loved that!' +
              (k.shells > before ? ' · +' + (k.shells - before) + ' shells' : ''),
            true
          )
        }
        break
      }
      case 'flavor':
        if (flavors[+id])
          v.mix = v.mix.includes(+id) ? v.mix.filter((i) => i !== +id) : [...v.mix.slice(-1), +id]
        break
      case 'make':
        if (recipes[+id]) v.mix = recipes[+id].mix.slice()
        break
      case 'serve': {
        const selected = recipeFor(v.mix)
        const first = !k.recipes.includes(selected)
        if (selected === +id && k.serve(f, selected)) {
          const label =
            f.profile.name +
            (favoriteDish(f.profile.genes) === selected ? ' loved the ' : ' enjoyed the ') +
            recipes[selected].name.toLowerCase() +
            '!'
          this.back()
          this.tell(label + (first ? ' · New recipe +5 shells' : ''), true)
          return
        }
        break
      }
      case 'bites':
        if (k.treat(f, 'bites')) {
          if (v.page === 'cafe') this.back()
          else this.render()
          this.tell('A berry bite for ' + f.profile.name + '!', true)
          return
        }
        break
      case 'cocoa':
        if (k.treat(f, 'cocoa')) this.tell(f.profile.name + ' grew up!', true)
        break
      case 'prints':
        this.go('post', { print: id as Print, scene: k.place, smile: false })
        return
      case 'child-print':
        this.go('post', { fish: +id, print: 'Family', scene: k.place })
        return
      case 'print-mode':
        v.print = id as Print
        v.scroll = 0
        this.render(false)
        return
      case 'pose':
        v.smile = !v.smile
        break
      case 'paper':
        v.scene = k.places[(k.places.indexOf(v.scene) + +id + k.places.length) % k.places.length]
        break
      case 'print': {
        const node = this.box.querySelector<HTMLImageElement>('#proof')
        if (node && downloadPrint(node, f, v.print)) this.tell(v.print + ' ready · PNG', true)
        return
      }
      case 'play':
        this.event.play(f, key)
        return
      case 'move':
        this.move()
        return
      case 'swap-fish':
        this.move(t.roster[+id])
        return
      case 'slide': {
        v.offset = Math.max(0, v.offset + Number(id))
        v.scroll = 0
        this.render(false)
        const header = this.scroll?.querySelector<HTMLElement>('.group-tools')
        const target = this.scroll?.querySelector<HTMLElement>('#fish-results .pager,.kin-pager')
        if (target && this.scroll) {
          const adjust = target.getBoundingClientRect().top - this.scroll.getBoundingClientRect().top
          this.scroll.scrollTop += adjust - (header?.offsetHeight ?? 0) - 8
        }
        return
      }
      case 'filter':
        v.group = id
        v.offset = 0
        v.scroll = 0
        this.render(false)
        return
      case 'clear':
        v.query = ''
        break
      case 'claim':
      case 'claim-all': {
        const ready = k.ready.filter((q) => action === 'claim-all' || q.id === id)
        if (!ready.length) return
        const before = k.shells,
          xp = k.xp
        for (const q of ready) k.claim(q.id)
        this.tell('+' + (k.shells - before) + ' shells · +' + (k.xp - xp) + ' XP', true)
        break
      }
      case 'wish-glow': {
        const before = this.stack.at(-1)
        if (before?.page !== 'nursery' || !v.charm || !k.stock.charm) return
        before.desired = +id
        this.back()
        return
      }
      case 'clear-wish':
        v.desired = 0
        break
      case 'resample':
        v.samples++
        break
      case 'wish-key':
        v.wish = { ...v.wish, target: startOf(id as Gene) }
        break
      case 'wish-choice':
        v.wish = { ...v.wish, target: { ...v.wish.target, choice: +id } }
        break
      case 'plus-trait':
        v.wish = { ...v.wish, extra: v.wish.target, target: addWish(v.wish.target) }
        break
      case 'drop-trait':
        v.wish = { ...v.wish, extra: undefined }
        break
      case 'pair-pin':
        v.wish = { ...v.wish, pinned: !v.wish.pinned }
        break
      case 'best-pair': {
        const [a, b] = id.split('-').map(Number)
        const before = this.stack.at(-1)
        if (before?.page !== 'nursery' || k.restriction(t.roster[a], t.roster[b])) return
        before.pair = [a, b]
        before.charm = v.charm
        before.desired = v.desired
        before.wish = v.wish
        this.back()
        return
      }
      case 'parent':
        this.go('parent', { pick: +id as 0 | 1 })
        return
      case 'choose-parent': {
        const next = v.pick === 0 ? pairDefaults(t, t.roster[+id]) : ([v.pair[0], +id] as [number, number])
        if (next[1] >= 0 && k.restriction(t.roster[next[0]], t.roster[next[1]]) && v.pick === 1) return
        const before = this.stack.at(-1)
        if (before) before.pair = next
        this.back()
        return
      }
      case 'match-shop': {
        if (v.page === 'parent' && v.pick === 0) {
          this.go('shop', { category: 'Fish' })
          return
        }
        const match = catalog.find((p) => p.fish?.kind === t.roster[v.pair[0]].kind)
        if (match) this.visitShop(match.id)
        else this.go('shop', { category: 'Fish' })
        return
      }
      case 'breed-with':
        if (!k.egg) k.newborn = null
        this.go('nursery', { pair: pairDefaults(t, f), charm: false, desired: 0, details: true })
        return
      case 'again':
        this.acknowledge()
        v.page = 'nursery'
        v.trackDream = undefined
        v.scroll = 0
        v.pair = pairDefaults(t)
        v.charm = false
        v.desired = 0
        k.version++
        break
      case 'charm':
        v.charm = !!k.stock.charm && !v.charm
        v.desired = 0
        break
      case 'nest-start':
        if (!v.charm && !v.trackDream && k.tendNest(v.pair[0], v.pair[1])) {
          v.scroll = 0
          this.render(false)
          this.event.reward()
          return
        }
        this.tell('Choose any two ready adults without a charm or a breeding plan.')
        break
      case 'nest-stop':
        if (k.stopNest())
          this.tell(
            k.life?.single
              ? k.egg
                ? 'Plan stopped. Your egg will still hatch.'
                : 'Plan stopped. Each tank keeps its natural nesting setting.'
              : k.egg
                ? 'Nesting stopped. Your egg will still hatch.'
                : 'Nesting stopped.'
          )
        break
      case 'breed': {
        const [a, b] = v.pair.map((id) => t.roster[id])
        if (k.start(a, b, v.charm, v.desired, v.trackDream)) {
          v.desired = 0
          v.charm = false
          v.scroll = 0
          this.render(false)
          this.event.reward()
          return
        }
        break
      }
      case 'cuddle':
        if (k.cuddle()) this.event.reward()
        break
    }
    this.render()
  }
  celebrate(message: string) {
    if (this.page === 'arrival' || (this.page === 'nursery' && this.t.keeper.newborn !== null)) return
    this.tell(message)
  }
  refresh() {
    if (this.page === 'booth' || this.page === 'tunes' || this.page === 'find' || this.page === 'windows')
      return
    const t = this.t,
      k = t.keeper,
      f = this.fish
    if (this.pageTree) {
      this.pageTree.resize()
      return
    }
    if (this.page === 'habitats') {
      paintHomes(this.box, t)
      if (this.view.habitat?.watch || this.view.habitat?.camera) return
    }
    if (this.page === 'home' && !this.simple()) refreshPier(this.box, t)
    if (this.page === 'sky') refreshSky(this.box, t, this.view.plot)
    if (this.page === 'atlas') refreshMap(this.box, t, this.view.port)
    if (this.page === 'party') {
      if (this.ageSnapshot !== this.ageState()) this.render()
      else if (this.view.party) partyFrame(this.box, t, f, this.view.party)
      else if (t.roster.length >= 3) this.render()
      return
    }
    if (this.page === 'tides') {
      refreshShore(this.box, t)
      return
    }
    if (this.page === 'history') {
      const second = Math.floor(k.time)
      if (this.lastHeartbeat !== second) {
        this.lastHeartbeat = second
        showChart(this.box, t, this.view.chart!)
      }
      return
    }
    // No list redraws while typing. Keep timers live on stable nodes
    // so mouse, keyboard and touch retain their targets.
    const focused = this.box.querySelector('input:focus')
    if (this.editing || (focused && this.page !== 'parent')) return
    const second = Math.floor(k.time)
    const changed = this.seen !== k.version
    if (changed || second !== this.lastHeartbeat) {
      this.lastHeartbeat = second
      if (!changed && this.page === 'sky-plan') {
        const timer = this.box.querySelector<HTMLElement>('.sky-timer')
        if (timer) timer.textContent = clock(Math.max(0, Math.ceil(Number(timer.dataset.due) - k.time)))
      }
      if (!changed && this.page === 'garden' && this.view.tab === 'Garden') updateGarden(this.box, t)
      if (!changed && this.page === 'garden' && this.view.tab === 'Helpers') updateHelpers(this.box, t)
      if (!changed && (this.page === 'meadow' || this.page === 'cutting')) refreshCuttings(this.box, t)
      // Keep a focused search field mounted while candidates finish resting.
      const redraw = !focused && (changed || this.ageSnapshot !== this.ageState())
      if (redraw) {
        const birth = this.page === 'nursery' && this.ageSnapshot.startsWith('egg') && !k.egg
        if (birth) this.view.scroll = 0
        this.render(!birth)
      }
    }
    if (this.page === 'parent') {
      // Enable a rested candidate in place so live countdowns don't
      // reorder the list under the pointer just before a tap.
      const a = t.roster[this.view.pair[0]]
      this.box
        .querySelectorAll<HTMLButtonElement>('button[data-act=choose-parent]:disabled')
        .forEach((button) => {
          const candidate = t.roster[Number(button.dataset.id)]
          const reason = this.view.pick ? k.restriction(a, candidate) : k.eligible(candidate)
          const label = button.querySelector('.subline')
          if (!reason) button.disabled = false
          const title = reason || species[candidate.kind].name
          if (label && label.textContent !== title) label.textContent = title
        })
    }
    if (this.page === 'nursery' && !k.egg && this.view.pair[1] >= 0) {
      const pair = this.view.pair
      this.changeText('#pair-wait', k.restriction(t.roster[pair[0]], t.roster[pair[1]]))
    }
    if (this.page === 'wildlife') this.changeText('#wild-now', currentWildlife(k))
    if (this.page === 'progress' && this.view.tab === 'Guests' && !k.visit) {
      this.changeText('#next-guest', 'Next visit in ' + clock(secondsLeft(k.nextVisit, k.time)))
    }
    if (this.page === 'fish') {
      const cooldown = secondsLeft(f.profile.petAt + 15, k.time)
      const button = this.box.querySelector<HTMLButtonElement>('[data-act="pat"]')
      if (button && button.disabled !== !!cooldown) button.disabled = !!cooldown
      this.changeText('#pat-label', cooldown ? (this.simple() ? 'Happy' : 'Pat · ' + cooldown + 's') : 'Pat')
      this.changeText('#fullness', Math.round(f.energy * 100) + '%')
      this.changeText('#behavior', f.swimming ? f.behaviour : 'Resting')
      this.changeText('#grow-time', 'Baby · ' + clock(Math.ceil(youthLeft(f.age, !!k.life?.single))))
    }
    if (this.page === 'nursery' && k.egg) {
      const left = secondsLeft(k.egg.due, k.time)
      const wait = secondsLeft(k.egg.cozyAt + 1.8, k.time)
      this.changeText('#seconds', clock(left))
      this.changeText('#cuddle-text', wait ? 'Cuddle · ' + wait + 's' : 'Cuddle · −5s')
      const button = this.box.querySelector<HTMLButtonElement>('[data-act="cuddle"]')
      if (button && button.disabled !== !!wait) button.disabled = !!wait
      const bar = this.box.querySelector<HTMLElement>('.egg-progress b')
      if (bar)
        bar.style.width =
          (100 * (1 - (k.egg.due - k.time) / (k.egg.duration ?? nurserySeconds))).toFixed(1) + '%'
      if (k.egg.nestStory) {
        const figure = this.box.querySelector<HTMLElement>('#hatching')
        const stage = eggStage(left, k.egg.duration)
        if (figure && Number(figure.dataset.stage) !== stage) {
          figure.dataset.stage = String(stage)
          figure.innerHTML = nestArt[stage].svg('charm roe')
        }
      } else if (!this.showingCrack && left < 12) {
        this.box.querySelector('#hatching')!.innerHTML = motif('crack')
        this.showingCrack = true
      }
    }
  }
  private changeText(selector: string, value: string) {
    const node = this.box.querySelector(selector)
    if (node && node.textContent !== value) node.textContent = value
  }
}
