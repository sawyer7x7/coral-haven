import { watchExample } from './visit.ts'
import { Bank } from './waterside.ts'
import { naturalFish } from './naturalist.ts'
import { nameLimit } from './genetics.ts'
import { newPlace, starters } from './shallows.ts'
import { species } from './species.ts'
import { icon } from './icons.ts'
import type { Founder } from './aquariums.ts'
import { saveGameFile, type ReefFiles } from './files.ts'

const suggestions = ['Miso', 'Pip', 'Maple']
const traits = ['Loves sunshine', 'Loves cloudy skies', 'Loves the rain']

export function begin(files?: ReefFiles) {
  return new Promise<Founder | null>((resolve) => {
    const screen = document.createElement('dialog')
    const start = performance.now()
    const waiting = !!files
    const room = newPlace()
    let fish = -1,
      frame = 0,
      due = 0,
      width = 0,
      height = 0,
      bank: Bank
    let leaving = false
    screen.setAttribute('aria-labelledby', 'begin-title')
    screen.id = 'founder'
    screen.innerHTML = `<canvas aria-hidden="true"></canvas>
      <div class="mist"></div>
      <div class="landing">
        <header class="shore-head">
          <h1 id="begin-title">Coral Haven</h1>
          <div class="shore-line"><i></i>Pebble Pool<i></i></div>
        </header>
        <form id="land"></form>
        <div class="shore-foot"></div>
      </div>`
    document.body.classList.add('founding')
    document.body.append(screen)
    const canvas = screen.querySelector('canvas')!
    const g = canvas.getContext('2d', { alpha: false })!
    const body = screen.querySelector('form')!
    const foot = screen.querySelector<HTMLElement>('.shore-foot')!
    function end(result: Founder | null) {
      leaving = true
      cancelAnimationFrame(frame)
      screen.close()
      screen.remove()
      document.body.classList.remove('founding')
      resolve(result)
    }
    function water(now: number, force = false) {
      const w = Math.max(1, innerWidth),
        h = Math.max(1, innerHeight)
      if (w !== width || h !== height) {
        width = w
        height = h
        bank = new Bank(w / h, 0, false, true)
        canvas.width = bank.width
        canvas.height = 540
        g.imageSmoothingEnabled = false
        force = true
      }
      if (!force && now < due) return
      const t = (now - start) / 1000
      due = now + 100
      g.drawImage(bank.draw(t, room), 0, 0)
      const w0 = canvas.width
      for (let j = 0; j < 84; j++) {
        const phase = (t * (0.031 + (j % 5) * 0.004) + j * 0.603) % 1
        const x = Math.round(w0 * ((j * 1.618) % 1) + 7 * Math.sin(phase * 9 + j))
        const y = Math.round(493 - phase * 339)
        g.globalAlpha = Math.sin(phase * Math.PI) * 0.54
        g.fillStyle = j % 2 ? '#ffeabd' : '#cdf1dc'
        g.fillRect(x, y, j % 3 === 1 ? 2 : 1, 1)
        if (j % 11 === 0) {
          g.fillRect(x - 1, y + 1, 1, 2)
          g.fillRect(x + 2, y + 1, 1, 1)
          g.fillRect(x, y + 3, 2, 1)
        }
      }
      g.globalAlpha = 1
    }
    const run = (now: number) => {
      if (!document.hidden) water(now)
      if (!leaving) frame = requestAnimationFrame(run)
    }
    function reset() {
      room.focus = 0
      room.age.fill(0)
      fish = -1
      place()
    }
    function place() {
      screen.dataset.step = 'fish'
      body.innerHTML = `<h2 id="choice-title">Choose your first fish</h2>
        <div class="landing-options" role="group" aria-labelledby="choice-title">
          ${starters
            .map(
              (kind, i) => `<button type="button" data-starter="${kind}" aria-pressed="false">
            <span class="landing-art"></span>
            <span class="landing-name">${species[kind].name}</span>
            <span class="landing-why">${traits[i]}</span>
          </button>`
            )
            .join('')}
        </div>
        <div class="release" hidden>
          <label for="founder-name">Name</label>
          <input type="text" id="founder-name" maxlength="${nameLimit}" autocomplete="off" spellcheck="false">
          <button type="submit">Start aquarium ${icon('ChevronRight', 16)}</button>
        </div>`
      body.querySelectorAll<HTMLSpanElement>('.landing-art').forEach((element, i) => {
        const target = document.createElement('canvas')
        const art = naturalFish(starters[i]).normal.canvas()
        target.width = 148
        target.height = 92
        const ctx = target.getContext('2d')!
        ctx.imageSmoothingEnabled = false
        ctx.drawImage(art, 4, -11, 140, 114)
        element.append(target)
      })
      foot.innerHTML = waiting
        ? `<button type="button" data-load>Open a backup</button><span></span><button type="button" data-watch>Just watch</button><span></span><button type="button" data-offline title="Download a fresh copy of the game as an HTML file">Save offline</button><input hidden type="file" accept=".zip,.json" aria-label="Open a local backup"><output></output>`
        : `<button type="button" data-cancel>${icon('ArrowLeft', 15)} Return to your aquarium</button>`
      if (screen.open) {
        water(performance.now(), true)
        body.querySelector('button')?.focus({ preventScroll: true })
      }
    }
    function choose(kind: number) {
      fish = kind
      body
        .querySelectorAll<HTMLButtonElement>('[data-starter]')
        .forEach((button) =>
          button.setAttribute('aria-pressed', String(Number(button.dataset.starter) === kind))
        )
      body.querySelector<HTMLElement>('.release')!.hidden = false
      const input = body.querySelector('input')!
      input.placeholder = suggestions[starters.indexOf(kind)]
      screen.dataset.step = 'release'
    }
    screen.addEventListener('cancel', (ev) => {
      ev.preventDefault()
      if (fish >= 0 || screen.dataset.step === 'backup') {
        files?.cancel()
        reset()
      } else if (!waiting) end(null)
    })
    screen.addEventListener('click', (e) => {
      const el = (e.target as HTMLElement).closest('button')
      if (!el) return
      if (el.hasAttribute('data-cancel')) end(null)
      if (el.hasAttribute('data-back')) {
        files?.cancel()
        reset()
      }
      if (el.dataset.starter !== undefined) choose(Number(el.dataset.starter))
      if (el.hasAttribute('data-load')) foot.querySelector('input')!.click()
      if (el.hasAttribute('data-watch')) visit()
      if (el.hasAttribute('data-offline') && !saveGameFile()) {
        foot.querySelector('output')!.textContent =
          'Download unavailable. Open the game in your browser and try again.'
      }
      if (el.dataset.backup !== undefined && files) {
        files.choose(Number(el.dataset.backup))
        if (files.importFirst()) end(null)
      }
    })
    screen.addEventListener('change', async (e) => {
      const input = e.target as HTMLInputElement
      if (!files || !input.files?.length) return
      await files.inspect(input.files[0])
      input.value = ''
      if (leaving) return
      if (files.pending || files.choices.length) {
        screen.dataset.step = 'backup'
        body.innerHTML = '<h2>Open a saved aquarium</h2><div class="backup-list"></div>'
        const list = body.querySelector('.backup-list')!
        const saves = files.choices.length ? files.choices : [files.pending!]
        saves.forEach((save, i) => {
          const el = document.createElement('button')
          el.type = 'button'
          el.dataset.backup = String(i)
          el.textContent =
            save.version === 2
              ? (save.aquarium || 'Reef') + ' · ' + save.residents.length + ' fish'
              : 'Original reef'
          list.append(el)
        })
        foot.innerHTML = '<button type="button" data-back>Return to Pebble Pool</button>'
        body.querySelector('button')!.focus()
      } else {
        foot.querySelector('output')!.textContent = files.note
      }
    })
    body.addEventListener('submit', (e) => {
      e.preventDefault()
      if (fish < 0) return
      const name = body.querySelector('input')!.value.trim() || suggestions[starters.indexOf(fish)]
      end({ name, kind: fish, focus: room.focus })
    })
    function visit() {
      cancelAnimationFrame(frame)
      watchExample(() => {
        if (location.hash === '#watch') location.hash = '#start'
        foot.querySelector('button[data-watch]')?.scrollIntoView({ block: 'nearest' })
        frame = requestAnimationFrame(run)
      })
    }
    place()
    water(start, true)
    screen.showModal()
    screen.focus({ preventScroll: true })
    if (waiting && location.hash === '#watch') visit()
    else frame = requestAnimationFrame(run)
  })
}
