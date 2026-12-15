import { chromium } from 'playwright-core'
import { readFile } from 'node:fs/promises'
// Stress every fixed panel with a crowded reef, the widest saved names,
// a long journal, extended family lines and a full workshop.
const errors = []
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--disable-dev-shm-usage', '--disable-webgl']
})
const problems = {}
let steps = 0
try {
  const p = await browser.newPage({
    viewport: { width: 1280, height: 720 },
    reducedMotion: 'reduce',
    hasTouch: true,
    isMobile: true
  })
  await p.evaluate(() => {
    location.hash = 'classic'
    window.__testReef = true
    window.requestAnimationFrame = () => 0
  })
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 200)))
  await p.setContent(
    await readFile(process.env.BUILD_HTML || new URL('../index.html', import.meta.url), 'utf8')
  )
  await p.evaluate(async () => {
    await document.fonts.ready
    const k = tank.keeper
    k.reward(162435, 4354)
    for (let i = 0; i < 6; i++) {
      tank.eco.elapsed = k.nextVisit
      k.tick()
      if (i < 3) {
        k.plant()
        k.tend(i)
      }
      if (i > 0) k.purchase('scene' + i)
      k.purchase('hat' + i)
      k.purchase('fish' + i)
    }
    for (let i = 6; i <= 9; i++) k.purchase('scene' + i)
    k.pin({ kind: 0, picks: [3, 2, 2, 5, 6] })
    k.pin({ kind: 11, picks: [2, 3, 0, 3, 5] })
    k.pin({ kind: 0, picks: [0, 0, -1, -1, -1] })
    k.gather()
    k.garden.pearls = 109
    k.pack(0)
    k.purchase('hat10')
    k.ocean.seen = ['Sunbeam shoal', 'Moon jellies', 'Sea angels', 'Sea sparkle']
    k.wildlife('Sunbeam shoal')
    k.wear(tank.roster[5], 10)
    k.wear(tank.roster[23], 10)
    k.wear(tank.roster[0], 10)
    tank.roster[5].profile.buddy = 23
    tank.roster[23].profile.buddy = 5
    for (const id of [0, 1, 5, 16, 17, 20, 22, 23]) {
      const f = tank.roster[id]
      f.profile.name = 'WWWWWWWWWWWWWWWW'
      f.profile.bond = 20
    }
    k.start(tank.roster[0], tank.roster[1], true)
    k.egg.due = k.time
    k.tick()
    k.newborn = null
    k.stock.charm = 2
    for (let i = 0; i < 6; i++) {
      k.purchase('decor' + i)
      k.craft(i)
    }
    for (let i = 0; i < 15; i++) k.rememberSpot(tank.roster[23], i)
    tank.roster[23].profile.spot = 5
    tank.eco.elapsed += 80
    k.tick()
    k.version++
    tank.roster.at(-1).profile.name = 'WWWWWWWWWWWWWWWW'
    k.enterShow(3, tank.roster.at(-1))
    tank.eco.day = 486
    tank.eco.setHour(23.77)
    display.render(0.1)
    ui.refresh()
  })
  await p.evaluate((n) => {
    window.notices = !!n
  }, process.env.NOTICES)
  const sample = [
    [320, 568],
    [344, 699],
    [360, 647],
    [375, 812],
    [390, 844],
    [412, 915],
    [432, 696],
    [480, 675],
    [540, 768],
    [568, 320],
    [600, 424],
    [650, 333],
    [690, 760],
    [768, 420],
    [844, 390],
    [900, 600],
    [1032, 740],
    [1080, 720],
    [1164, 650],
    [1280, 720],
    [1920, 1080],
    [2560, 1440],
    [3840, 2160]
  ]
  for (const [width, height] of sample) {
    await p.setViewportSize({ width, height })
    const { failures, views } = await p.evaluate(() => {
      const failures = []
      const $ = (s) => document.querySelector(s),
        $$ = (s) => Array.from(document.querySelectorAll(s))
      const area = $('#panel')
      let views = 0
      function check(name) {
        if (area.classList.contains('book') && window.notices)
          ui.book.tell('Welcome, WWWWWWWWWWWWWWWW! · In lagoon')
        views++
        const mode = area.dataset.page ?? area.dataset.panel ?? ''
        const shown = (e) =>
          !!e && e.getBoundingClientRect().height > 0 && getComputedStyle(e).visibility !== 'hidden'
        const tag = (e) => e.dataset?.act || e.dataset?.open || e.id || e.className || e.nodeName
        const add = (err, item, value) => failures.push([name || mode, err, item, Math.round(value)])
        const pane = area.getBoundingClientRect()
        if (shown(area)) {
          if (pane.left < -1 || pane.right > innerWidth + 1 || pane.top < -1 || pane.bottom > innerHeight + 1)
            add('outside', 'panel', Math.min(pane.left, pane.top, innerHeight - pane.bottom))
          for (const control of $$('.topbar button,.dock button').filter(shown)) {
            const r = control.getBoundingClientRect()
            const overlap = Math.min(r.bottom, pane.bottom) - Math.max(r.top, pane.top)
            if (overlap > 0 && Math.min(r.right, pane.right) > Math.max(r.left, pane.left))
              add('covered', tag(control), overlap)
          }
          const frame = $('.book-content,.panel-body')
          if (frame && shown(frame) && frame.clientHeight < 91) add('short', 'content', frame.clientHeight)
          const focus = $$('#panel button,#panel input').filter(shown)
          for (const e of focus) {
            const box = e.getBoundingClientRect()
            if (box.right > pane.right + 1 || box.left < pane.left - 1)
              add('button edge', tag(e), Math.max(box.right - pane.right, pane.left - box.left))
            if (e.scrollWidth - e.clientWidth > 2 && e.tagName === 'BUTTON')
              add('button text', tag(e), e.scrollWidth - e.clientWidth)
          }
          for (const e of $$('#panel *:not(svg):not(svg *)')) {
            if (
              !shown(e) ||
              e.classList.contains('reader') ||
              e.tagName === 'BUTTON' ||
              e.tagName === 'INPUT' ||
              e.clientWidth < 14 ||
              e.classList.contains('tank-tile') ||
              e.classList.contains('portrait') ||
              getComputedStyle(e).display === 'inline'
            )
              continue
            if (e.scrollWidth - e.clientWidth > 3) add('width', tag(e), e.scrollWidth - e.clientWidth)
          }
        } else {
          const head = $('.brand').getBoundingClientRect(),
            info = $('.instruments').getBoundingClientRect()
          if (head.right > info.left + 1) add('logo', 'toolbar', head.right - info.left)
          const controls = $$('.topbar button,.dock button').filter(shown)
          const seen = []
          for (const b of controls) {
            const r = b.getBoundingClientRect()
            if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1)
              add('outside', tag(b), r.left)
            for (const [other, q] of seen)
              if (
                Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 &&
                Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 1
              )
                add('overlap', tag(b) + '+' + tag(other), q.left - r.left)
            seen.push([b, r])
          }
        }
      }
      ui.close()
      ui.refresh()
      check('reef')
      const go = (page, patch = {}, label = page) => {
        ui.book.go(page, patch)
        check(label)
      }
      const open = (name) => {
        ui.popup(name)
        check(name)
      }
      for (const name of [
        'settings',
        'desk',
        'studio',
        'light',
        'weather',
        'bubble',
        'shelf',
        'booth',
        'tunes',
        'ecosystem',
        'guide',
        'files',
        'help',
        'myfish',
        'shop',
        'route',
        'wildlife',
        'history'
      ])
        open(name)
      open('home')
      for (const group of ['Family', 'Grow', 'Explore', 'Watch'])
        go('home', { homeTab: group }, 'menu-' + group)
      go('home', { homeIdea: 3 }, 'menu-tip')
      go('find', {}, 'menu-find')
      open('find')
      go('find', { group: 'Fish', query: '' }, 'find-fish')
      go('find', { group: 'Shop', query: 'Scene' }, 'find-scene')
      open('files')
      ui.files.choices = Array.from({ length: 6 }, (_, i) => ({ ...tank.save(), aquarium: 'W'.repeat(16) }))
      ui.popup('files')
      check('zip')
      ui.files.choose(0)
      ui.popup('files')
      check('zip-choice')
      open('toys')
      const oldBox = tank.keeper.toys
      go('pool', { plot: 4, fish: 23 }, 'bell-store')
      tank.keeper.toys = { owned: [0, 1, 2, 3, 4, 5], selected: 2, turns: Array(tank.roster.length).fill(61) }
      go('toys', {}, 'sub-live')
      go('pool', { plot: 2, fish: 23 }, 'floating-sub')
      go('toy-pal', { plot: 3, fish: 5 }, 'toy-player')
      go('pool', { plot: 4, fish: 23 }, 'invite-bell')
      tank.keeper.toys = oldBox
      open('stars')
      go('sky', { plot: 5, fish: 1 }, 'unseen-stars')
      go('sky-plan', { plot: 4, starMode: 2 }, 'first-stars')
      const former = tank.roster.slice(0, 2).map((f) => f.profile.genes.glow)
      for (let i = 0; i < 2; i++) tank.roster[i].profile.genes.glow = [2, 3]
      go('stars', {}, 'found-stars')
      go('sky', { plot: 5, fish: 1 }, 'matched-stars')
      go('sky-plan', { plot: 8, starMode: 2 }, 'plan-stars')
      go('nursery', { pair: [0, 1], trackStar: 5 }, 'star-parents')
      go('odds', { pair: [0, 1] }, 'star-odds')
      for (let i = 0; i < 2; i++) tank.roster[i].profile.genes.glow = former[i]
      open('atlas')
      go('passport')
      go('atlas', { port: 6 }, 'snow-map')
      go('souvenir', { port: 6, fish: 5 })
      go('traveler')
      go('atlas', { port: 7 }, 'port-map')
      open('myfish')
      ui.book.order = 'Favorites first'
      go('order')
      go('myfish', { selectedCard: { key: 'glow', choice: 5, slot: 1 }, group: 'Reef' }, 'selection')
      ui.book.order = 'Friendship'
      go('myfish', { selectedCard: { key: 'nature', choice: 2, slot: 1 } }, 'selection-2')
      for (const [key, choice] of Object.entries({ color: 0, glow: 4, pattern: 2, tail: 0, nature: 1 })) {
        const selectedCard = { key, choice, slot: 0 }
        go('index', { selectedCard }, 'index-' + key)
        go('card', { selectedCard }, 'detail-' + key)
      }
      open('treasures')
      for (const plot of [0, 2, 6, 7, 9, 10, 11]) go('treasure', { plot }, 'treasure-' + plot)
      go('sitter')
      open('shop')
      for (const category of ['Decor', 'Supplies', 'Hats', 'Scenes'])
        go('shop', { category }, 'shop-' + category)
      $('#panel [data-act=item][data-id=scene1]').click()
      check('scene')
      for (const id of ['scene6', 'scene7', 'scene8', 'scene9']) {
        go('shop', { category: 'Scenes' }, 'again-' + id)
        $('#panel [data-act=item][data-id=' + id + ']').click()
        check(id)
      }
      open('handbook')
      for (let chapter = 0; chapter < 9; chapter++) go('lesson', { chapter }, 'lesson' + chapter)
      go('history', { chart: { span: 3600, metric: 1, at: 0 } }, 'history-time')
      tank.keeper.patchwork = {
        turn: 15,
        made: 12,
        patches: Array.from({ length: 12 }, () => ({
          kind: 'play',
          target: 0,
          name: 'WWWWWWWWWWWWWWWW',
          day: 1,
          fish: 5,
          hat: 10
        })),
        notes: [
          { fish: 0, kind: 'pat', target: 0, done: { name: 'WWWWWWWWWWWWWWWW', hat: 10, day: 1 } },
          { fish: 5, kind: 'swim', target: 23 },
          { fish: 23, kind: 'hat', target: 0 }
        ]
      }
      open('requests')
      go('quilts', { plot: 1, pickFabric: 2 }, 'quilt')
      open('progress')
      for (const tab of ['Guests', 'Levels', 'Glows', 'Logbook']) go('progress', { tab }, tab)
      open('meadow')
      go('cutting', { plot: 0 }, 'free-cutting')
      go('cutting', { plot: 9 }, 'cross-cutting')
      tank.keeper.meadow.slots = [0, 4, 9]
      tank.keeper.meadow.growth.fill(1)
      tank.keeper.meadow.pollen.fill(1)
      open('meadow')
      go('bedswap', { plot: 2 }, 'plant-selection')
      go('cutting', { plot: 9 }, 'plant-swap')
      open('garden')
      tank.keeper.helpers = []
      go('garden', { tab: 'Helpers' }, 'helpers')
      tank.keeper.helpers = [0, 1, 2].map((id) => ({
        id,
        active: true,
        work: 1234,
        coat: 0,
        elapsed: 1,
        hellos: 81
      }))
      go('garden', { tab: 'Helpers' }, 'helpers-owned')
      go('team', { plot: 0, fish: 23 }, 'team-wide')
      tank.keeper.helpers[1].friends = tank.roster
        .slice(0, 16)
        .map((f, i) => ({ fish: f.id, day: 9001, count: i + 28, kind: f.kind }))
      tank.keeper.helpers[1].coat = 2
      go('team', { plot: 1, fish: 0 }, 'spa-log')
      go('colors', { plot: 0 })
      go('garden', { tab: 'Workshop' }, 'Workshop')
      go('plan', { plot: 3 })
      go('garden', { tab: 'Pearl post' }, 'Post')
      go('parcel', { plot: 1 })
      go('parcel', { plot: 0 }, 'thanks')
      open('seasons')
      open('tides')
      go('nursery')
      go('dreams', { dream: { kind: 11, picks: [2, 0, 0, 4, 5] } })
      go('sketch-kind')
      go('dreams', { editingGene: 'pattern' }, 'sketch-pattern')
      go('dreams', { editingGene: 'glow' }, 'sketch-glow')
      go('pinned')
      go('unpin-sketch')
      go('dream-plan')
      go('dream-plan', { dream: { kind: 0, picks: [3, 2, 2, 5, 6] } }, 'dream-with-wish')
      go(
        'nursery',
        { pair: [0, 1], trackDream: { goal: { kind: 0, picks: [3, 2, 2, 5, 6] } } },
        'dream-tracking'
      )
      open('shop')
      $('#panel [data-act=item][data-id=fish0]').click()
      check('adopt')
      go('carrier', { editingGene: 'color', orderCard: { key: 'color', choice: 2 } })
      go('carrier', { editingGene: 'nature', orderCard: { key: 'nature', choice: 5 } }, 'special-nature')
      open('nursery')
      go('fair')
      go('contest', { show: 0 }, 'show-eligible')
      go('nominate', { show: 0, fish: tank.roster.at(-1).id })
      go('contest', { show: 3 }, 'show-winner')
      go('contest', { show: 11 }, 'show-empty')
      go('match-show', { show: 10, showMode: 2 }, 'show-moon')
      go('nursery', { pair: [0, 1], trackShow: 11 }, 'track-ribbon')
      open('nursery')
      go('nursery', { pair: [0, 1], charm: true, desired: 6 }, 'wish-nursery')
      go('wishes')
      go('parent', { pick: 1 })
      go('odds', { pair: [0, 1] })
      go('planner', {
        wish: { pinned: true, target: { key: 'color', choice: 6 }, extra: { key: 'glow', choice: 2 } },
        charm: true
      })
      go('planner', { wish: { pinned: false, target: { key: 'glow', choice: 1 } } }, 'glow-planner')
      go('arrival', { fish: 30 })
      go('reunion', { fish: 23 })
      go('fish', { fish: 30 }, 'baby')
      go('fish', { fish: 5 })
      tank.roster[30].profile.note = 'W'.repeat(108)
      go('scrapbook', { fish: 30, milestone: 'welcome' }, 'hatch-poster')
      $('#panel [data-act=edit]').click()
      check('note-editor')
      $('#panel [data-act=edit]').click()
      go('scrapbook', { fish: 5, milestone: 'welcome' }, 'scrapbook')
      go('hosts', {}, 'choose-host')
      ui.book.back()
      delete tank.roster[5].profile.parties
      $('#panel [data-act=party][data-id="5"]').click()
      check('party')
      $('#panel [data-act=seat]').click()
      check('invite')
      $('#panel [data-act=party-pick]').click()
      $('#panel [data-act=wish-party]').click()
      check('cake')
      go('spots', { fish: 23 })
      go('spot', { fish: 23, plot: 0, fromLog: false }, 'spot')
      go('moments')
      go('spot', { fish: 23, plot: 1, fromLog: true }, 'moment')
      go('post', { print: 'Story', fish: 23, plot: 1, seal: 0 }, 'story')
      go('buddies')
      go('pal')
      go('cafe', { mix: [2, 3] })
      go('dress')
      go('post', { print: 'Portrait', fish: 23, seal: 0 })
      go('message')
      go('family', { fish: 23 })
      go('shop', { category: 'Fish', aisle: 'offshore' }, 'offshore')
      go('shop', { category: 'Fish', aisle: 'pond' }, 'pond')
      $('#panel [data-act=item][data-id="fish19"]').click()
      check('pond-offer')
      open('field')
      go('fieldnote', { plot: 0 }, 'field-note')
      go('fieldnote', { plot: 11 }, 'field-note-shop')
      open('guide')
      $('#panel [data-fish="11"]').click()
      check('offshore-offer')
      open('schools')
      const turns = tank.keeper.parade
      open('parade')
      turns.mode = 'Schools'
      go('parade', {}, 'no-schools')
      const web = { name: 'WWWWWWWWWWWWWWWW', members: tank.roster.slice(0, 30).map((f) => f.id), place: 2 }
      tank.keeper.schools.groups = Array(8).fill(web)
      tank.keeper.schools.previous = { members: [5, 6, 7, 8], place: 3 }
      go('schools', {}, 'groups')
      go('parade', {}, 'saved-parade')
      turns.mode = 'Families'
      go('parade', {}, 'family-parade')
      turns.home = web
      turns.cursor = 1
      go('parade', {}, 'active-parade')
      go('schools', {}, 'active-schools')
      turns.mode = 'Everyone'
      turns.home = null
      turns.cursor = -1
      go('swimmers', { draft: { ...web, index: 0, remove: false } }, 'members')
      go('swimmers', { draft: { ...web, index: 0, remove: true } }, 'remove')
      tank.keeper.schools.groups = []
      tank.keeper.schools.previous = null
      go('family', { fish: 23 })
      go('lineage', { fish: 23 })
      go(
        'lineage',
        { fish: 23, map: { target: 3, gene: 'nature', side: 1, zoom: 1.2, x: 103, y: 138 } },
        'highlight'
      )
      go('kin', { fish: 23 })
      go('compare', { fish: 23, against: 22, offset: 0 })
      go('compare', { fish: 0, against: 1, offset: 0 }, 'unrelated')
      go('trace', { fish: 23, trace: { key: 'nature', slot: 1, forward: false }, offset: 0 })
      go('trace', { fish: 20, trace: { key: 'tail', slot: 0, forward: true }, offset: 0 }, 'passed')
      go('trace', { fish: 30, trace: { key: 'glow', slot: 0, forward: false }, offset: 0 }, 'glow')
      go('traits', { fish: 30 })
      go('swap')
      return { failures, views }
    })
    steps += views
    for (const [name, why, what, n] of failures) {
      const key = [name, why, what].join('/')
      const entry = (problems[key] ??= { max: n, widths: new Set() })
      entry.max = Math.max(n, entry.max)
      entry.widths.add(width)
    }
    console.log('size', width, height, views, failures.length)
  }
  console.log(steps, 'views')
  for (const [id, e] of Object.entries(problems)) console.log(id, e.max, [...e.widths].join(','))
  if (errors.length || Object.keys(problems).length) throw Error('Check scene layouts. ' + errors.join(' '))
} finally {
  await browser.close()
}
