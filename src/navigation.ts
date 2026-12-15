type Direction = 'next' | 'previous' | 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight'
export type PadAction = Direction | 'accept' | 'back' | 'hide' | 'feed' | 'guide'

// Use on pointer-controlled surfaces only. Prevent a parallel native
// fling or pinch so it cannot swallow the next tap on a nearby button.
export function touchSurface(el: HTMLElement) {
  el.addEventListener(
    'touchstart',
    (e) => {
      if (e.cancelable) e.preventDefault()
    },
    { passive: false }
  )
}

export function navigate(direction: Direction, panel: HTMLElement, gamepad = false) {
  const root = panel.hidden ? document.querySelector('main')! : panel
  const options = Array.from(
    root.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled)')
  ).filter((el) => el.offsetWidth > 0 && el.offsetHeight > 0 && getComputedStyle(el).visibility === 'visible')
  const current = document.activeElement as HTMLElement
  const focused = options.indexOf(current)
  if (!options.length) return
  if (direction === 'next' || direction === 'previous') {
    const offset = direction === 'next' ? 1 : -1
    const next =
      focused < 0 ? (offset < 0 ? options.length - 1 : 0) : (focused + offset + options.length) % options.length
    options[next].focus({ preventScroll: true })
    options[next].scrollIntoView({ block: 'nearest', inline: 'nearest' })
    return
  }
  if (focused < 0) {
    const first = panel.hidden ? root.querySelector<HTMLElement>('.feed') : options[0]
    first?.focus()
    return
  }
  const hor = direction === 'ArrowLeft' || direction === 'ArrowRight'
  const dir = direction === 'ArrowUp' || direction === 'ArrowLeft' ? -1 : 1
  if (current instanceof HTMLInputElement && current.type === 'range' && hor && gamepad) {
    // The left end of a mixer slider leads to its mute button.
    const mute = current.parentElement?.querySelector<HTMLButtonElement>('button[data-do=sound]')
    if (dir < 0 && current.valueAsNumber === Number(current.min) && mute) {
      mute.focus()
      return
    }
    current.stepUp(dir * (current.id === 'time' ? 10 : current.id === 'cursor-time' ? 1 : 5))
    current.dispatchEvent(new Event('input', { bubbles: true }))
    current.dispatchEvent(new Event('change', { bubbles: true }))
    return
  }
  const a = current.getBoundingClientRect()
  let near: HTMLElement | null = null,
    score = Infinity
  for (const el of options) {
    if (el === current) continue
    const b = el.getBoundingClientRect()
    const dx = b.left + b.width / 2 - a.left - a.width / 2
    const dy = b.top + b.height / 2 - a.top - a.height / 2
    const distance = dir * (hor ? dx : dy)
    if (distance < 5) continue
    const sideways = Math.abs(hor ? dy : dx)
    const s = distance + sideways * (hor ? 3 : 0.59)
    if (s < score) {
      near = el
      score = s
    }
  }
  if (!near) near = options[(focused + dir + options.length) % options.length]
  near.focus({ preventScroll: true })
  near.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

const face: Record<number, PadAction> = {
  0: 'accept',
  1: 'back',
  2: 'feed',
  3: 'guide',
  4: 'previous',
  5: 'next',
  9: 'hide',
  12: 'ArrowUp',
  13: 'ArrowDown',
  14: 'ArrowLeft',
  15: 'ArrowRight'
}

// No device polling until the browser reports a controller. Focus is required
// so a game on the primary display can use its controller independently.
export class Pad {
  private connected = false
  private held = -1
  private repeat = 0
  constructor() {
    window.addEventListener('gamepadconnected', () => {
      this.connected = true
    })
    window.addEventListener('gamepaddisconnected', () => {
      this.held = -1
    })
    window.addEventListener('pointerdown', () => document.body.classList.remove('pad-mode'))
  }
  poll(now: number): PadAction | undefined {
    if (!this.connected) return
    if (!document.hasFocus() || document.hidden) {
      this.held = -1
      return
    }
    let pad
    try {
      pad = Array.from(navigator.getGamepads()).find((p) => p?.connected)
    } catch {
      this.connected = false
      return
    }
    if (!pad) {
      this.connected = false
      return
    }
    let key = pad.buttons.findIndex((b, i) => b.pressed && face[i] !== undefined)
    if (key < 0) {
      const [x, y] = pad.axes
      if (Math.abs(x) > 0.6) key = x < 0 ? 14 : 15
      else if (Math.abs(y) > 0.6) key = y < 0 ? 12 : 13
    }
    if (key < 0) {
      this.held = -1
      return
    }
    const repeated = this.held === key
    if (repeated && ((key < 12 && key !== 4 && key !== 5) || now < this.repeat)) return
    this.held = key
    this.repeat = now + (repeated ? 165 : 385)
    document.body.classList.add('pad-mode')
    return face[key]
  }
}
