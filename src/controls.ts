import { chapters, gentle, lakeHint, forecast, forecastKey } from './lakeside.ts'
import { prepareViews } from './scenery-cache.ts'
import type { FloatToy } from './toywater.ts'
import { changeSchool } from './parade.ts'
import { RoomOverlay } from './roomview.ts'
import { drawSetup, installDesktop } from './installation.ts'
import { plants, careWait, canTend } from './meadow.ts'
import { subtitle } from './tour.ts'
import { SongEditor } from './songbook.ts'
import { Booth } from './booth.ts'
import { helperAction, helpers } from './helpers.ts'
import { readyPatches } from './patchwork.ts'
import { RoomEditor } from './arrange.ts'
import { markup, clockText, weatherIcon } from './chrome.ts'
import { icon } from './icons.ts'
import { art } from './art.ts'
import { panelContent } from './panels.ts'
import { cover, player } from './music-panel.ts'
import { renderTheme } from './tunefile.ts'
import { ScoreListener } from './score-events.ts'
import type { Panel as Classic } from './panels.ts'
import type { ReefScreen } from './screen.ts'
import { takePhoto, saveGameFile, download } from './files.ts'
import type { ReefFiles } from './files.ts'
import { Book, gamePage } from './book.ts'
import type { BookRoot } from './book.ts'
import { decorSprites, motif } from './keepsakes.ts'
import { mill, seasons } from './seasons.ts'
import { places } from './scenery.ts'
import { diameter } from './layout.ts'
import { vessels } from './journey.ts'
import { occupancy, projectNeeds, completeSanctuary } from './estates.ts'
import { allFinds } from './shallows.ts'
import { exhibits, exhibitCount, suggest } from './exhibits.ts'
import { photograph } from './study.ts'
import { decorations, catalog } from './catalog.ts'
import { playReward, starGoal } from './toss.ts'
import { secondsLeft } from './keeper.ts'
type Panel = Classic | BookRoot
import type { Clock, Weather, Quality, TourMode, Music } from './ecology.ts'
import { DeskOverlay, SleepTimer, localReading } from './desk.ts'
import type { Preferences } from './ecology.ts'
import { ReefAudio } from './audio.ts'
import { clamp, viewHeight } from './math.ts'
import { species } from './species.ts'
import { navigate, Pad, touchSurface } from './navigation.ts'
import type { PadAction } from './navigation.ts'
import type { Fish, Tank } from './tank.ts'
import type { Friend, Particles } from './particles.ts'
import type { View } from './camera.ts'

const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const all = (selector: string) => document.querySelectorAll<HTMLElement>(selector)
function content(el: HTMLElement | null, text: string) {
  if (el && el.textContent !== text) el.textContent = text
}
function attribute(el: HTMLElement, key: string, value: string | boolean) {
  if (el.getAttribute(key) !== String(value)) el.setAttribute(key, String(value))
}
function picture(el: HTMLElement, key: string, paint: string) {
  if (el.dataset.picture !== key) {
    el.innerHTML = paint
    el.dataset.picture = key
  }
}
const percent = (x: number) => String(Math.round(x * 100))
const selectedButton = (el: HTMLElement) => el.closest<HTMLButtonElement>('button')
const titles: Partial<Record<Panel, string>> = { light: 'Lighting', weather: 'Weather', ecosystem: 'Ecosystem' }
type Surface = {
  readonly frame: HTMLCanvasElement
  view: View
  particles: Particles
  resize: () => void
  render: (dt: number) => void
}

