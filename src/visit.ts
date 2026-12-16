import example from '../assets/visit.json' with { type: 'json' }
import { Tank } from './tank.ts'
import { TankWall, arrangement } from './gallery.ts'
import { ReefAudio } from './audio.ts'
import { prepareViews } from './scenery-cache.ts'
import { vessels } from './journey.ts'
import { themes } from './home-themes.ts'
import { icon } from './icons.ts'

// The tour owns a disposable simulation and no file writer. The keeper's
// first aquarium stays empty even after a whole evening on this screen.
export function watchExample(done: () => void) {
  const size = () => Math.max(innerWidth, 1) / Math.max(innerHeight, 1)
  const t = new Tank(size())
  if (!t.restore(example)) {
    done()
    return
  }
  const root = document.createElement('dialog')
  root.id = 'visiting'
  root.setAttribute('aria-label', 'Sample tour of six grown aquariums')
  root.innerHTML = `<canvas aria-label="Aquarium. Choose a tank with 1 through 6 or press E to see all six."></canvas>
    <div class="visitor-head">
      <button type="button" data-visit="back">${icon('ArrowLeft', 16)} Start your aquarium</button>
      <span></span>
    </div>
    <div class="visitor-tools">
      <div class="pond-select">
        <button type="button" data-visit="prev" aria-label="Previous tank" title="Previous tank (Left)">${icon('ArrowLeft', 17)}</button>
        <span aria-live="polite"></span>
        <button type="button" data-visit="next" aria-label="Next tank" title="Next tank (Right)">${icon('ChevronRight', 17)}</button>
      </div>
      <button type="button" data-visit="all" title="Switch view (E)"></button>
      <button type="button" data-visit="auto" title="Start or stop the tank tour (T)"></button>
      <button type="button" data-visit="music" title="Switch sound (M)"></button>
    </div>`
  document.body.appendChild(root)
  const canvas = root.querySelector('canvas')!
  const c = canvas.getContext('2d', { alpha: false })!
  const wall = new TankWall()
  const audio = new ReefAudio()
  const button = (id: string) => root.querySelector<HTMLButtonElement>('[data-visit="' + id + '"]')!
  const label = root.querySelector<HTMLElement>('.pond-select span')!
  const p = t.eco.prefs
  p.sound = false
  p.music = 'Adaptive'
  p.reducedFlash = matchMedia('(prefers-reduced-motion: reduce)').matches
  let spot = 0,
    lastSpot = 0,
    automatic = true,
    change = 0,
    until = 0,
    previous = 0,
    request = 0
  let hiding = false,
    closed = false,
    playing = false
  const toggle = (off: boolean) => {
    hiding = off
    until = performance.now() + 4100
    root.classList.toggle('quiet-tour', off)
    if (off) root.focus({ preventScroll: true })
  }
  const reveal = () => toggle(false)
  const paint = () => {
    wall.show(c, t, innerWidth, innerHeight, spot === -1 && !hiding, spot)
  }
  const heading = root.querySelector<HTMLElement>('.visitor-head span')!
  const nowPlaying = () => {
    const music = p.sound ? audio.soundtrack : undefined
    const title = music?.ensemble
      ? '♪ ' + themes[music.ensemble.home].title + ' · ' + music.tune
      : 'Sample tour · ' + t.roster.length + ' fish'
    if (heading.textContent !== title) heading.textContent = title
  }
  const sync = () => {
    nowPlaying()
    label.textContent = spot < 0 ? 'Tank room' : vessels[spot].name
    button('all').textContent = spot < 0 ? 'Single tank' : 'All tanks'
    button('auto').textContent = automatic ? 'Pause tour' : 'Start tour'
    button('music').textContent = p.sound ? 'Mute' : 'Sound'
    button('music').setAttribute('aria-pressed', String(p.sound))
    button('auto').setAttribute('aria-pressed', String(automatic))
    root.dataset.tank = String(spot)
  }
  const sound = async () => {
    if (playing) return
    if (p.sound) {
      p.sound = false
      audio.suspend()
    } else {
      playing = true
      try {
        await audio.enable(p.volume, p.ambience)
        if (closed) {
          audio.dispose()
          return
        }
        p.sound = true
      } catch {
        p.sound = false
      } finally {
        playing = false
      }
    }
    sync()
  }
  const choose = (i: number, auto = false) => {
    automatic = auto
    spot = i
    if (i >= 0) lastSpot = i
    change = t.time + 45
    sync()
    paint()
  }
  const step = (d: number) => choose((lastSpot + d + vessels.length) % vessels.length)
  const end = () => {
    if (closed) return
    closed = true
    cancelAnimationFrame(request)
    document.removeEventListener('visibilitychange', visibility)
    audio.dispose()
    root.close()
    root.remove()
    done()
  }
  const visibility = () => {
    previous = 0
    if (document.hidden) audio.suspend()
    else if (p.sound)
      void audio.enable(p.volume, p.ambience).catch(() => {
        p.sound = false
        sync()
      })
  }
  const control = (id: string) => {
    if (id === 'back') {
      end()
      return
    }
    if (id === 'hide') {
      toggle(!hiding)
      paint()
      return
    }
    reveal()
    if (id === 'music') void sound()
    else if (id === 'auto') choose(spot < 0 ? lastSpot : spot, !automatic)
    else if (id === 'all') choose(spot < 0 ? lastSpot : -1)
    else if (id === 'prev' || id === 'next') step(id === 'prev' ? -1 : 1)
    else if (/^[1-6]$/.test(id)) choose(Number(id) - 1)
  }
  root.addEventListener('pointermove', reveal)
  root.addEventListener('focusin', (e) => {
    if (e.target instanceof HTMLButtonElement) reveal()
  })
  root.addEventListener('click', (event) => {
    const target = event.target as HTMLElement
    const action = target.closest('button')?.dataset.visit
    if (action) {
      control(action)
      return
    }
    if (target !== canvas) return
    if (spot >= 0) {
      control('hide')
      return
    }
    const clicked = arrangement(6, innerWidth, innerHeight).findIndex(
      (r) =>
        event.clientX >= r.x && event.clientX < r.x + r.w && event.clientY >= r.y && event.clientY < r.y + r.h
    )
    if (clicked >= 0) {
      reveal()
      choose(clicked)
    }
  })
  root.addEventListener('cancel', (event) => {
    event.preventDefault()
    end()
  })
  root.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return
    if (event.key === 'Tab') {
      reveal()
      return
    }
    if (event.target instanceof HTMLButtonElement && (event.key === ' ' || event.key === 'Enter')) return
    const key = event.key.toLowerCase()
    const action: Record<string, string> = {
      arrowleft: 'prev',
      arrowright: 'next',
      e: 'all',
      t: 'auto',
      ' ': 'auto',
      h: 'hide',
      m: 'music'
    }
    if (!action[key] && !/^[1-6]$/.test(key)) return
    event.preventDefault()
    control(action[key] || key)
  })
  const run = (now: number) => {
    if (closed) return
    request = requestAnimationFrame(run)
    if (document.hidden || (previous && now - previous < 1000 / 16)) return
    if (previous) t.advance(Math.min(0.4, (now - previous) / 1000))
    previous = now
    if (size() !== t.aspect) t.resize(size())
    if (automatic && t.time >= change) choose((lastSpot + 1) % 6, true)
    if (now > until && !hiding && !root.matches(':focus-within:has(:focus-visible:not(dialog))')) toggle(true)
    if (p.sound) {
      audio.update(t, false, 1, undefined, lastSpot)
      nowPlaying()
    }
    paint()
  }
  document.addEventListener('visibilitychange', visibility)
  root.showModal()
  root.focus({ preventScroll: true })
  reveal()
  choose(0, true)
  prepareViews(t)
  request = requestAnimationFrame(run)
}
