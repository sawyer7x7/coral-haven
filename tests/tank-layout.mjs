// Exercise the crowded parts of the new journey in portrait, landscape
// and widescreen. The main layout suite uses the original 24-fish shelf.
import { chromium } from 'playwright-core'
import { readFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--disable-webgl', '--disable-dev-shm-usage']
})
const problems = []
let count = 0
try {
  const p = await browser.newPage({
    viewport: { width: 1280, height: 720 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce'
  })
  await p.context().setOffline(true)
  p.on('pageerror', (e) => problems.push(e.message.slice(0, 160)))
  await p.evaluate(() => {
    window.__testReef = true
    window.requestAnimationFrame = () => 0
  })
  await p.evaluate(() => {
    location.hash = 'pair'
  })
  await p.setContent(
    await readFile(process.env.BUILD_HTML || new URL('../index.html', import.meta.url), 'utf8')
  )
  await p.evaluate(async () => {
    await document.fonts.ready
    ui.refresh()
    window.first = tank.save()
    tank.keeper.start(tank.roster[0], tank.roster[1])
    tank.advance(34)
    window.third = tank.save()
    tank.keeper.claim('hatch')
    window.ready = tank.save()
    tank.keeper.openTank(1, true)
    window.second = tank.save()
  })
  for (const [width, height] of [
    [320, 568],
    [344, 690],
    [360, 640],
    [375, 813],
    [390, 844],
    [412, 915],
    [430, 869],
    [481, 772],
    [501, 790],
    [540, 768],
    [557, 360],
    [568, 320],
    [598, 338],
    [600, 423],
    [650, 333],
    [690, 760],
    [768, 424],
    [844, 390],
    [890, 650],
    [900, 600],
    [1032, 740],
    [1080, 1920],
    [1131, 720],
    [1164, 650],
    [1221, 690],
    [1280, 720],
    [1366, 768],
    [1920, 1080],
    [3440, 1440],
    [3840, 2160]
  ]) {
    await p.setViewportSize({ width, height })
    const batch = await p.evaluate(() => {
      let n = 0
      const issues = []
      const q = (s) => document.querySelector(s)
      const visible = (node) =>
        node.getBoundingClientRect().width && getComputedStyle(node).visibility === 'visible'
      const list = (sel) => [...document.querySelectorAll(sel)].filter(visible)
      const type = (e) =>
        [e.dataset.act || e.dataset.open || e.className, e.dataset.id].filter(Boolean).join('-')
      const check = (name) => {
        n++
        const controls = list('.topbar button,.dock button')
        for (let i = 0; i < controls.length; i++) {
          const e = controls[i],
            a = e.getBoundingClientRect()
          if (a.left < -0.5 || a.top < -0.5 || a.right > innerWidth + 0.5 || a.bottom > innerHeight + 0.5)
            issues.push(name + ': ' + type(e) + ' outside')
          for (const f of controls.slice(i + 1)) {
            const b = f.getBoundingClientRect()
            if (
              Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
              Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1
            )
              issues.push(name + ': ' + type(e) + ' over ' + type(f))
          }
        }
        const box = q('#panel')
        if (!visible(box)) return
        const r = box.getBoundingClientRect()
        for (const e of list(
          '#panel button,#panel .book-content,#panel .book-head,#panel .room-mat,#panel .tank-detail,#panel .tool-row'
        )) {
          const b = e.getBoundingClientRect()
          const clip = e.scrollWidth - e.clientWidth
          if (clip > 3) issues.push(name + ': ' + type(e) + ' horizontal overflow ' + clip)
          if (b.left < r.left - 1 || b.right > r.right + 1)
            issues.push(name + ': ' + type(e) + ' edge of window')
        }
      }
      const show = (label, data) => {
        ui.close()
        if (!tank.restore(data)) throw Error('Invalid ' + label)
        ui.currencyStamp = -1
        ui.refresh()
        check(label)
      }
      show('starter', first)
      ui.popup('tanks')
      for (const button of ['0', '1', '2', '3', '4', '5']) {
        q('[data-act=tank-pick][data-id="' + button + '"]').click()
        check('tank ' + button)
      }
      q('[data-act=tank-page][data-id=tools]').click()
      check('equipment')
      ui.popup('progress')
      check('journal')
      ui.popup('windows')
      check('room')
      q('[data-id=City]').click()
      check('locked room')
      show('hatchling', third)
      ui.popup('nursery')
      check('birth')
      ui.popup('tanks')
      check('claim goals')
      show('upgrade', ready)
      ui.popup('tanks')
      check('move')
      show('unlocked', second)
      ui.popup('tanks')
      check('next')
      q('[data-act=tank-page][data-id=tools]').click()
      check('upgrade gear')
      ui.close()
      return { n, issues }
    })
    if (batch.issues.length) problems.push([width, batch.issues])
    count += batch.n
  }
  assert.deepEqual(problems, [])
  console.log('PASS', count, 'tank, journal, equipment, first steps, hatch and window views from 320 px to 4K')
} finally {
  await browser.close()
}
