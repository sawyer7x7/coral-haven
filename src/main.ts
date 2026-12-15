import { prepareDesktop } from './installation.ts'
import { Tank } from './tank.ts'
import { Aquarium, textures } from './scene.ts'
import { Controls } from './controls.ts'

import { ReefScreen } from './screen.ts'
import { ReefFiles } from './files.ts'

import { begin } from './begin.ts'

async function start() {
  prepareDesktop()
  const tank = new Tank(
    Math.max(innerWidth, 1) / Math.max(innerHeight, 1),
    location.hash === '#classic' ? 'classic' : 'journey'
  )
  tank.eco.prefs.reducedFlash = matchMedia('(prefers-reduced-motion: reduce)').matches
  tank.keeper.seed = crypto.getRandomValues(new Uint32Array(1))[0]
  const files = new ReefFiles(tank)
  if (files.vacant) {
    const choice = await begin(files)
    if (choice) tank.establish(choice.kind, choice.focus, choice.name)
    files.firstSave()
  }
  const save = () => files.save()
  const canvas = document.querySelector<HTMLCanvasElement>('#ocean')!
  const display = new Aquarium(canvas, tank, textures())
  const screen = new ReefScreen(() => display.frame, tank)
  const ui = new Controls(tank, display, files, screen)
  // Resize the backing buffer and paint it in the same frame. This prevents
  // blank flashes while resizing a window or moving it between monitors.
  let pendingResize = false
  window.addEventListener('resize', () => {
    pendingResize = true
  })
  window.addEventListener('pagehide', save)
  let last = 0,
    nextSave = 0,
    due = 0
  document.addEventListener('visibilitychange', () => {
    last = 0
    due = 0
    if (document.hidden) save()
  })
  let activeHost = window as Window
  function present(now: number, host: Window) {
    if (ui.paused(now)) {
      last = due = 0
      return
    }
    if (host !== activeHost) {
      activeHost = host
      pendingResize = true
      last = due = 0
    }
    // Keep a second display economical. The classic mode matches the fixed
    // 30 Hz simulation. Carry fractional frames forward on high-refresh displays.
    const fps = { Auto: 30, High: 60, Eco: 24 }[tank.eco.prefs.quality]
    if (pendingResize) {
      display.resize(host)
      pendingResize = false
      due = 0
    }
    if (now < due - 0.7) return
    const interval = 1000 / fps
    due = now - due > interval ? now + interval : due + interval
    const elapsed = last ? Math.max(0, (now - last) / 1000) : 0
    last = now
    tank.keeper.displaying = ui.displaying
    tank.keeper.paradeHeld = !!(display.view.follow || display.view.tour?.held)
    tank.keeper.wideShot = display.view.wideShot
    const dt = files.frame(Date.now(), elapsed)
    tank.advance(dt)
    if (ui.needsTankFrame) display.render(dt)
    else display.view.update(dt)
    screen.present()
    ui.update(now)
    if (now > nextSave) {
      save()
      nextSave = now + 15000
    }
  }
  function draw(now: number) {
    requestAnimationFrame(draw)
    if (!document.hidden) present(now, window)
  }
  // Only one clock advances the tank. A visible display window can take
  // over frame delivery while the original page is in the background.
  screen.onFrame = (host) => present(performance.now(), host)
  screen.onResize = () => {
    if (document.hidden) pendingResize = true
  }
  if ('__testReef' in window) Object.assign(window, { display, tank, ui })
  requestAnimationFrame(draw)
}
start()
