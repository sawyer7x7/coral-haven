import { exhibited } from './exhibits.ts'
import { Bank } from './waterside.ts'
import { firstHome } from './aquascape.ts'
import { mill } from './seasons.ts'
import { crossing } from './rotation.ts'
import { liveBackdrop } from './landscape.ts'
import { motionStep } from './scenery.ts'
import { smooth } from './math.ts'
import type { Keeper } from './keeper.ts'

// A dappled wave reveals the new terrain. Only the small reef map changes.
// Fish, corals, water and all the objects in front stay in world space.
export class Tide {
  private natural?: Bank
  private sheet: HTMLCanvasElement | null = null
  private last = -1
  private start = -1
  private to = 0
  private frame = -1
  private from = 0
  private seasonSwap = -100
  private aspect = 0
  image(k: Keeper, aspect: number, eco = false): HTMLCanvasElement | null {
    if (k.natural) {
      const home = k.journey!.current,
        built = k.life!.project.includes(home)
      const frame = Math.floor(k.time * (eco ? 4 : 10))
      if (
        !this.natural ||
        this.natural.home !== home ||
        exhibited(k.life, home) !== this.natural.exhibit ||
        built !== this.natural.built ||
        this.aspect !== aspect
      ) {
        this.natural = new Bank(aspect, home, built, false, exhibited(k.life, home))
        this.aspect = aspect
      } else if (this.frame === frame) return null
      this.to = -1
      this.frame = frame
      return this.natural.draw(k.time, k.localLife, k)
    }
    this.natural = undefined
    const nextPainting = k.painting
    const inPlace =
      k.preview === null &&
      this.to >= mill &&
      nextPainting >= mill &&
      this.to >= firstHome === nextPainting >= firstHome
    if (inPlace && nextPainting !== this.to && k.time - k.crossed >= crossing) {
      this.from = this.to
      this.seasonSwap = k.time
    }
    if (!inPlace || this.seasonSwap > k.time || k.crossed > this.seasonSwap) this.seasonSwap = -100
    const changing = this.seasonSwap >= 0 && k.time - this.seasonSwap < crossing
    const start = changing ? this.seasonSwap : k.crossed
    const phase = (k.time - start) / crossing
    const active = k.preview === null && (changing || k.fromPlace !== k.place) && phase >= 0 && phase < 1
    const step = active ? Math.floor(phase * 48) : -1
    const next =
      nextPainting >= firstHome ? Math.floor(k.time * (eco ? 4 : 8)) : motionStep(nextPainting, k.time)
    if (
      this.aspect === aspect &&
      this.frame === next &&
      this.to === nextPainting &&
      step === this.last &&
      (!active || this.start === start)
    )
      return null
    this.aspect = aspect
    this.frame = next
    this.to = nextPainting
    this.last = step
    this.start = start
    const to = liveBackdrop(nextPainting, k.time, aspect)
    if (!active) return to
    const prev = liveBackdrop(changing ? this.from : k.lastPainting, k.time, aspect)
    if (!this.sheet) {
      this.sheet = document.createElement('canvas')
      this.sheet.width = to.width
      this.sheet.height = to.height
    }
    if (this.sheet.width !== to.width || this.sheet.height !== to.height) {
      this.sheet.width = to.width
      this.sheet.height = to.height
    }
    const g = this.sheet.getContext('2d', { alpha: false, willReadFrequently: true })!
    const { width, height } = this.sheet
    const q = step / 48
    g.imageSmoothingEnabled = false
    g.drawImage(prev, 0, 0, width, height)
    // Quantized bands of shade keep the wash soft at both ends, including
    // the large change in brightness between the cave and the home reef.
    const blend = smooth(0, 1, q)
    const sway = Math.sin(q * Math.PI)
    for (let y = 0; y < height; y += 3) {
      const amount = blend + sway * (0.118 * Math.sin(y * 0.044 - q * 4) + 0.051 * Math.sin(y * 0.091 + q * 3))
      g.globalAlpha = Math.max(0, Math.min(1, amount))
      g.drawImage(to, 0, y, width, 3, 0, y, width, 3)
    }
    g.globalAlpha = 1
    return this.sheet
  }
}
