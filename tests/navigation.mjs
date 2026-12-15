// Check the focus order through live controls, scrolling pages and
// redraws. Drive one pad poll at a time to distinguish a tap from a hold.
import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--disable-dev-shm-usage', '--disable-webgl']
})
try {
  const html = await readFile(process.env.BUILD_HTML || new URL('../index.html', import.meta.url), 'utf8')
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' })
  await page.context().setOffline(true)
  await page.evaluate(() => {
    window.__testReef = true
    window.requestAnimationFrame = () => 0
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.evaluate(() => {
    location.hash = 'pair'
  })
  await page.setContent(html)
  await page.evaluate(async () => {
    await document.fonts.ready
    display.render(0.1)
    ui.refresh()
    window.pad = {
      connected: true,
      axes: [0, 0],
      buttons: Array.from({ length: 16 }, () => ({ pressed: false }))
    }
    Object.defineProperty(navigator, 'getGamepads', { value: () => [pad] })
    window.dispatchEvent(new Event('gamepadconnected'))
    window.clock = performance.now()
    window.frame = (delta = 20) => {
      clock += delta
      ui.update(clock)
    }
    window.tap = (button) => {
      pad.buttons[button].pressed = true
      frame()
      pad.buttons[button].pressed = false
      frame()
    }
  })
  const key = (k) => page.keyboard.press(k)
  const read = (fn) => page.evaluate(fn)
  for (const [width, height] of [
    [320, 568],
    [844, 390],
    [1280, 720],
    [2560, 1440]
  ]) {
    await page.setViewportSize({ width, height })
    await key('b')
    assert.equal(await read(() => ui.book.page), 'myfish')
    const count = await read(
      () =>
        Array.from(
          document.querySelectorAll('#panel button:not(:disabled),#panel input:not(:disabled)')
        ).filter((b) => b.offsetHeight).length
    )
    for (let i = 0; i < count; i++) {
      assert(await read(() => document.activeElement.closest('#panel') !== null))
      await key('Tab')
    }
    await key('Shift+Tab')
    assert(await read(() => document.activeElement.matches('.resident')))
    await key('Enter')
    assert.equal(await read(() => ui.book.page), 'fish')
    await key('Escape')
    assert(await read(() => document.activeElement.matches('.resident')))
    await key('Escape')
    await read(() => tap(3))
    assert.equal(await read(() => ui.panel), 'guide')
    await read(() => {
      pad.buttons[13].pressed = true
      frame()
    })
    assert.equal(await read(() => document.activeElement.dataset.fish), '0')
    await read(() => frame(379))
    assert.equal(await read(() => document.activeElement.dataset.fish), '0')
    await read(() => frame(7))
    assert.equal(await read(() => document.activeElement.dataset.fish), '1')
    await read(() => {
      frame(166)
      pad.buttons[13].pressed = false
      frame()
    })
    assert.equal(await read(() => document.activeElement.dataset.fish), '2')
    await read(() => tap(4))
    assert.equal(await read(() => document.activeElement.dataset.fish), '1')
    await read(() => tap(5))
    assert.equal(await read(() => document.activeElement.dataset.fish), '2')
    await read(() => {
      tap(0)
      tap(1)
      tap(1)
      tap(1)
    })
    assert.equal(await read(() => ui.panel), null)
    const report = await read(() => {
      const pages = [
        'settings',
        'studio',
        'desk',
        'light',
        'weather',
        'bubble',
        'shelf',
        'booth',
        'tunes',
        'find',
        'ecosystem',
        'guide',
        'field',
        'shop',
        'myfish',
        'nursery',
        'handbook',
        'garden',
        'progress',
        'route',
        'wildlife',
        'schools'
      ]
      const errors = []
      let total = 0
      for (const view of pages) {
        ui.popup(view, undefined, true)
        const box = document.querySelector('#panel')
        const targets = Array.from(box.querySelectorAll('button:not(:disabled), input:not(:disabled)')).filter(
          (b) => b.offsetWidth > 0 && b.offsetHeight > 0
        )
        if (view === 'find') {
          if (document.activeElement.id !== 'find') errors.push('Search field not focused')
          targets[0].focus()
        }
        for (let i = 0; i < targets.length; i++) {
          const current = document.activeElement,
            b = current.getBoundingClientRect()
          const label = current.getAttribute('aria-label') || current.innerText.trim()
          const frame = current.closest('.panel-body,.book-content') || box
          const bounds = frame.getBoundingClientRect()
          if (!label) errors.push(view + ' has an unlabeled ' + current.className)
          if (current !== targets[i]) errors.push(view + ' lost focus at ' + i)
          if (!b.height || b.bottom < bounds.top + 1 || b.top > bounds.bottom - 1)
            errors.push(view + ' outside scroll area ' + label)
          total++
          tap(5)
        }
        if (document.activeElement !== targets[0]) errors.push(view + ' failed to wrap')
        ui.close()
      }
      return { total, errors }
    })
    assert.deepEqual(report.errors, [])
    console.log(
      'PASS',
      width,
      height,
      'tabbing, input fields, scrolling, held and released buttons,',
      report.total,
      'controls'
    )
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