export class Controls {
  tank: Tank
  display: Surface
  view: View
  audio = new ReefAudio()
  screen: ReefScreen
  panel: Panel | null = null
  selected: Fish | null = null
  private finderBack?: () => void
  private menuOrigin: 'find' | 'home' = 'find'
  private box: HTMLElement
  private book: Book
  private files: ReefFiles
  private inPlay = false
  private score = 0
  private placing = -1
  private marker = { x: 0, y: 0 }
  private currencyStamp = -1
  private canvas: HTMLCanvasElement
  private anchor: HTMLButtonElement | null = null
  private toastTimer = 0
  private refreshAt = 0
  private lastActive = performance.now()
  private resting = false
  private desk = new DeskOverlay(document)
  private room = new RoomOverlay()
  private bedtime = new SleepTimer()
  private delay = 0
  private asleep = false
  private manual = false
  private didGesture = false
  private findTime = 0
  private hovered: Fish | Friend | null = null
  private pointer = { x: 0, y: 0 }
  private soundPending = false
  private keepAwake = false
  private screenLock?: WakeLockSentinel
  private locking = false
  private pad = new Pad()
  private editor: RoomEditor
  private onSave: () => void
  constructor(tank: Tank, display: Surface, files: ReefFiles, screen: ReefScreen) {
    this.screen = screen
    this.tank = tank
    this.display = display
    this.view = display.view
    this.files = files
    this.onSave = () => this.files.save()
    this.canvas = $('#ocean')
    const main = $('main')
    main.innerHTML =
      markup() +
      `<div class="tracking glass" hidden>
        <button type="button" data-do="freeze-follow" aria-label="Freeze photo in booth" data-tip="Freeze photo in booth">${icon('Camera', 22)}</button>
        <button type="button" data-do="unfollow" title="Stop following"><span></span>${icon('X', 16)}</button>
      </div>`
    this.box = $('#panel')
    this.editor = new RoomEditor(tank, $('#room'), (save) => {
      this.awake()
      if (save) this.onSave()
      this.refresh()
      this.notify(save ? 'Saved layout · ' + places[tank.keeper.place].name : 'Your layout is unchanged')
    })
    this.book = new Book(this.box, tank, {
      files,
      createSong: (id) =>
        new SongEditor(this.box, tank, id, {
          start: () => {
            void this.sound(true)
          },
          pluck: (pitch) => this.audio.pluck(0.5, tank.eco.night, pitch),
          changed: () => this.onSave()
        }),
      createBooth: () => new Booth(this.box, this.display, this.tank, (message) => this.notify(message)),
      switched: () => this.restoreView(tank.aquarium),
      select: (f) => (this.selected = f),
      moved: () => {
        if (
          (this.view.follow && !this.view.follow.swimming) ||
          (this.view.partner && !this.view.partner.swimming)
        )
          this.view.reset()
      },
      close: () => this.close(),
      notify: (text) => this.notify(text),
      play: (f, key) => this.startPlay(f, key),
      reunite: () => {
        this.close()
        this.view.trackFamily()
      },
      together: (f, b) => {
        if (tank.watchBuddies(f)) {
          this.close()
          this.view.trackPair(f, b)
        }
      },
      watchToy: () => {
        this.close()
        this.view.reset()
        this.notify('Tap or drag the toy · Y opens the toy box', 2500)
      },
      watchStars: (f) => {
        tank.eco.setHour(22)
        tank.keeper.followed()
        this.view.track(f)
        this.close()
        this.notify('10 PM · Resume the cycle in Lighting')
      },
      watchTeam: (f, id) => {
        if (!tank.watchPartners(f, id)) return false
        this.close()
        this.view.trackSpot(f)
        return true
      },
      outing: (f, id) => {
        if (id === 'habit' ? tank.watchHabit(f) : tank.visitSpot(f, id)) {
          this.close()
          this.view.trackSpot(f)
        }
      },
      winners: () => this.startTour('Winners'),
      watchRoute: () => {
        if (this.visiblePage === 'parade') this.view.reset()
        this.close()
        this.rest(true)
      },
      arrange: () => {
        if (!this.editor.open()) return
        this.close()
        this.view.reset()
        this.view.update(3)
      },
      position: (index) => this.startPlace(index),
      preview: (index, season) => this.preview(index, season),
      partySong: (f) => {
        if (this.effects) this.audio.windUp(f)
      },
      frame: () => {
        this.display.render(0)
        return this.display.frame
      },
      reward: () => {
        if (this.effects) this.audio.chirp()
      }
    })
    document.body.classList.toggle('scan', tank.eco.prefs.scanlines)
    // Browsers require an explicit gesture before restarting saved audio.
    this.soundPending = tank.eco.prefs.sound
    main.addEventListener('click', (event) => {
      const b = selectedButton(event.target as HTMLElement)
      if (!b || b.disabled) return
      this.awake()
      if (b.dataset.tone && this.book.song) {
        this.book.song.press(b, event)
        return
      }
      if (this.effects && b.dataset.do !== 'sound' && b.dataset.do !== 'effects') this.audio.menu()
      if (b.dataset.booth && this.book.booth) {
        this.book.booth.press(b.dataset.booth)
        return
      }
      this.command(b, event.detail === 0)
      this.refresh()
      this.onSave()
    })
    main.addEventListener('input', (event) => this.slider(event.target as HTMLInputElement))
    main.addEventListener('change', (event) => {
      const target = event.target as HTMLInputElement
      const file = target.id === 'save-file' && target.files?.[0]
      if (file) {
        void files.inspect(file).then(() => {
          if (this.panel === 'files' && target.isConnected) this.popup('files')
        })
      } else this.onSave()
    })
    main.addEventListener('focusin', () => this.awake())
    window.addEventListener('keydown', (event) => this.key(event))
    document.addEventListener('fullscreenchange', () => this.screenChanged())
    document.addEventListener('webkitfullscreenchange', () => this.screenChanged())
    const visibility = () => {
      if (document.hidden) this.onSave()
      if (!screen.active || this.asleep) this.audio.suspend()
      else if (this.didGesture && tank.eco.prefs.sound && !this.audio.active) void this.sound(true)
      void this.syncLock()
      this.refresh()
    }
    screen.beforeInput = () => {
      if (!this.bedtime.armed) return false
      this.awake()
      screen.hint('Back to the reef')
      return true
    }
    screen.onChange = visibility
    document.addEventListener('visibilitychange', visibility)
    screen.onTreasure = (id) => this.ringTreasure(id)
    screen.onSweep = (u, v, x, y) => {
      if (this.asleep || this.inPlay || this.editor.active || this.placing >= 0 || !innerWidth || !innerHeight)
        return
      this.sweep(u * innerWidth, v * innerHeight, x * innerWidth, y * innerHeight)
    }
    screen.onWater = (u, v) => {
      if (this.asleep || this.inPlay || this.editor.active || this.placing >= 0 || !innerWidth || !innerHeight)
        return
      this.ripple(u * innerWidth, v * innerHeight)
    }
    screen.onKey = (key) => {
      if (key === 'sound') {
        void this.sound(!tank.eco.prefs.sound)
        return
      }
      if (key === 'cat') {
        this.petKitten()
        return
      }
      if (key === 'photo') {
        this.photo(this.screen.roomFrame)
        return
      }
      if (key === 'room') {
        const p = tank.eco.prefs
        p.sunroom = !p.sunroom
        screen.hint(p.sunroom ? 'Sunroom · Tap the cat' : 'Whole reef', 1800)
        this.onSave()
        return
      }
      if (this.editor.active || this.placing >= 0 || tank.keeper.preview !== null || this.inPlay) return
      if (key === 'hold' || key === 'next') {
        if (this.view.tour) this.directTour(key)
        else screen.hint('Press T to start a tour')
        return
      }
      if (key === 'parade') {
        if (gamePage(this.panel)) {
          screen.hint('Close the album to change schools')
          return
        }
        const note = this.paradeNext()
        if (note) screen.hint(note)
        return
      }
      if (key === 'scene') {
        if (gamePage(this.panel)) {
          screen.hint('Close the album to change scenes')
          return
        }
        if (tank.keeper.nextScene()) {
          screen.hint(places[tank.keeper.place].name)
          this.onSave()
        } else screen.hint('Choose at least two scenes in Scene rotation')
      } else if (key === 'feed') {
        if (tank.feed()) screen.hint('Food scattered')
        else screen.hint('Food is still in the water')
        this.onSave()
      } else if (key === 'tour') {
        if (this.view.tour) {
          this.view.reset()
          screen.hint('Whole reef')
        } else {
          this.view.beginTour(tank.eco.prefs.tour)
          screen.hint('Camera tour')
        }
      }
    }
    window.addEventListener('resize', () => this.positionPanel())
    window.addEventListener('blur', () => this.unhover())
    window.addEventListener(
      'pointermove',
      () => {
        if (!this.manual) this.awake()
      },
      { passive: true }
    )
    document.addEventListener('pointerdown', (event) => this.gesture(event.target), true)
    this.bindGlass()
    this.refresh()
    this.positionPanel()
    document.fonts.ready.then(() => this.positionPanel())
    if (location.hash === '#room') tank.eco.prefs.sunroom = true
    if (['#room', '#watch', '#lantern-watch', '#pond-watch'].includes(location.hash)) this.rest(true)
  }
  private gesture(target: EventTarget | null = null) {
    this.didGesture = true
    if (this.soundPending) {
      this.soundPending = false
      if (target instanceof Element && target.closest('[data-do="sound"]')) this.tank.eco.prefs.sound = false
      else void this.sound(true)
    }
  }
  private popup(name: Panel, anchor?: HTMLButtonElement, key = false, shopKind?: number) {
    this.unhover()
    if (!this.panel) this.anchor = anchor || null
    if (anchor && !this.box.contains(anchor)) this.anchor = anchor
    const restore =
      name === this.menuOrigin && anchor?.dataset.do === 'return-find' ? this.finderBack : undefined
    const previous = this.visiblePage
    if (
      ((previous === 'find' && anchor?.classList.contains('found')) ||
        (previous === 'home' && anchor?.hasAttribute('data-return-menu'))) &&
      !gamePage(name)
    ) {
      this.menuOrigin = previous
      this.finderBack = this.book.rememberMenu(anchor, key)
    } else if (name !== this.panel) this.finderBack = undefined
    if (this.panel === 'files' && name !== 'files') this.files.cancel()
    const back =
      this.panel === 'guide' ||
      ((name === 'tides' || name === 'seasons') && (this.panel === 'weather' || this.panel === 'light')) ||
      ((name === 'treasures' || name === 'windows') && this.panel === 'desk') ||
      (name === 'booth' && this.panel === 'files') ||
      (name === 'shelf' && (this.panel === 'settings' || this.panel === 'files')) ||
      (name === 'history' && this.panel === 'ecosystem') ||
      ((name === 'handbook' || name === 'find') && (this.panel === 'settings' || this.panel === 'help')) ||
      ((name === 'route' || name === 'tunes' || name === 'parade') && this.panel === 'studio') ||
      (name === 'wildlife' && this.panel === 'weather')
        ? this.panel
        : null
    if (gamePage(this.panel)) this.book.stop()
    this.panel = name
    this.box.dataset.panel = name
    this.box.hidden = false
    this.box.classList.toggle('book', gamePage(name))
    if (!gamePage(name)) this.box.classList.remove('lake-simple')
    document.body.classList.toggle('book-open', gamePage(name))
    if (restore) restore()
    else if (gamePage(name)) this.book.start(name, this.selected, back, key, shopKind, anchor?.dataset.goal)
    else {
      this.box.innerHTML = panelContent(name, this.tank, this.files)
      if (this.finderBack && !(name === 'files' && (this.files.pending || this.files.choices.length))) {
        const head = this.box.querySelector('.panel-head')!
        const old = head.querySelector('h2')?.previousElementSibling
        const arrow = document.createElement('button')
        arrow.type = 'button'
        arrow.className = 'tiny'
        arrow.dataset.open = this.menuOrigin
        arrow.dataset.do = 'return-find'
        arrow.setAttribute('aria-label', this.menuOrigin === 'find' ? 'Back to search' : 'Back to reef menu')
        arrow.innerHTML = icon('ArrowLeft', 18)
        if (old) old.replaceWith(arrow)
        else head.prepend(arrow)
      }
    }
    this.box.scrollTop = 0
    this.box.classList.remove('open')
    this.positionPanel()
    this.box.classList.add('open')
    if (key && name !== 'find' && !restore)
      this.box.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true })
    this.refresh()
  }
  private close(focus = false) {
    this.finderBack = undefined
    if (this.panel === 'files') this.files.cancel()
    if (gamePage(this.panel)) this.book.stop()
    document.body.classList.remove('book-open')
    this.box.classList.remove('book')
    this.panel = null
    this.box.hidden = true
    this.box.innerHTML = ''
    if (focus && this.anchor?.isConnected) this.anchor.focus({ preventScroll: true })
    this.anchor = null
    this.awake()
    this.refresh()
  }
  positionPanel() {
    const dock = $('.dock')
    this.tank.toolbarTop = this.display.particles.dockTop = dock.offsetTop / Math.max(1, innerHeight)
    this.tank.toolbarMargin = this.display.particles.dockMargin =
      0.5 - (0.5 * dock.offsetWidth) / Math.max(1, innerWidth)
    if (this.placing >= 0) this.ghost(this.marker.x, this.marker.y)
    if (!this.panel) return
    const name = this.panel
    if (gamePage(name)) {
      this.box.classList.remove('corner', 'detail')
      this.box.style.removeProperty('left')
      return
    }
    const corner =
      name === 'settings' || name === 'help' || name === 'files' || name === 'studio' || name === 'desk'
    const rect = dock.getBoundingClientRect()
    this.box.classList.toggle('corner', corner)
    if (corner || innerWidth < 755) {
      this.box.style.removeProperty('left')
    } else {
      const btn = $(
        `.dock [data-open="${name === 'bubble' ? 'weather' : titles[name] ? name : 'ecosystem'}"]`
      ).getBoundingClientRect()
      const left = clamp(
        (btn.width ? btn.left + btn.width * 0.5 : rect.left + rect.width * 0.5) - this.box.offsetWidth * 0.5,
        18,
        innerWidth - this.box.offsetWidth - 18
      )
      this.box.style.left = Math.round(left) + 'px'
    }
    // On narrow screens the wallet and display buttons sit below the logo.
    // Measure their actual bounds after zoom, safe-area insets and font changes.
    const top = Math.max(
      $('.topbar').getBoundingClientRect().bottom,
      $('.purse').getBoundingClientRect().bottom,
      innerWidth < 600 ? $('.dock .round').getBoundingClientRect().bottom : 0
    )
    const compact = rect.top - top < 198
    this.box.classList.toggle('compact', compact)
    this.box.style.setProperty('--hud-edge', (compact ? 0 : Math.ceil(top)) + 'px')
    this.box.style.setProperty('--dock-top', Math.floor(rect.top) + 'px')
  }
  private notify(text: string, duration = 2300, shot = false) {
    const toast = $('#toast')
    content(toast, text)
    toast.classList.toggle('camera-message', shot)
    toast.classList.add('show')
    clearTimeout(this.toastTimer)
    this.toastTimer = window.setTimeout(() => toast.classList.remove('show'), duration)
  }
  private preview(id: number | null, season?: number) {
    const k = this.tank.keeper
    const last = k.previewSeason
    k.preview = id
    k.previewSeason = season
    this.box.hidden = id !== null
    document.body.classList.toggle('viewing', id !== null)
    $('#viewing').hidden = id === null
    if (id !== null) {
      this.view.reset()
      content($('#viewing span'), (id === mill ? seasons[k.season] : places[id].name) + ' · Preview')
      $('#viewing button').focus({ preventScroll: true })
    } else {
      this.box
        .querySelector<HTMLButtonElement>(
          last === undefined ? '[data-act=preview]' : '[data-act="preview-season"][data-id="' + last + '"]'
        )
        ?.focus({ preventScroll: true })
    }
  }
  private startPlay(f: Fish, key: boolean) {
    if (!this.tank.playWith(f)) return
    this.close()
    this.view.reset()
    this.view.update(3)
    this.inPlay = true
    this.score = 0
    this.tank.play!.aiming = key
    this.unhover()
    content($('.play-for'), 'Star toss · ' + f.profile.name)
    document.body.classList.add('playing')
    $('#playing').hidden = $('#play-hint').hidden = false
    this.updatePlay()
    if (key) $('#playing').focus({ preventScroll: true })
  }
  private stopPlay() {
    this.tank.play = null
    this.inPlay = false
    $('#playing').hidden = $('#play-hint').hidden = $('#aim').hidden = true
    document.body.classList.remove('playing')
    this.onSave()
    this.awake()
  }
  private updatePlay() {
    const game = this.tank.play
    if (!game) {
      this.stopPlay()
      return
    }
    const aim = $('#aim')
    aim.hidden = !game.aiming || !game.ready
    if (!aim.hidden) Object.assign(aim.style, { left: game.aim.u * 100 + '%', top: game.aim.v * 100 + '%' })
    if (this.score !== game.caught) {
      this.score = game.caught
      if (this.effects) this.audio.chirp()
      if (game.finished) this.onSave()
    }
    const stars = $('.play-score')
    attribute(stars, 'aria-label', this.score + ' of ' + starGoal + ' caught')
    Array.from(stars.children).forEach((star, i) => star.classList.toggle('lit', i < this.score))
    const tip = game.finished
      ? this.tank.keeper.life?.single
        ? 'What a catch! · +1 shell · +1 XP'
        : 'What a catch! · +' + playReward + ' shells · +6 XP'
      : game.star
        ? 'Here comes ' + game.fish.profile.name + '!'
        : !game.ready
          ? 'Caught it!'
          : game.aiming
            ? 'Aim with arrows · Space to toss · Esc to finish'
            : game.caught
              ? 'Caught it! Tap to toss another star'
              : 'Tap the water to toss a star'
    content($('#play-hint'), tip)
  }
  private playKey(key: string) {
    const game = this.tank.play
    if (!game) return
    if (key === 'escape') this.stopPlay()
    else if (key.startsWith('arrow'))
      game.nudge(
        Number(key === 'arrowright') - Number(key === 'arrowleft'),
        Number(key === 'arrowdown') - Number(key === 'arrowup')
      )
    else if (key === ' ' || key === 'enter') {
      game.toss()
      game.aiming = true
    }
    if (this.inPlay) this.updatePlay()
  }
  private startPlace(index: number) {
    const item = this.tank.keeper.cabinet.find((d) => d.index === index)
    if (!item) return
    this.close()
    this.view.reset()
    this.placing = this.display.particles.moving = index
    this.view.update(3)
    $('#placing').hidden = false
    content($('#placing span'), 'Place ' + decorations[index].name + ' · Tap the water')
    const sprite = $('#ghost')
    sprite.innerHTML = decorSprites[index][Number(this.tank.eco.night > 0.45)].svg('charm')
    sprite.querySelector('svg')!.style.scale = item.flip ? '-1 1' : '1'
    sprite.hidden = false
    document.body.classList.add('placing')
    this.ghost(item.u * innerWidth, item.v * innerHeight)
  }
  private ghost(x: number, y: number) {
    const o = $('#ghost')
    const a = this.tank.aspect
    const size = innerHeight * diameter(this.tank.keeper.cabinet.find((d) => d.index === this.placing)!, a)
    this.marker = {
      x: clamp(x, size / 2, innerWidth - size / 2),
      y: clamp(y, size / 2, innerHeight - size / 2)
    }
    Object.assign(o.style, {
      width: size + 'px',
      height: size + 'px',
      left: this.marker.x + 'px',
      top: this.marker.y + 'px'
    })
  }
  private endPlace(save: boolean) {
    if (this.placing < 0) return
    if (
      save &&
      this.tank.keeper.position(this.placing, this.marker.x / innerWidth, this.marker.y / innerHeight)
    ) {
      this.onSave()
      this.notify(decorations[this.placing].name + ' placed!')
    }
    this.placing = this.display.particles.moving = -1
    document.body.classList.remove('placing')
    $('#placing').hidden = true
    $('#ghost').hidden = true
    this.awake()
    this.refresh()
  }
  private subject(tracking = false) {
    const { follow: f, partner, family } = this.view
    if (!f) return this.tank.aquarium
    if (family) return f.profile.name + '’s family'
    if (partner) return f.profile.name + ' + ' + partner.profile.name
    return (tracking ? 'Following ' : '') + f.profile.name
  }
  private tableHint = false
  private sunroomFeed(x?: number) {
    const pos = this.view.at(x ?? innerWidth / 2, 0, 1.4)
    if (this.tank.feed(pos.x, 1.4, x !== undefined)) this.onSave()
  }
  private ringTreasure(id: number) {
    const t = this.tank,
      o = t.keeper.ornaments
    if (t.time - t.chime.at < 0.5) return
    t.chime = { id, at: t.time }
    const sitter = t.roster[o.photo]
    if (id === 0 && sitter.swimming) sitter.happy = 3
    if (!this.effects) return
    if (id === 10) this.audio.windUp(sitter)
    else
      this.audio.pluck(
        o.left === id ? 0.3 : 0.7,
        t.eco.night,
        [72, 60, 79, 64, 74, 67, 76, 69, 81, 62, 72, 55][id]
      )
  }
  private petKitten() {
    if (this.tank.time - this.tank.kittenPat < 0.72) return
    this.tank.kittenPat = this.tank.time
    if (this.effects) this.audio.chirp()
  }
  private photo(room?: HTMLCanvasElement) {
    void takePhoto(
      room ?? this.display.frame,
      this.tank,
      () => {
        if (!room) this.display.render(0)
      },
      !!room
    )
      .then(() => {
        this.notify('Photo ready · PNG', 1900, !!room)
      })
      .catch(() => this.notify('Your browser could not save this picture.'))
  }
  private import() {
    if (!this.files.apply()) return
    this.restoreView('Reef restored')
  }
  private restoreView(message: string) {
    this.currencyStamp = -1
    this.selected = null
    this.view.reset()
    this.display.resize()
    this.audio.quiet()
    this.soundPending = this.tank.eco.prefs.sound
    const cloud = this.display.particles
    for (const f of [...cloud.friends, ...cloud.helpers, ...cloud.cuttings, cloud.stone, cloud.visitor])
      f.last = -8
    document.body.classList.toggle('scan', this.tank.eco.prefs.scanlines)
    this.close()
    this.notify(message + ' · ' + this.tank.roster.length + ' fish', 3500)
  }
  private get effects() {
    const p = this.tank.eco.prefs
    return p.sound && p.effects
  }
  private get visiblePage() {
    return gamePage(this.panel) ? this.book.page : this.panel
  }
  private command(button: HTMLButtonElement, keyboard: boolean) {
    const { open = button.dataset.firstTask, choice, value, fish } = button.dataset
    if (button.dataset.do === 'stop-play') {
      this.stopPlay()
      return
    }
    if (this.inPlay) return
    if (button.dataset.do === 'return-shop') {
      this.preview(null)
      return
    }
    if (button.dataset.do === 'cancel-place') {
      this.endPlace(false)
      return
    }
    if (button.dataset.act && gamePage(this.panel)) {
      this.book.handle(button, keyboard)
      return
    }
    if (open === 'plant') {
      if (this.tank.keeper.plant()) {
        this.tank.keeper.settle()
        this.view.reset()
        this.close()
        this.notify('New coral planted · It will grow pearls over time', 3000)
        this.onSave()
      }
      return
    }
    if (open === 'feed') {
      this.feed()
      return
    }
    if (open) {
      if (open === this.visiblePage) this.close(keyboard)
      else this.popup(open as Panel, button, keyboard)
      return
    }
    if (fish !== undefined) {
      this.selected =
        this.tank.fish.find((f) => f.kind === +fish) || this.tank.roster.find((f) => f.kind === +fish) || null
      if (this.selected) this.popup('fish', button, keyboard)
      else this.popup('shop', button, keyboard, +fish)
      return
    }
    const e = this.tank.eco,
      p = e.prefs
    if (choice && value !== undefined) {
      switch (choice) {
        case 'clock':
          p.clock = value as Clock
          if (p.clock === 'Local') e.localTime()
          break
        case 'hour':
          e.setHour(+value)
          break
        case 'duration':
          p.minutesPerDay = +value
          break
        case 'weather':
          e.setWeather(value as Weather)
          break
        case 'pump':
          p.pump = value as Preferences['pump']
          break
        case 'stone':
          p.stone = +value
          if (p.pump === 'Off') p.pump = 'Gentle'
          break
        case 'coat':
          p.coat = value as Preferences['coat']
          p.sunroom = true
          break
        case 'desk':
          p.desk = value as Preferences['desk']
          break
        case 'position':
          p.position = value as Preferences['position']
          if (p.position === 'Table') p.sunroom = true
          break
        case 'timer':
          this.delay = +value
          break
        case 'captions':
          p.captions = value as Preferences['captions']
          break
        case 'tour':
          p.tour = value as TourMode
          break
        case 'music':
          p.music = value as Music
          if (p.music !== 'Off') {
            if (!p.melody) p.melody = 0.7
            if (!p.sound || !this.audio.active) void this.sound(true)
          }
          break
        case 'quality':
          p.quality = value as Quality
          this.display.resize()
          break
      }
      return
    }
    switch (button.dataset.do) {
      case 'visit-room':
        this.close()
        p.sunroom = true
        this.rest(true)
        this.onSave()
        return
      case 'sunroom':
        p.sunroom = !p.sunroom
        break
      case 'desk-start':
        this.close()
        this.bedtime.arm(this.delay)
        this.rest(true)
        return
      case 'float-screen':
        void this.screen.float().then((ok) => {
          if (!ok && !this.screen.open) this.notify('Floating view unavailable · Try Open display window', 4200)
          this.refresh()
        })
        break
      case 'install-app':
        void installDesktop()
        break
      case 'display-tanks':
        if (!this.screen.allTanks()) this.notify('Display window blocked · Try Watch all tanks here', 4000)
        break
      case 'display-screen':
        if (!this.screen.launch()) this.notify('Display window blocked · Try full screen with Enter', 4000)
        break
      case 'close-screen':
        this.screen.close()
        break
      case 'tour':
        this.startTour()
        break
      case 'save-score':
        void this.saveScore()
        break
      case 'save-game':
        if (!saveGameFile()) this.notify('Download unavailable. Try opening the game in a browser.')
        break
      case 'save-json':
        this.files.export()
        break
      case 'save-all':
        try {
          this.files.archive()
        } catch {
          this.notify('The ZIP could not be saved. Try a single backup.')
        }
        break
      case 'open-another':
        if (this.files.openSeparately(Number(button.dataset.slot))) this.restoreView('Reef added')
        else this.popup('files')
        break
      case 'load-json':
        $<HTMLInputElement>('#save-file').click()
        break
      case 'choose-reef':
        this.files.choose(Number(button.dataset.reef))
        this.popup('files', undefined, keyboard)
        break
      case 'load-back':
        this.files.backToFiles()
        this.popup('files', undefined, keyboard)
        break
      case 'cancel-load':
        this.files.cancel()
        this.popup('files')
        break
      case 'undo-load':
        this.files.reviewPrevious()
        this.popup('files')
        break
      case 'confirm-load':
        this.import()
        break
      case 'freeze-follow': {
        const name = this.subject()
        this.popup('booth', button, keyboard)
        this.book.booth?.snapshot(name)
        break
      }
      case 'photo':
        this.photo()
        break
      case 'close':
        this.close(keyboard)
        break
      case 'feed':
        this.feed()
        break
      case 'sound':
        void this.sound(!p.sound)
        break
      case 'fullscreen':
        this.close()
        void this.fullscreen()
        break
      case 'in':
        this.view.magnify(1.25)
        break
      case 'out':
        this.view.magnify(0.8)
        break
      case 'unfollow':
      case 'reset':
        this.view.reset()
        break
      case 'tourSongs':
        p.tourSongs = !p.tourSongs
        if (p.tourSongs) {
          p.melody ||= 0.7
          if (!p.sound || !this.audio.active) void this.sound(true)
        }
        break
      case 'effects':
        p.effects = !p.effects
        if (this.effects) this.audio.menu()
        break
      case 'harp':
        p.harp = !p.harp
        if (p.harp) {
          if (!p.sound || !this.audio.active) void this.sound(true)
          this.audio.pluck(0.52, e.night)
        }
        break
      case 'burst': {
        if (p.pump === 'Off') p.pump = 'Gentle'
        this.tank.water.stone.position(p, this.tank.aspect, this.tank.toolbarTop)
        if (this.tank.water.stone.burst() && this.effects) this.audio.chirp()
        break
      }
      case 'guided': {
        const k = this.tank.keeper
        if (k.life?.single) {
          k.life.guided = !gentle(this.tank)
          k.version++
          this.onSave()
          this.refresh()
          this.positionPanel()
        }
        break
      }
      case 'auto-weather':
        e.setWeather(p.weather === 'Auto' ? e.sky : 'Auto')
        break
      case 'reduce':
        p.reducedFlash = !p.reducedFlash
        if (p.reducedFlash) e.flash = 0
        break
      case 'hide':
        p.hide = !p.hide
        break
      case 'awake':
        this.keepAwake = !this.keepAwake
        void this.syncLock()
        break
      case 'scanlines':
        p.scanlines = !p.scanlines
        document.body.classList.toggle('scan', p.scanlines)
        break
      case 'plant':
        if (this.tank.keeper.plant()) {
          this.view.reset()
          this.close()
          this.notify('New coral planted  •  Watch it grow', 3000)
        }
        break
      case 'follow':
        if (this.selected?.swimming) {
          this.tank.keeper.followed()
          this.view.track(this.selected)
          this.close()
        }
        break
    }
  }
  private slider(input: HTMLInputElement) {
    if (input.id === 'inscription') return
    if (input.id === 'cursor-time') {
      this.book.scrub(input.valueAsNumber)
      return
    }
    if (input.type !== 'range') {
      if (gamePage(this.panel)) this.book.search(input)
      return
    }
    const e = this.tank.eco
    if (input.id === 'time') e.setHour(+input.value / 60)
    else if (input.id === 'nozzle') e.prefs.nozzle = input.valueAsNumber
    else if (input.id === 'brightness') e.prefs.brightness = +input.value / 100
    else if (input.id === 'melody') {
      e.prefs.melody = +input.value / 100
      if (e.prefs.melody > 0) {
        if (e.prefs.music === 'Off' && !e.prefs.tourSongs) e.prefs.music = 'Adaptive'
        if (!e.prefs.sound || !this.audio.active) void this.sound(true)
      }
    } else if (input.id === 'ambience') {
      e.prefs.ambience = +input.value / 100
      if (e.prefs.ambience > 0 && (!e.prefs.sound || !this.audio.active)) void this.sound(true)
    } else if (input.id === 'volume') {
      e.prefs.volume = +input.value / 100
      if (e.prefs.volume === 0) {
        this.audio.quiet()
        e.prefs.sound = false
      } else if (!e.prefs.sound || !this.audio.active) void this.sound(true)
    }
    this.refresh()
  }
  feed(x?: number) {
    this.close()
    if (this.view.follow) this.view.reset()
    const pos = this.view.at(x ?? innerWidth / 2, 0, 1.4)
    if (this.view.target > 1) this.view.reset()
    const k = this.tank.keeper,
      before = k.shells
    if (this.tank.feed(pos.x, 1.4, x !== undefined)) {
      k.settle()
      this.notify(
        k.shells > before ? 'Food scattered · +' + (k.shells - before) + ' shells' : 'Food scattered',
        1500
      )
    } else this.notify('Food is still in the water', 1500)
  }
  private renderingScore = false
  private async saveScore() {
    if (this.renderingScore) return
    const { art: tune, title, band, theme } = player(this.tank, this.audio, this.screen.featuredHome)
    if (tune === 'Off') return
    this.renderingScore = true
    try {
      const room = new ScoreListener().read(this.tank, band?.home ?? this.screen.featuredHome)
      if (band) room.ensemble = band
      const playing = this.audio.soundtrack
      if (playing?.tune === tune) room.cue = playing.event
      const take = await renderTheme(tune, room, playing?.tune === tune ? playing.pass : 0)
      const recording = band && theme ? [vessels[band.home].name, theme.title, tune].join('-') : title
      download(take, 'Coral-Haven-' + recording.replaceAll(' ', '-') + '.wav')
      this.notify('Stereo WAV ready · ' + (theme?.title ?? title))
    } catch {
      this.notify('This browser couldn’t save the music. Try a recent desktop browser.')
    } finally {
      this.renderingScore = false
      this.refresh()
    }
  }
  private async sound(on: boolean) {
    const e = this.tank.eco
    this.soundPending = false
    e.prefs.sound = on
    if (on) {
      if (e.prefs.volume <= 0) e.prefs.volume = 0.36
      try {
        await this.audio.enable(e.prefs.volume, e.prefs.ambience)
      } catch {
        e.prefs.sound = false
        this.notify('Audio is unavailable in this browser')
      }
    } else this.audio.quiet()
    this.refresh()
    this.onSave()
  }
  private get full() {
    return Boolean(
      document.fullscreenElement ||
        (document as Document & { webkitFullscreenElement?: Element }).webkitFullscreenElement
    )
  }
  private async fullscreen() {
    const doc = document as Document & { webkitExitFullscreen?: () => Promise<void> }
    const root = doc.documentElement as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> }
    try {
      if (this.full) await (doc.exitFullscreen || doc.webkitExitFullscreen)!.call(doc)
      else await (root.requestFullscreen || root.webkitRequestFullscreen)!.call(root)
    } catch {
      this.notify('Full screen unavailable  •  Press H to hide controls')
    }
  }
  private screenChanged() {
    this.awake()
    void this.syncLock()
    this.display.resize()
    this.refresh()
  }
  private async syncLock() {
    this.screen.keepAwake = this.keepAwake && !this.asleep
    void this.screen.syncLock()
    if (!this.keepAwake || this.asleep || !this.full || document.hidden) {
      await this.screenLock?.release().catch(() => {})
      this.screenLock = undefined
      return
    }
    if (this.screenLock || this.locking) return
    this.locking = true
    try {
      const lock = await navigator.wakeLock.request('screen')
      this.screenLock = lock
      lock.addEventListener(
        'release',
        () => {
          if (this.screenLock === lock) this.screenLock = undefined
        },
        { once: true }
      )
      if (!this.keepAwake || this.asleep || !this.full || document.hidden) await lock.release()
    } catch {
      this.keepAwake = false
      this.notify('Your browser could not keep the screen awake.')
    } finally {
      this.locking = false
      this.refresh()
    }
  }
  private paintDesk() {
    const p = this.tank.eco.prefs
    const light = this.asleep ? 0 : this.bedtime.gain()
    const card = subtitle(this.tank, this.view.tour),
      now = Date.now()
    this.desk.paint(p, this.resting || this.panel === 'desk', light, this.panel === 'desk', now, card)
    this.screen.overlay?.paint(p, true, light, false, now, card)
  }
  get needsTankFrame() {
    // When the field camera or the tank wall covers the entire game,
    // only an actual mirror or a clip recorder needs a 3D frame.
    if ((this.screen.visible && !this.screen.watching) || this.book.booth) return true
    return !document.hidden && !(this.visiblePage === 'habitats' && this.box.querySelector('.all-glass'))
  }
  get displaying() {
    return !this.asleep && this.placing < 0 && !gamePage(this.panel) && (this.resting || this.screen.visible)
  }
  paused(now: number) {
    if (!this.bedtime.armed) return false
    if (!this.asleep && this.bedtime.due()) {
      this.asleep = true
      this.paintDesk()
      this.audio.suspend()
      void this.syncLock()
      this.onSave()
    }
    if (this.asleep && this.pad.poll(now)) this.awake()
    return this.asleep
  }
  private paradeNext() {
    const t = this.tank
    if (!t.keeper.parade.home) return 'Start a parade in My schools'
    if (t.feeding) return 'Let the fish finish eating first'
    if (this.view.follow || this.view.tour?.held) return 'Finish watching this fish first'
    if (changeSchool(t)) {
      this.onSave()
      return ''
    }
    return t.keeper.parade.home ? 'Finish watching this fish first' : 'Parade finished'
  }
  private directTour(key: 'next' | 'hold') {
    if (key === 'next') this.view.skipTour()
    else {
      const text = this.view.holdTour() ? 'Holding this swimmer' : 'Tour resumed'
      if (this.screen.open) this.screen.hint(text, 1400)
      if (this.resting || !this.screen.open) this.notify(text, 1400, true)
    }
    this.paintDesk()
  }
  private startTour(mode = this.tank.eco.prefs.tour) {
    this.close()
    this.view.beginTour(mode)
    this.rest(true)
  }
  private rest(manual = false) {
    if (this.resting) return
    const mode = this.tank.eco.prefs.tour
    if (mode !== 'Still' && !this.view.tour && !this.view.follow && this.view.target === 1)
      this.view.beginTour(mode)
    this.resting = true
    this.manual = manual
    this.paintDesk()
    this.unhover()
    document.body.classList.add('resting')
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  }
  private awake() {
    this.lastActive = performance.now()
    if (!this.resting) return
    this.resting = false
    this.room.hide()
    if (this.bedtime.armed) this.bedtime.stop()
    if (this.asleep) {
      this.asleep = false
      void this.syncLock()
      if (this.tank.eco.prefs.sound) void this.sound(true)
    }
    this.paintDesk()
    if (this.view.tour) this.view.reset()
    this.manual = false
    document.body.classList.remove('resting')
  }
  private key(event: KeyboardEvent) {
    if (document.body.classList.contains('founding')) return
    if (this.editor.active) {
      this.editor.key(event)
      return
    }
    if (event.ctrlKey || event.altKey || event.metaKey || event.repeat) return
    const key = event.key.toLowerCase()
    if (this.asleep) {
      this.awake()
      event.preventDefault()
      return
    }
    if (this.inPlay) {
      if (key === 'tab') {
        event.preventDefault()
        const done = $('#playing button')
        ;(document.activeElement === done ? $('#playing') : done).focus()
        return
      }
      if ((key === ' ' || key === 'enter') && event.target === $('#playing button')) return
      if ([' ', 'enter', 'escape', 'arrowleft', 'arrowright', 'arrowdown', 'arrowup'].includes(key)) {
        event.preventDefault()
        this.playKey(key)
      }
      return
    }
    if (this.tank.keeper.preview !== null) {
      if (key === 'escape' || key === 'enter' || key === ' ') {
        event.preventDefault()
        this.preview(null)
      }
      return
    }
    if (this.placing >= 0) {
      if (key === 'escape') this.endPlace(false)
      else if (key === 'enter') this.endPlace(true)
      else if (key.startsWith('arrow')) {
        this.ghost(
          this.marker.x + 12 * (+(key === 'arrowright') - Number(key === 'arrowleft')),
          this.marker.y + 12 * (Number(key === 'arrowdown') - Number(key === 'arrowup'))
        )
      } else return
      event.preventDefault()
      return
    }
    if (key === 'tab' && this.panel) {
      event.preventDefault()
      this.awake()
      navigate(event.shiftKey ? 'previous' : 'next', this.box)
      return
    }
    if (event.target instanceof HTMLInputElement && event.target.type !== 'range') {
      this.book.inputKey(event.target, event)
      if (event.key === 'Enter') this.onSave()
      return
    }
    if (key === 'm' && this.soundPending) {
      this.soundPending = false
      this.tank.eco.prefs.sound = false
    }
    this.gesture(event.target)
    if (this.visiblePage === 'home' && key === 'w') {
      this.close()
      this.tank.eco.prefs.sunroom = true
      this.rest(true)
      this.onSave()
      return
    }
    if (!this.panel && key === 'w') {
      const p = this.tank.eco.prefs
      p.sunroom = !this.resting || !p.sunroom
      this.rest(true)
      this.manual = true
      this.onSave()
      return
    }
    if (!this.panel && key === 'x' && this.resting && this.tank.keeper.parade.home) {
      const note = this.paradeNext()
      if (note) this.notify(note, 1700, true)
      return
    }
    if (!this.panel && this.resting && this.room.image) {
      if (key === 'c' && !event.shiftKey) {
        this.photo(this.room.image)
        return
      }
      if (key === 'f') {
        this.sunroomFeed()
        return
      }
      if (key === 'm') {
        void this.sound(!this.tank.eco.prefs.sound)
        return
      }
      if (key === 'r') {
        if (this.tank.keeper.nextScene()) this.onSave()
        return
      }
    }
    if (this.view.tour && !this.panel && (key === ' ' || key === 'arrowright')) {
      this.directTour(key === ' ' ? 'hold' : 'next')
      event.preventDefault()
      return
    }
    if (key === 't') {
      if (this.view.tour) {
        this.view.reset()
        this.awake()
      } else this.startTour()
      return
    }
    if (key === 'h' && !this.resting) {
      this.close()
      this.rest(true)
      return
    }
    const asleep = this.resting
    this.awake()
    if (asleep && (key === 'h' || key === 'escape')) return
    if (key === 'escape') {
      if (this.panel === 'files' && (this.files.pending || this.files.choices.length)) {
        this.files.backToFiles()
        this.popup('files', undefined, true)
        return
      }
      if (this.finderBack) {
        this.box.querySelector<HTMLButtonElement>('[data-do=return-find]')?.click()
        return
      }
      if (gamePage(this.panel) && this.book.back()) return
      if (this.panel) this.close(true)
      else this.view.reset()
      return
    }
    if (
      ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key) &&
      !(event.target instanceof HTMLInputElement && (key === 'arrowleft' || key === 'arrowright'))
    ) {
      event.preventDefault()
      if (event.target instanceof HTMLButtonElement && event.target.dataset.tone === 'step' && this.book.song) {
        this.book.song.arrows(key, event.target)
        return
      }
      navigate(event.key as Parameters<typeof navigate>[0], this.box)
      return
    }
    if (
      event.target instanceof HTMLInputElement ||
      (event.target instanceof HTMLButtonElement && (key === 'enter' || key === ' '))
    )
      return
    if (!this.panel && /^[1-8]$/.test(key) && this.tank.eco.prefs.harp && this.tank.eco.prefs.sound) {
      event.preventDefault()
      const n = Number(key) - 1
      this.ripple(((n + 0.5) / 8) * innerWidth, (0.62 - 0.039 * n) * innerHeight)
      return
    }
    switch (key) {
      case 'c':
        if (event.shiftKey) {
          if (this.visiblePage === 'booth') this.close(true)
          else this.popup('booth', undefined, true)
        } else if (this.book.booth) this.book.booth.press('save')
        else this.photo()
        break
      case '/': {
        if (this.visiblePage === 'find') this.box.querySelector<HTMLInputElement>('#find')?.select()
        else if (this.visiblePage === 'home') this.book.shortcut('find')
        else this.popup('find', undefined, true)
        break
      }
      case 'e':
      case 'k':
      case 'u':
      case 'o':
      case 'y':
      case 'x':
      case 'd':
      case 'a':
      case 'j':
      case 'q':
      case 's':
      case 'n':
      case 'b':
      case 'p':
      case 'g':
      case 'i':
      case 'v':
      case 'l': {
        const name = {
          e: this.tank.keeper.life ? 'habitats' : 'tanks',
          k: 'tanks',
          u: 'windows',
          o: 'home',
          y: 'toys',
          x: 'parade',
          d: 'atlas',
          a: 'shelf',
          j: 'history',
          q: 'requests',
          l: 'schools',
          v: 'route',
          i: 'handbook',
          g: 'garden',
          s: 'shop',
          n: 'nursery',
          b: 'myfish',
          p: 'progress'
        }[key] as BookRoot
        if (this.visiblePage === name) this.close(true)
        else if (this.visiblePage === 'home') this.book.shortcut(name)
        else this.popup(name, undefined, true)
        break
      }
      case 'f':
        this.feed()
        break
      case 'm':
        void this.sound(!this.tank.eco.prefs.sound)
        break
      case 'enter':
        this.close()
        void this.fullscreen()
        break
      case '0':
        this.view.reset()
        break
      case '+':
      case '=':
        this.view.magnify(1.25)
        break
      case '-':
        this.view.magnify(0.8)
        break
      case '?':
        this.popup('help', undefined, true)
        break
      default:
        return
    }
    event.preventDefault()
    this.refresh()
    this.onSave()
  }
  private controller(action: PadAction) {
    if (this.editor.active) {
      this.editor.controller(action)
      return
    }
    if (this.inPlay) {
      this.playKey(action === 'accept' ? ' ' : action === 'back' ? 'escape' : action.toLowerCase())
      return
    }
    if (this.tank.keeper.preview !== null) {
      if (action === 'accept' || action === 'back') this.preview(null)
      return
    }
    if (this.placing >= 0) {
      if (action === 'back' || action === 'accept') this.endPlace(action === 'accept')
      if (action.startsWith('Arrow')) this.key(new KeyboardEvent('keydown', { key: action }))
      return
    }
    const wasResting = this.resting
    this.awake()
    if (wasResting && (action === 'hide' || action === 'back')) return
    switch (action) {
      case 'feed':
        this.feed()
        break
      case 'guide':
        this.popup('guide', undefined, true)
        break
      case 'hide':
        this.close()
        this.rest(true)
        break
      case 'back':
        if (gamePage(this.panel)) {
          if (!this.book.back()) this.close(true)
        } else if (this.panel === 'files' && (this.files.pending || this.files.choices.length)) {
          this.files.backToFiles()
          this.popup('files', undefined, true)
        } else if (this.finderBack) this.box.querySelector<HTMLButtonElement>('[data-do=return-find]')?.click()
        else if (
          this.panel === 'guide' ||
          this.panel === 'bubble' ||
          this.panel === 'help' ||
          this.panel === 'files' ||
          this.panel === 'studio' ||
          this.panel === 'desk'
        )
          this.box.querySelector<HTMLButtonElement>('.panel-head [data-open]')?.click()
        else if (this.panel) this.close(true)
        else this.view.reset()
        break
      case 'accept':
        if (document.activeElement instanceof HTMLButtonElement) document.activeElement.click()
        else if (!this.panel) this.feed()
        break
      default:
        navigate(action, this.box, true)
    }
  }
  private unhover() {
    this.hovered = null
    $('#hover').hidden = true
    this.canvas.style.cursor = ''
  }
  private inspect(x: number, y: number) {
    const p = this.display.particles
    const toy = this.toyAt(x, y)
    if (toy) return toy
    const item = p.friendAt(this.view, x, y)
    if (!item) return this.view.pick(x, y)
    if (p.cuttings.includes(item)) {
      const f = this.view.pick(x, y)
      if (f && f.z > item.z) return f
    }
    return item
  }
  private hover(x: number, y: number) {
    if (this.panel || this.resting || this.view.follow) return
    const f = this.inspect(x, y)
    if (!f) {
      this.unhover()
      return
    }
    this.hovered = f
    this.canvas.style.cursor = 'pointer'
    const el = $('#hover')
    content(el, 'kind' in f ? f.profile.name + ' · ' + species[f.kind].name : f.name)
    el.hidden = false
    el.style.left = clamp(x + 15, 8, innerWidth - el.offsetWidth - 8) + 'px'
    el.style.top = clamp(y + 15, 8, innerHeight - el.offsetHeight - 8) + 'px'
  }
  private toyAt(x: number, y: number) {
    const toy = this.tank.toy
    if (toy && toy.contains(this.tank, this.view.at(x, y, toy.z))) {
      const f = this.view.pick(x, y)
      if (!f || f.z < toy.z) return toy
    }
    return null
  }
  private ripple(x: number, y: number) {
    const toy = this.toyAt(x, y)
    if (toy?.tap(this.tank)) return
    const e = this.tank.eco
    const ring = e.prefs.harp && e.prefs.sound && this.audio.pluck(x / innerWidth, e.night)
    this.tank.tap(this.view.at(x, y), ring)
  }
  private sweptKey = -1
  private sweptAt = -10
  private sweep(x: number, y: number, u: number, v: number) {
    const t = this.tank,
      p = t.eco.prefs
    const key = Math.floor(clamp(u / innerWidth, 0, 0.999) * 8)
    const sound =
      p.sound &&
      p.harp &&
      t.time - this.sweptAt > 0.115 &&
      (key !== this.sweptKey || t.time - this.sweptAt > 0.55)
    const from = this.view.at(x, y),
      to = this.view.at(u, v)
    const n = t.swirl(from, to, sound)
    if (n && sound && this.audio.pluck(u / innerWidth, t.eco.night)) {
      this.sweptKey = key
      this.sweptAt = t.time
    }
  }
  private bindGlass() {
    const c = this.canvas
    touchSurface(c)
    let down = false,
      dragged = false,
      longPress = 0,
      suppress = false
    let toy: FloatToy | null = null
    const drop = () => {
      toy?.release(this.tank, 0, false, true)
      toy = null
    }
    const holdForFood = 550
    let start = { x: 0, y: 0, time: 0 }
    const fingers = new Map<number, { x: number; y: number }>()
    const pinch = () => {
      const [a, b] = Array.from(fingers.values())
      return Math.hypot(a.x - b.x, a.y - b.y)
    }
    const cancel = () => {
      drop()
      window.clearTimeout(longPress)
      dragged = false
      down = false
      fingers.clear()
      this.tank.water.eddy.finish()
      this.unhover()
    }
    let held:
      | {
          id: number
          x: number
          y: number
          time: number
          target: number
          timer: number
          prev?: { u: number; v: number }
        }
      | undefined
    const release = (event: PointerEvent) => {
      if (!held || held.id !== event.pointerId) return
      clearTimeout(held.timer)
      if (
        held.timer &&
        event.type === 'pointerup' &&
        event.timeStamp - held.time >= holdForFood &&
        this.resting &&
        this.room.image &&
        !this.asleep &&
        Math.hypot(event.clientX - held.x, event.clientY - held.y) <= 8
      )
        this.sunroomFeed(held.target)
      this.tank.water.eddy.finish()
      held = undefined
    }
    c.addEventListener('pointerup', release)
    c.addEventListener('pointercancel', release)
    c.addEventListener('lostpointercapture', release)
    c.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return
      if (!this.asleep && this.resting) {
        const hit = this.room.pick(event.clientX, event.clientY)
        if (typeof hit === 'number') {
          this.ringTreasure(hit)
          return
        }
        if (hit === 'cat') {
          this.petKitten()
          return
        }
        if (hit) {
          const xx = hit.u * innerWidth
          if (this.toyAt(xx, hit.v * innerHeight)?.tap(this.tank)) return
          this.ripple(xx, hit.v * innerHeight)
          if (!this.tableHint) {
            this.tableHint = true
            this.notify('Hold for food · Tap the desk to return', 2200, true)
          }
          if (!held) {
            c.setPointerCapture(event.pointerId)
            held = {
              prev: hit,
              id: event.pointerId,
              x: event.clientX,
              y: event.clientY,
              time: event.timeStamp,
              target: xx,
              timer: window.setTimeout(() => {
                if (this.resting && this.room.image && !this.asleep) this.sunroomFeed(xx)
                held = undefined
              }, holdForFood)
            }
          }
          return
        }
      }
      if (this.inPlay) {
        this.tank.play?.toss(event.clientX / innerWidth, event.clientY / innerHeight)
        this.updatePlay()
        return
      }
      if (this.tank.keeper.preview !== null) {
        this.preview(null)
        return
      }
      if (this.placing >= 0) {
        c.setPointerCapture(event.pointerId)
        this.ghost(event.clientX, event.clientY)
        return
      }
      const { clientX: x, clientY: y } = event
      this.unhover()
      c.setPointerCapture(event.pointerId)
      fingers.set(event.pointerId, { x, y })
      if (fingers.size > 1) {
        drop()
        window.clearTimeout(longPress)
        dragged = true
        return
      }
      suppress = this.resting || !!this.panel
      this.awake()
      if (this.panel) this.close()
      down = true
      dragged = false
      start = { x, y, time: event.timeStamp }
      this.pointer = { x, y }
      if (!suppress) {
        toy = this.toyAt(x, y)
        if (toy?.grab(this.tank, this.view.at(x, y, toy.z), event.timeStamp)) return
        toy = null
      }
      if (!suppress)
        longPress = window.setTimeout(() => {
          if (!dragged && down) {
            suppress = true
            this.feed(x)
          }
        }, holdForFood)
    })
    c.addEventListener('pointermove', (event) => {
      const { clientX: x, clientY: y, pointerId: id } = event
      if (held && held.id === id) {
        if (!this.resting || !this.room.image || this.asleep) {
          release(event)
          return
        }
        if (!held.timer || Math.hypot(held.x - x, held.y - y) > 8) {
          clearTimeout(held.timer)
          held.timer = 0
          const hit = this.room.pick(x, y)
          if (hit && typeof hit === 'object') {
            const q = held.prev
            if (q) this.sweep(q.u * innerWidth, q.v * innerHeight, hit.u * innerWidth, hit.v * innerHeight)
            held.prev = hit
          } else held.prev = undefined
        }
        return
      }
      if (this.inPlay) return
      if (this.placing >= 0) {
        this.ghost(x, y)
        return
      }
      if (!down) {
        this.pointer = { x, y }
        if (event.pointerType === 'mouse' && performance.now() - this.findTime > 40) {
          this.findTime = performance.now()
          this.hover(x, y)
        }
        return
      }
      if (!fingers.has(id)) return
      if (fingers.size >= 2) {
        const old = pinch()
        fingers.set(id, { x, y })
        const [a, b] = Array.from(fingers.values())
        if (old > 3)
          this.view.magnify(pinch() / old, ((a.x + b.x) * 0.5) / innerWidth, ((a.y + b.y) * 0.5) / innerHeight)
      } else {
        if (Math.hypot(x - start.x, y - start.y) > 6) {
          dragged = true
          clearTimeout(longPress)
        }
        if (dragged) {
          const prev = fingers.get(id)!
          if (toy && toy === this.tank.toy) {
            c.style.cursor = 'grabbing'
            toy.move(this.tank, this.view.at(x, y, toy.z), event.timeStamp)
          } else if (
            !suppress &&
            !this.view.tour &&
            !this.view.follow &&
            this.view.target === 1 &&
            this.view.zoom < 1.025 &&
            !event.shiftKey
          ) {
            c.style.cursor = 'crosshair'
            this.sweep(prev.x, prev.y, x, y)
          } else {
            c.style.cursor = 'grabbing'
            this.view.drag((x - prev.x) / innerWidth, (y - prev.y) / innerHeight)
          }
        }
        fingers.set(id, { x, y })
      }
    })
    c.addEventListener('pointerup', (event) => {
      const { clientX: x, clientY: y, pointerId } = event
      if (this.placing >= 0) {
        this.ghost(x, y)
        this.endPlace(true)
        cancel()
        return
      }
      if (!fingers.delete(pointerId) || fingers.size) return
      if (toy) {
        toy.release(this.tank, event.timeStamp, dragged, toy !== this.tank.toy)
        toy = null
        cancel()
        return
      }
      if (down && !dragged && !suppress) {
        // Heavy frames can queue a pointer release ahead of the timeout.
        // Use the actual press duration for a stationary, uncanceled hold.
        if (event.timeStamp - start.time >= holdForFood && Math.hypot(x - start.x, y - start.y) <= 6) {
          this.feed(start.x)
          cancel()
          return
        }
        if (this.tank.keeper.egg && this.display.particles.eggAt(this.view, x, y)) {
          this.popup('nursery')
          cancel()
          return
        }
        const f = this.inspect(x, y)
        if (f && 'last' in f) {
          if (this.tank.frameTime - f.last > 0.24) {
            f.last = this.tank.frameTime
            const purse = this.tank.keeper.shells
            const bed = this.display.particles.pearls.indexOf(f),
              helper = this.display.particles.helpers.indexOf(f)
            const patch = this.display.particles.cuttings.indexOf(f)
            if (patch >= 0) {
              const k = this.tank.keeper
              const id = k.meadow.slots[patch]
              if (id >= 0) {
                this.tank.stalks[patch].brush()
                const boosted = k.growCuttings(true)
                const wait = secondsLeft(k.meadow.tended + careWait, k.time)
                const note = boosted
                  ? 'Tended the sea garden!'
                  : plants[id].name + (canTend(k.meadow) ? ' · Tend again in ' + wait + 's' : ' · Fully grown')
                this.notify(note, 1800)
                if (boosted) this.onSave()
              }
            } else if (bed >= 0) {
              const gathered = this.tank.keeper.gather(bed)
              if (gathered) {
                this.notify(
                  '+' + gathered + (gathered === 1 ? ' pearl' : ' pearls') + ' · +' + gathered * 3 + ' XP',
                  2100
                )
                this.tank.water.impulse(f.x, f.z, -0.17)
                this.onSave()
              }
            } else if (helper >= 0 && helperAction(this.tank, helper, 'hello')) {
              this.notify(helpers[helper].name + ' ' + helpers[helper].greeting, 2000)
              this.onSave()
            } else if (f === this.tank.toy) {
              this.tank.toy.tap(this.tank)
            } else if (f === this.display.particles.stone) {
              this.tank.water.stone.burst()
            } else if (f === this.display.particles.visitor) {
              this.notify(f.name.split(' · ')[0] + ' waved back! · Journal → Guests', 2400)
            } else if (this.tank.keeper.greet()) {
              const k = this.tank.keeper
              k.settle()
              this.notify(f.name + ' says hi! · +' + (k.shells - purse) + ' shells', 1600)
              this.onSave()
            }
            if (this.effects) this.audio.chirp()
          }
        } else if (f) {
          this.selected = f
          this.popup('fish')
        } else if (this.view.follow) this.view.reset()
        else this.ripple(x, y)
      }
      cancel()
    })
    c.addEventListener('pointercancel', cancel)
    c.addEventListener('lostpointercapture', (event) => {
      if (toy && fingers.has(event.pointerId)) cancel()
    })
    window.addEventListener('blur', () => {
      if (toy) cancel()
    })
    c.addEventListener('pointerleave', () => this.unhover())
    c.addEventListener(
      'wheel',
      (event) => {
        event.preventDefault()
        if (this.inPlay || this.placing >= 0 || this.tank.keeper.preview !== null) return
        this.awake()
        this.unhover()
        const scale = event.deltaMode === 1 ? 16 : 1
        this.view.magnify(
          Math.exp(clamp(-event.deltaY * scale * 0.00135, -0.4, 0.4)),
          event.clientX / innerWidth,
          event.clientY / innerHeight
        )
        this.refresh()
      },
      { passive: false }
    )
  }
  refresh() {
    document.body.classList.toggle('waterside', !!this.tank.keeper.life?.natural)
    document.body.classList.toggle('growing', !!this.tank.keeper.life?.single)
    this.paintDesk()
    const { tank, view } = this,
      e = tank.eco,
      p = e.prefs
    const k = tank.keeper
    const title =
      tank.aquarium === 'Sunny Reef' ? 'Coral Haven · Living Aquarium' : tank.aquarium + ' · Coral Haven'
    if (title !== document.title) document.title = title
    if (this.currencyStamp !== k.version) {
      this.currencyStamp = k.version
      prepareViews(tank)
      const guide = gentle(tank)
      const stage = guide ? chapters(tank) : null
      if (guide !== document.body.classList.contains('guided')) {
        const dock = $('.dock')
        if (guide) dock.prepend($('.dock .feed'), $('.dock [data-open=myfish]'))
        else {
          $('.dock [data-open=shop]').after($('.dock [data-open=myfish]'))
          $('.dock [data-open=nursery]').after($('.dock .feed'))
        }
        document.body.classList.toggle('guided', guide)
      }
      for (const section of ['shop', 'nursery', 'shore', 'expansion'] as const) {
        document.body.classList.toggle('introduce-' + section, !!stage && !stage[section])
      }
      const total = k.shells
      content(
        $('.wallet'),
        total >= 1000000
          ? Math.floor(total / 100000) / 10 + 'm'
          : total >= 10000
            ? Math.floor(total / 100) / 10 + 'k'
            : String(total)
      )
      content($('.rank'), 'Lv. ' + k.level)
      $('.exp em').style.width = k.progress * 100 + '%'
      const max = k.albumSize > k.capacity
      const home = k.journey?.current ?? 0,
        l = k.life
      content($('#place-heading'), vessels[home].name)
      $('#habitat-key').hidden = !l || (!l.natural && !l.single)
      const slots = l?.single
        ? occupancy(l, home) + Number(l.berth === home) + '/' + vessels[home].capacity
        : k.journey
          ? (max ? tank.fish.length : k.occupied) + '/' + k.capacity
          : ''
      const upgrade = k.canUpgrade
      content($('.tank-label'), upgrade ? 'Upgrade' : 'Tanks')
      content($('.tank-number'), slots)
      $('.tank-number').hidden = !slots
      attribute(
        $('.tank-hud'),
        'aria-label',
        'Tanks and upgrades' + (slots ? ' · ' + slots : '') + (upgrade ? ' · Upgrade ready' : '')
      )
      $('.tank-hud').classList.toggle('upgrade-now', upgrade)
      $('#upgrade-dot').hidden = !upgrade
      const ready = k.ready.length
      const step = $('#first-steps')
      step.hidden = k.tier !== 0 && !l?.single
      if (guide) {
        const hint = lakeHint(tank)
        step.hidden = !hint
        if (hint) {
          step.dataset.firstTask = hint.task
          step.dataset.goal = hint.goal
          content($('#first-steps span'), hint.title)
          attribute(step, 'aria-label', hint.title)
        }
      } else if (l?.single) {
        const pair = catalog.find((p) => p.fish?.kind === tank.roster[0].kind)!
        const req = projectNeeds(tank, home)
        const n = tank.roster.length
        const finds = allFinds(l)
        const unframed = finds.find((i) => i >> 2 === home && !photograph(k.localLife, i % 4))
        const canExhibit =
          !req &&
          !k.localLife!.exhibit &&
          k.shells >= exhibits[home].shells &&
          k.garden.pearls >= exhibits[home].pearls &&
          suggest(tank, home).length > 0
        const action = (title: string, task: string, goal = '') => {
          step.dataset.firstTask = task
          step.dataset.goal = goal
          content($('#first-steps span'), title)
          attribute(step, 'aria-label', title)
        }
        if (k.returned) action('While you were away', 'habitats')
        else if (!k.counts.feeds && n === 1) action('Feed your first fish', 'feed')
        else if (n === 1 && k.shells >= pair.price) action('Find a mate · ' + pair.price + ' shells', 'nursery')
        else if (n === 1 && !k.counts.plants) action('Plant your first coral', 'garden')
        else if (n === 1 && k.localLife!.friend.every((i) => i < 0))
          action('Explore with your fish', 'habitats')
        else if (n === 1 && unframed !== undefined)
          action('Photograph a visitor', 'habitats', 'photo' + unframed)
        else if (n === 1) action('Save ' + pair.price + ' shells for a mate', 'nursery')
        else if (upgrade) action('Open ' + vessels[k.tier + 1].name, 'tanks')
        else if (k.egg) action('An egg is warming', 'nursery')
        else if (k.newborn !== null) action('Meet your hatchling', 'nursery')
        else if (n === 2 && !l.nest)
          action(
            tank.roster[0].kind === tank.roster[1].kind ? 'Check on the pair' : 'Find a breeding partner',
            'nursery'
          )
        else if (req?.ready) action('Restore the shoreline', 'habitats')
        else if (completeSanctuary(l) && exhibitCount(l) === 6) action('Grand aquarium', 'habitats', 'room')
        else if (canExhibit) action('Plan ' + exhibits[home].name, 'habitats', 'studio')
        else if (completeSanctuary(l)) action('Thriving sanctuary', 'habitats', 'room')
        else if (unframed !== undefined) action('Photograph a visitor', 'habitats', 'photo' + unframed)
        else if (k.tier < 5 && l.project.length < k.tier)
          action('Restore a building', 'habitats', req ? '' : 'room')
        else if (n < k.familyLimit && !l.nest) action('Raise a larger school', 'nursery')
        else if (finds.length === 24) action('Settle your schools', 'habitats', 'room')
        else action(finds.length + ' of 24 wildlife sightings', 'habitats', 'wild')
      } else if (!step.hidden) {
        step.removeAttribute('aria-label')
        const nest = !!k.egg || tank.roster.length < 3
        step.dataset.firstTask = nest ? 'nursery' : upgrade || ready ? 'tanks' : 'progress'
        step.classList.toggle('egg', nest)
        content(
          $('#first-steps span'),
          k.egg
            ? 'Check on your egg'
            : nest
              ? 'Hatch your first egg'
              : upgrade
                ? 'Move to Fern Hollow'
                : ready
                  ? 'Claim your rewards'
                  : 'Earn shells and XP'
        )
      }
      const count = ready + k.gifts.length + readyPatches(k.patchwork)
      $('#goals-ready').hidden = !count
      content($('#goals-ready'), String(count))
      attribute(
        $('.purse [data-open="progress"]'),
        'aria-label',
        'Level ' + k.level + ' · Keeper goals · ' + count + ' ready'
      )
      attribute($('.purse [data-open="shop"]'), 'aria-label', k.shells + ' shells · Open shop')
    }
    const dot = $('#nursery-dot')
    dot.hidden = !!k.life?.single || (!k.egg && k.newborn === null)
    if (!dot.hidden) content(dot, k.egg ? secondsLeft(k.egg.due, k.time) + 's' : '!')
    const sky = e.sky
    const weather =
      sky !== 'Clear'
        ? weatherIcon[sky]
        : e.hour < 5 || e.hour >= 19.5
          ? 'Moon'
          : e.hour < 7.5
            ? 'Sunrise'
            : e.hour < 16.65
              ? 'Sun'
              : 'Sunset'
    picture($('#sun'), weather, weather === 'Sun' ? art('sun') : icon(weather, 21))
    content($('#day'), 'Day ' + String(e.day).padStart(2, '0'))
    content($('#health'), e.condition)
    $('.brand').dataset.health = e.condition
    all('.topbar .now,#panel .section-line .now').forEach((el) => content(el, clockText(e.hour)))
    content($('.temp'), e.temperature.toFixed(1) + '°C')
    for (const el of all('[data-open],[data-first-task]')) {
      if (!this.box.contains(el))
        attribute(el, 'aria-expanded', (el.dataset.open ?? el.dataset.firstTask) === this.visiblePage)
    }
    const audio = p.sound && !this.soundPending
    for (const el of all('[data-do="sound"]')) {
      picture(el, String(audio), icon(audio ? 'Volume2' : 'VolumeX', 21))
      const label = audio ? 'Mute sound' : 'Enable sound'
      attribute(el, 'aria-label', label)
      attribute(el, 'aria-pressed', audio)
      if (!this.box.contains(el)) attribute(el, 'data-tip', label + '  ·  M')
    }
    const full = $('[data-do="fullscreen"]')
    const fullText = this.full ? 'Exit full screen' : 'Full screen'
    picture(full, String(this.full), icon(this.full ? 'Minimize' : 'Maximize', 21))
    attribute(full, 'aria-label', fullText)
    attribute(full, 'data-tip', fullText + '  ·  Enter')
    const zoomed = view.target > 1.005
    $('.camera-bar').hidden = !zoomed || !!this.panel || !!view.follow
    all('[data-do="reset"]').forEach((el) => content(el, view.target.toFixed(1) + '×'))
    $('.tracking').hidden = !view.follow || !!this.panel
    if (view.follow) content($('.tracking span'), this.subject(true))
    this.screen.bar?.sync(p.sound && this.audio.active, !!view.tour)
    if (!this.panel) return
    const floating = $<HTMLButtonElement>('[data-do=float-screen]')
    const launch = $<HTMLButtonElement>('[data-do=display-screen]')
    if (this.panel === 'settings') drawSetup()
    if (launch) launch.disabled = this.screen.pending
    const allTanks = $<HTMLButtonElement>('[data-do=display-tanks]')
    if (allTanks) {
      allTanks.hidden = !tank.keeper.life
      allTanks.disabled = this.screen.pending
    }
    if (floating) {
      floating.hidden = this.screen.open
      floating.disabled = this.screen.pending
    }
    const end = $('[data-do=close-screen]')
    if (end) end.hidden = !this.screen.open
    if (gamePage(this.panel)) {
      this.book.refresh()
      return
    }
    if (this.panel === 'weather' && k.life?.single) {
      const info = this.box.querySelector<HTMLElement>('[data-forecast]')
      const stamp = forecastKey(tank)
      if (info && info.dataset.forecast !== stamp) {
        info.innerHTML = forecast(tank)
        info.dataset.forecast = stamp
      }
    }
    const note =
      p.clock === 'Cycle'
        ? 'Light changes gradually from dawn to night.'
        : p.clock === 'Local'
          ? 'Lighting follows the clock on your device.'
          : 'The light stays here while the reef keeps growing.'
    const live: Record<string, string> = {
      screen: this.screen.bar
        ? 'Show floating window'
        : this.screen.open
          ? 'Show display window'
          : 'Open display window',
      clockNote: note,
      clockPosition:
        p.position === 'Table'
          ? p.sunroom
            ? 'On the desk in the Sunroom.'
            : 'Turn on the Sunroom to move the clock from the right corner to the desk.'
          : p.position === 'Drift'
            ? 'Moves to a new corner every ten minutes.'
            : 'In the upper ' + p.position.toLowerCase() + ' corner.',
      brightness: percent(p.brightness) + '%',
      timerHelp: this.delay
        ? 'The reef fades to dark and pauses after ' +
          this.delay +
          ' real minutes. Leaving this view cancels the timer.'
        : 'Keep the reef running for as long as a view is visible.',
      deskStart: this.delay ? 'Start ' + this.delay + ' minute timer' : 'Hide controls',
      clarity: percent(e.clarity),
      temp: e.temperature.toFixed(1),
      o2: e.oxygen.toFixed(2),
      fish: String(tank.fish.length),
      kinds: this.panel === 'ecosystem' ? String(new Set(tank.fish.map((f) => f.kind)).size) : '',
      algae: percent(e.algae),
      plankton: percent(e.plankton),
      growth: percent(e.avgGrowth),
      energy: percent(tank.energy),
      corals: String(e.colonies.length),
      tourNote:
        p.tour === 'Still'
          ? 'Keep the current view. Start a one-time tour below.'
          : p.tour === 'Winners'
            ? tank.keeper.awards.some((w) => tank.roster[w.fish].swimming)
              ? 'Follow ribbon winners swimming in this reef.'
              : 'No winners are swimming yet. The whole school will take turns.'
            : p.tour === 'Favorites'
              ? tank.fish.some((f) => f.profile.favorite)
                ? 'Visit only your favorite swimmers.'
                : 'Heart a fish on its profile to include it. For now the whole school will take turns.'
              : 'Visit every swimmer in turn. Press H to hide the controls or turn on auto-hide in Settings.',
      melody: p.music === 'Off' && !p.tourSongs ? 'Off' : percent(p.melody) + '%',
      ambience: percent(p.ambience) + '%',
      volume: audio ? percent(p.volume) + '%' : 'Off',
      qualityNote:
        p.quality === 'Auto'
          ? tank.keeper.natural
            ? 'Detailed pixel art at up to 30 fps.'
            : 'Chunky pixels at a classic 30 fps.'
          : p.quality === 'High'
            ? 'Finer pixels and smoother motion up to 60 fps.'
            : 'Lower resolution and a 24 fps limit to save power.',
      surface: { Clear: 'Gentle', Cloudy: 'Rippling', Rain: 'Choppy', Storm: 'Rough' }[sky],
      lift: (tank.water.stone.speed * 10).toFixed(1),
      nozzle: p.nozzle + '%',
      bubbleNote:
        p.pump === 'Off'
          ? 'Choose a stone to start a gentle current and help oxygen reach the reef.'
          : 'Tiny bubbles stir food and plankton as they rise. Tap the stone for a burst.',
      current: this.panel === 'weather' ? tank.water.meanCurrent().toFixed(1) : '',
      activity: this.selected?.behaviour || '',
      satiety: percent(this.selected?.energy || 0),
      advice:
        e.waste > 0.29
          ? 'Excess food is affecting water clarity. Let the reef recover before feeding again.'
          : tank.energy > 0.87
            ? 'The fish are full. Unclaimed food will settle on the reef.'
            : tank.keeper.meadow.slots.some((id) => id !== -1)
              ? 'Sea plants shelter plankton and release oxygen by day. Tap a plant to tend all three beds.'
              : e.night > 0.6
                ? 'At night, fish slow down and coral feeds on plankton.'
                : 'Light and plankton help coral grow. Fish graze on algae between meals.'
    }
    if (this.panel === 'studio') {
      const score = player(tank, this.audio, this.screen.featuredHome)
      const save = $<HTMLButtonElement>('[data-do=save-score]')
      save.hidden = score.art === 'Off'
      save.disabled = this.renderingScore
      content(save, this.renderingScore ? 'Saving…' : 'Save WAV')
      const { band, theme } = score
      attribute(save, 'aria-label', 'Save a stereo WAV of ' + (theme ? theme.title + ' · ' : '') + score.title)
      live.musicState = score.status
      live.musicTitle = score.title
      live.musicNote = score.note
      $('.score-home').hidden = !band
      live.musicHome = band ? vessels[band.home].name : ''
      live.musicTheme = theme?.title ?? ''
      live.musicHelp = band
        ? 'Fish add plucks, plants hold chords and upgrades ring chimes. Pick a track to keep it playing.'
        : 'Pick a track to stay with it. Listen for little changes when fish feed, pair up or hatch.'
      if (band) {
        for (const part of ['fish', 'plants', 'upgrades'] as const) {
          const strip = $('.score-ensemble [data-part=' + part + ']')
          const value = percent(band[part])
          strip.style.setProperty('--level', value + '%')
          attribute(strip, 'aria-label', strip.title)
          attribute(strip, 'aria-valuenow', value)
        }
      }
      picture(
        $('.score-art'),
        score.art + '/' + band?.home,
        score.art === 'Off' ? motif('notes') : cover(score.art, band?.home)
      )
      all('.score-pulse i').forEach((el, i) => {
        const height = score.phase < 0 ? 1 : 2 + Math.round(2 * Math.sin(i * 1.2 + score.phase * 2.8))
        el.style.height = 2 + height * 3 + 'px'
      })
    }
    for (const el of all('[data-live]')) content(el, live[el.dataset.live!])
    if (this.panel === 'guide')
      for (const el of all('[data-fish] b')) {
        const kind = Number(el.parentElement?.dataset.fish)
        const n = tank.fish.filter((f) => f.kind === kind).length
        content(el, n ? '×' + n : tank.roster.some((f) => f.kind === kind) ? 'Lagoon' : 'Shop')
      }
    const checks: Record<string, boolean> = {
      sunroom: p.sunroom,
      tourSongs: p.tourSongs,
      effects: p.effects,
      harp: p.harp,
      'auto-weather': p.weather === 'Auto',
      guided: gentle(tank),
      reduce: p.reducedFlash,
      hide: p.hide,
      awake: this.keepAwake,
      scanlines: p.scanlines
    }
    for (const el of all('.switch-row')) attribute(el, 'aria-checked', checks[el.dataset.do!])
    const time = $<HTMLInputElement>('#time'),
      volume = $<HTMLInputElement>('#volume')
    if (time) {
      if (document.activeElement !== time || p.clock !== 'Fixed')
        time.value = String(Math.floor(e.hour * 60 + 0.000001))
      attribute(time, 'aria-valuetext', clockText(e.hour))
      $('#duration').hidden = p.clock !== 'Cycle'
    }
    if (this.panel === 'desk') {
      $('#desk-place').hidden = p.desk === 'Off'
      const slider = $<HTMLInputElement>('#brightness')
      slider.value = String(Math.round(p.brightness * 100))
      slider.style.setProperty('--v', ((p.brightness - 0.15) / 0.85) * 100 + '%')
      attribute(slider, 'aria-valuetext', live.brightness)
      const preview = localReading(new Date(), p.desk)
      content($('#desk-preview'), p.desk === 'Off' ? '' : preview.digits + ' ' + preview.suffix)
    }
    if (this.panel === 'bubble') {
      const slider = $<HTMLInputElement>('#nozzle')
      slider.value = String(p.nozzle)
      slider.style.setProperty('--v', ((p.nozzle - 8) * 100) / 84 + '%')
      attribute(slider, 'aria-valuetext', live.nozzle + ' from left')
      content($('#panel [data-do=burst] span'), p.pump === 'Off' ? 'Start bubbling' : 'Bubble burst')
    }
    if (this.panel === 'studio')
      for (const key of ['melody', 'ambience'] as const) {
        const field = $<HTMLInputElement>('#' + key)
        const silent = key === 'melody' && p.music === 'Off' && !p.tourSongs
        field.value = String(silent ? 0 : Math.round(p[key] * 100))
        field.style.setProperty('--v', field.value + '%')
        attribute(field, 'aria-valuetext', live[key])
      }
    if (volume) {
      volume.value = String(Math.round(p.volume * 100))
      volume.style.setProperty('--v', volume.value + '%')
      attribute(volume, 'aria-valuetext', live.volume)
    }
    const choice: Record<string, string> = {
      clock: p.clock,
      weather: sky,
      stone: String(p.stone),
      pump: p.pump,
      coat: p.coat,
      desk: p.desk,
      position: p.position,
      timer: String(this.delay),
      captions: p.captions,
      tour: p.tour,
      music: p.music,
      quality: p.quality,
      duration: String(p.minutesPerDay),
      hour: e.hour < 5 || e.hour >= 19.5 ? '22' : e.hour < 7.5 ? '6.25' : e.hour < 16.65 ? '12' : '17.85'
    }
    for (const el of all('[data-choice]'))
      attribute(el, 'aria-pressed', el.dataset.value === choice[el.dataset.choice!])
  }
  private bell: FloatToy | null = null
  private bellTurn = 0
  update(now: number) {
    this.room.paint(this.resting && !document.hidden, this.tank, this.display.frame)
    this.book.song?.tick(this.audio.cursor)
    this.book.booth?.tick(now)
    this.book.windowPreview?.tick(this.display.frame)
    const action = this.pad.poll(now)
    if (action) this.controller(action)
    if (now < this.refreshAt) return
    this.refreshAt = now + 160
    this.audio.update(
      this.tank,
      this.screen.visible,
      this.bedtime.gain(),
      this.book.song ? undefined : this.view.tour?.fish,
      this.screen.featuredHome
    )
    const toy = this.tank.toy
    if (this.bell !== toy) {
      this.bell = toy
      this.bellTurn = 0
    }
    if (toy && this.bellTurn !== toy.serial) {
      this.bellTurn = toy.serial
      if (this.effects && toy.id === 4)
        this.audio.pluck(
          0.5 + toy.x / (viewHeight(toy.z) * this.tank.aspect),
          this.tank.eco.night,
          [72, 74, 76, 79, 81, 84][toy.tune]
        )
    }
    if (this.resting || this.screen.open) this.paintDesk()
    if (this.resting) this.screen.bar?.sync(this.tank.eco.prefs.sound && this.audio.active, !!this.view.tour)
    if (this.inPlay) this.updatePlay()
    if (
      !this.panel &&
      !this.editor.active &&
      !this.inPlay &&
      this.placing < 0 &&
      !this.resting &&
      (this.full || this.tank.eco.prefs.hide) &&
      now - this.lastActive > (this.tank.keeper.life?.single && !this.full ? 20000 : 3800)
    )
      this.rest()
    if (this.hovered && this.inspect(this.pointer.x, this.pointer.y) !== this.hovered) this.unhover()
    const k = this.tank.keeper
    if (k.lastEvent) {
      const story = k.lastEvent
      k.lastEvent = null
      if (!this.resting && !this.editor.active && this.placing < 0) {
        if (gamePage(this.panel)) this.book.celebrate(story.title)
        else if (!this.panel) this.notify(story.title, 3300)
        if (story.rare && this.effects && !this.resting) this.audio.chirp()
      }
      this.onSave()
    }
    if (!this.resting) this.refresh()
  }
}
