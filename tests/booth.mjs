import { chromium } from 'playwright-core'
import { readFile, copyFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
import sharp from 'sharp'

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8')
for (const gl of [false, true]) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--disable-dev-shm-usage', gl ? '--enable-unsafe-swiftshader' : '--disable-webgl']
  })
  const mode = gl ? 'WebGL' : 'Software'
  const issues = []
  try {
    const ctx = await browser.newContext({
      viewport: { width: 1060, height: 650 },
      reducedMotion: 'reduce',
      acceptDownloads: true
    })
    const p = await ctx.newPage()
    await p.context().setOffline(true)
    p.on('pageerror', (e) => issues.push(e.message.slice(0, 180)))
    p.on('console', (e) => {
      if (e.type() === 'error') issues.push(e.text().slice(0, 180))
    })
    p.setDefaultTimeout(16000)
    await p.evaluate(() => {
      window.__testReef = true
    })
    await p.evaluate(() => {
      location.hash = 'pair'
    })
    await p.setContent(html)
    await p.waitForFunction(() => window.tank && tank.time > 0.15)
    const click = (s) => p.locator(s).first().click()
    const booth = (id) => click('[data-booth=' + id + ']')
    const read = (fn) => p.evaluate(fn)
    const grab = async (action = 'save') => {
      const [file] = await Promise.all([p.waitForEvent('download', { timeout: 32000 }), booth(action)])
      return file
    }
    const frame = () => read(() => document.querySelector('#shot').toDataURL())
    await p.keyboard.press('Shift+c')
    await booth('freeze')
    const current = await frame()
    const time = await read(() => tank.time)
    await p.waitForFunction((now) => tank.time > now + 0.5, time)
    assert.equal(current, await frame())
    await booth('Picnic')
    await p.locator('#inscription').fill('Weekends with Mochi ♥')
    const png = async (w, h, tag) => {
      const file = await grab()
      assert(file.suggestedFilename().endsWith('.png'))
      const src = await file.path()
      if (process.env.ART_DIR) await copyFile(src, process.env.ART_DIR + '/' + mode + tag + '.png')
      const result = await sharp(src).metadata()
      assert.equal(result.width, w)
      assert.equal(result.height, h)
      const sample = await sharp(src).resize(320, 320, { fit: 'fill' }).toBuffer()
      const colors = await sharp(sample).stats()
      for (const c of colors.channels.slice(0, 3)) assert(c.stdev > 18)
    }
    await png(3840, 2160, 'Wide')
    await booth('Phone')
    await booth('Moon')
    const before = await frame()
    const rect = await p.locator('#shot').boundingBox()
    const x = rect.x + rect.width * 0.5,
      y = rect.y + rect.height * 0.5
    await p.mouse.move(x, y)
    await p.mouse.down()
    await p.mouse.move(x + 31, y + 10, { steps: 4 })
    await p.mouse.up()
    assert.notEqual(before, await frame())
    await p.mouse.wheel(0, -210)
    await p.waitForFunction(() => ui.book.booth.shot.zoom > 1.2)
    await booth('fit')
    assert.equal(before, await frame())
    await booth('left')
    await png(2160, 3840, 'Phone')
    await booth('Square')
    await booth('Film')
    await png(2160, 2160, 'Square')
    await booth('Clean')
    assert(await p.locator('#inscription').isDisabled())
    await booth('freeze')
    await p.waitForFunction((s) => document.querySelector('#shot').toDataURL() !== s, await frame())
    console.log(
      'PASS ',
      mode,
      'freeze, zoom, drag, pan, fit, live, caption and 4K wide, square and phone PNG exports'
    )
    await booth('Screen')
    await p.setViewportSize({ width: 960, height: 540 })
    await p.waitForFunction(() => document.querySelector('#shot').height === 360)
    const filePromise = p.waitForEvent('download', { timeout: 27000 })
    await booth('record')
    await p.waitForSelector('.on-air')
    assert(await p.locator('[data-booth=freeze]').isDisabled())
    await p.waitForFunction(() => ui.book.booth.clip.left < 8.8)
    await p.setViewportSize({ width: 684, height: 713 })
    await p.waitForFunction(() => display.frame.height > 0 && ui.book.booth.clip.left < 7)
    const file = await filePromise
    assert.match(file.suggestedFilename(), /\.(webm|mp4)$/)
    const src = await file.path()
    if (process.env.ART_DIR)
      await copyFile(
        src,
        process.env.ART_DIR + '/' + mode + 'Clip.' + file.suggestedFilename().split('.').at(-1)
      )
    assert((await readFile(src)).byteLength > 11000)
    // Decode the actual saved file using a separate player and check its pixels.
    const player = await p.context().newPage()
    await player.setContent('<input type="file"><video muted></video>')
    await player.setInputFiles('input', src)
    const video = await player.evaluate(async () => {
      const v = document.querySelector('video')
      const c = document.createElement('canvas')
      const colors = c.getContext('2d', { willReadFrequently: true })
      c.width = 120
      c.height = 68
      const count = () => {
        colors.drawImage(v, 0, 0, 120, 68)
        const data = colors.getImageData(0, 0, 120, 68).data
        const hues = new Set(new Uint32Array(data.buffer))
        return hues.size
      }
      v.src = URL.createObjectURL(document.querySelector('input').files[0])
      v.playbackRate = 4
      const done = new Promise((resolve, reject) => {
        const alarm = setTimeout(() => reject(Error('could not decode clip')), 17000)
        v.onended = () => {
          clearTimeout(alarm)
          resolve()
        }
        v.onerror = () => {
          clearTimeout(alarm)
          reject(Error('bad media'))
        }
      })
      await v.play()
      let variety = 0
      v.ontimeupdate = () => {
        variety = Math.max(count(), variety)
      }
      await done
      return {
        w: v.videoWidth,
        h: v.videoHeight,
        age: v.currentTime,
        variety,
        decoded: v.getVideoPlaybackQuality().totalVideoFrames
      }
    })
    await player.close()
    assert.equal(video.w, 1280)
    assert.equal(video.h, 720)
    assert(video.age > 7.9 && video.age < 13, JSON.stringify(video))
    assert(video.variety > 150 && video.decoded > 10)
    let extra = 0
    p.on('download', () => extra++)
    await booth('record')
    await booth('discard')
    await p.waitForFunction(() => !ui.book.booth.clip)
    await p.keyboard.press('Escape')
    await p.waitForFunction(() => !ui.panel)
    assert.equal(extra, 0)
    assert.deepEqual(issues, [])
    console.log('PASS ', mode, 'clip playback, resizing and cancel', video)
    if (!gl) {
      const limited = await p.context().newPage()
      await limited.evaluate(() => {
        delete window.MediaRecorder
      })
      await limited.evaluate(() => {
        location.hash = 'pair'
      })
      await limited.setContent(html)
      await limited.keyboard.press('Shift+c')
      assert.equal(await limited.locator('[data-booth=record]').count(), 0)
      assert(await limited.locator('[data-booth=save]').isEnabled())
      console.log('PASS  Still pictures when recording is unsupported')
    }
  } finally {
    await browser.close()
  }
}
