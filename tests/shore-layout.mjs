// Test both ends of the campaign. Every main menu must also be safe when
// there is only one fish, no eligible breeding pair, and an empty wallet.
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { showcase } from './showcase.mjs'
import { Tank } from '../src/tank.ts'
import { growWhileAway } from '../src/whileaway.ts'

const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--disable-webgl', '--disable-dev-shm-usage']
})
const pages = [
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
  'seasons',
  'settings',
  'desk',
  'studio',
  'light',
  'weather',
  'bubble',
  'ecosystem',
  'guide',
  'files',
  'help'
]
const all = []
try {
  const p = await b.newPage({ offline: true, viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' })
  const problems = new Map()
  const errors = []
  const url = 'http://127.0.0.1:8765/'
  const html = await readFile(process.env.BUILD_HTML || new URL('../index.html', import.meta.url))
  await p.route(url, (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html }))
  p.on('pageerror', (e) => errors.push(e.stack?.slice(0, 300)))
  await p.addInitScript(() => {
    window.__testReef = true
    window.requestAnimationFrame = () => 0
  })
  await p.goto(url)
  await p.evaluate(() => document.fonts.ready)
  const completed = showcase().at(-1)
  // Worst-case length for the save format.
  for (const f of completed.residents) f.profile.name = 'W'.repeat(16)
  completed.aquarium = 'W'.repeat(16)
  const sizes = [
    [320, 568],
    [360, 740],
    [390, 844],
    [440, 720],
    [510, 780],
    [568, 320],
    [650, 377],
    [688, 721],
    [810, 585],
    [912, 650],
    [1140, 620],
    [1280, 720],
    [1440, 900],
    [1920, 1080],
    [3440, 1440]
  ]
  const note = (view, items) => {
    for (const r of items) {
      const key = [view.split('-')[0], ...r.slice(0, 3)].join('/')
      if (!problems.has(key)) problems.set(key, [view, r])
    }
  }
  // Capture natural courtship, incubation and arrival in the starter home.
  // The bigger menus in a completed sanctuary follow a different layout.
  const t = new Tank()
  assert(t.establish(14, 0, 'W'.repeat(16)))
  growWhileAway(t, 3600)
  assert(t.keeper.purchase('fish15'))
  t.roster[1].profile.name = 'W'.repeat(16)
  growWhileAway(t, 220)
  assert(t.keeper.localLife.court.progress > 0)
  const pair = t.save()
  for (let n = 0; n < 180 && !t.keeper.egg; n++) growWhileAway(t, 20)
  assert(t.keeper.egg)
  const egg = t.save()
  growWhileAway(t, 360)
  assert.equal(t.keeper.newborn, 2)
  t.roster[2].profile.name = 'W'.repeat(16)
  const states = [null, null, completed, pair, egg, t.save()]
  for (let n = 0; n < states.length; n++) {
    if (n === 1) {
      for (const [w, h] of sizes) {
        await p.setViewportSize({ width: w, height: h })
        await p.evaluate(() => document.querySelector('[data-starter="0"]').click())
        note(
          'release-' + w,
          await p.evaluate(() => {
            const issues = []
            const form = document.querySelector('#land')
            for (const el of [form, ...document.querySelectorAll('#land button,#land input')]) {
              const r = el.getBoundingClientRect()
              if (r.left < -0.5 || r.right > innerWidth + 1 || el.scrollWidth > el.clientWidth + 2)
                issues.push(['choose', 'element', el.className, r.left, r.width, el.scrollWidth])
            }
            return issues
          })
        )
      }
      await p.fill('#founder-name', 'W'.repeat(16))
      await p.click('#land [type=submit]')
      await p.evaluate(() => {
        display.resize()
        tank.advance(0.1)
        display.render(0.01)
        ui.update(performance.now())
        ui.refresh()
      })
      assert.equal(await p.evaluate(() => tank.roster.length), 1)
    }
    const install = async () =>
      p.evaluate((s) => {
        ui.close()
        if (!tank.restore(s)) throw Error('Invalid exhibit snapshot')
        ui.restoreView('')
        display.resize()
        tank.advance(0.13)
        display.render(0.01)
        ui.update(performance.now())
        ui.refresh()
      }, states[n])
    if (n >= 2 && n !== 5) await install()
    for (const [width, height] of sizes) {
      if (n === 5) await install()
      await p.setViewportSize({ width, height })
      const { views, bad } = await p.evaluate(
        ({ n, pages }) => {
          const bad = []
          let views = 0
          const $ = (s) => document.querySelector(s),
            list = (s) => [...document.querySelectorAll(s)]
          const visible = (el) =>
            el && el.getBoundingClientRect().width > 0 && getComputedStyle(el).visibility !== 'hidden'
          const tag = (el) =>
            el.dataset.act || el.dataset.open || el.dataset.do || el.id || el.className || el.nodeName
          if (!n) {
            const land = $('#founder')
            for (const el of [land, ...list('#land button,#founder h1,.shore-foot button')]) {
              const rect = el.getBoundingClientRect()
              if (rect.left < -0.5 || rect.right > innerWidth + 1 || el.scrollWidth > el.clientWidth + 2)
                bad.push(['shore', 'element', tag(el), rect.left, rect.width, el.scrollWidth])
            }
            return { views: 1, bad }
          }
          ui.close()
          ui.refresh()
          const root = $('#panel')
          const audit = (name) => {
            views++
            const pane = root.getBoundingClientRect()
            const issue = (e, m, d) => bad.push([name, m, tag(e), Math.round(d)])
            if (!visible(root)) {
              const controls = list('.topbar button,.dock button').filter(visible)
              for (const [i, b] of controls.entries()) {
                const r = b.getBoundingClientRect()
                if (r.left < -1 || r.right > innerWidth + 1 || r.y < -1 || r.bottom > innerHeight + 1)
                  issue(b, 'off-screen', r.right - innerWidth)
                if (b.scrollWidth > b.clientWidth + 3) issue(b, 'label', b.scrollWidth - b.clientWidth)
                for (const o of controls.slice(0, i)) {
                  const a = o.getBoundingClientRect()
                  if (
                    Math.min(a.right, r.right) - Math.max(a.x, r.x) > 2 &&
                    Math.min(a.bottom, r.bottom) - Math.max(a.y, r.y) > 2
                  )
                    issue(b, 'covers ' + tag(o), a.right - r.x)
                }
              }
            } else {
              if (pane.x < -1 || pane.right > innerWidth + 1 || pane.y < -1 || pane.bottom > innerHeight + 1)
                issue(root, 'off-screen', Math.min(pane.y, pane.x, innerHeight - pane.bottom))
              for (const e of list(
                '#panel button,#panel input,.book-content,.panel-body,.habitation b,.habitation small,.habitation p,.habitation h3,.lake-page,.lake-portrait,.court-track,.birth-story,.hatchery h3'
              )) {
                if (!visible(e)) continue
                const r = e.getBoundingClientRect()
                // Horizontal sliders expose further candidates by scrolling.
                if (
                  !e.closest('.pioneers,.tape,.song-bars') &&
                  (r.left < pane.left - 1 || r.right > pane.right + 1)
                )
                  issue(e, 'edge', Math.max(r.right - pane.right, pane.left - r.left))
                if (e.tagName !== 'INPUT' && e.scrollWidth > e.clientWidth + 3 && e.clientWidth)
                  issue(e, 'overflow', e.scrollWidth - e.clientWidth)
              }
            }
          }
          audit('Main')
          const act = (name, id) =>
            root
              .querySelector('[data-act="' + name + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]'))
              ?.click()
          for (const name of n === 1
            ? pages
            : n === 2
              ? ['habitats', 'tanks', 'myfish', 'nursery', 'shelf', 'garden', 'progress', 'home', 'fish']
              : n === 3
                ? ['shop', 'fish', 'myfish', 'weather', 'nursery', 'habitats']
                : ['nursery']) {
            ui.close()
            ui.selected = tank.fish[0]
            try {
              ui.popup(name)
              ui.refresh()
              audit(name)
              if (name === 'nursery' && n === 3) {
                act('lake-auto')
                audit('Nesting paused')
                act('lake-auto')
                act('lake-more')
                audit('Choose a pair')
              }
              if (name === 'habitats') {
                if (n === 1 || n === 3) {
                  act('lake-more')
                  audit('Habitat journal')
                }
                for (const id of ['Tank room', 'Wildlife', 'Keeper log', 'Habitat']) {
                  act('hab-tab', id)
                  audit(id)
                }
                act('hab-pick')
                audit('Guide')
                act('hab-zone', 1)
                act('hab-house', n === 1 ? 0 : 5)
                if (n === 2) act('hab-select', 0)
                audit('Move')
                if (n === 2) {
                  act('hab-tab', 'Habitat')
                  act('curate', 5)
                  audit('Completed')
                  act('recast', 5)
                  audit('Exhibit')
                  act('exhibit-suggest', 5)
                  audit('Suggested')
                }
              }
              if (name === 'nursery' && n === 1) {
                act('parent', 1)
                audit('Missing parent')
              }
              if (name === 'fish' && n === 1) {
                for (const page of [
                  'family',
                  'traits',
                  'buddies',
                  'scrapbook',
                  'spots',
                  'party',
                  'post',
                  'hosts',
                  'index'
                ]) {
                  ui.book.go(page, { fish: 0 })
                  ui.refresh()
                  audit(page)
                }
              }
            } catch (e) {
              bad.push([name, 'exception', e.message, e.stack?.slice(0, 270)])
            }
          }
          ui.close()
          return { views, bad }
        },
        { n, pages }
      )
      note(['opening', 'first', 'late', 'pair', 'egg', 'birth'][n] + '-' + width, bad)
      all.push(views)
    }
  }
  if (problems.size) for (const [, x] of problems) console.log(JSON.stringify(x))
  if (errors.length) console.log('Errors', errors.slice(0, 5))
  console.log(
    all.reduce((a, b) => a + b),
    'views,',
    problems.size,
    'layout problems,',
    errors.length,
    'exceptions'
  )
  assert.equal(errors.length, 0)
  assert.equal(problems.size, 0)
} finally {
  await b.close()
}
