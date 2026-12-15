import { Tile } from './pixels.ts'
import { harbor, tide, connect } from './skyart.ts'
import { constellations, firstLights } from './constellations.ts'
import { glowArt } from './auras.ts'
import { options } from './genetics.ts'
import { stardust } from './starart.ts'
import { download } from './files.ts'
import { Press } from './post.ts'
import type { Tank, Fish } from './tank.ts'

export const skyWidth = 360,
  skyHeight = 128
const line = 104
let harborView: Tile
class Sky {
  p: Press
  sheet = new Tile(skyWidth, skyHeight)
  pixels: ImageData
  frame = -1
  constructor(canvas: HTMLCanvasElement) {
    harborView ??= harbor(skyWidth, skyHeight, line)
    this.p = new Press(canvas, skyWidth, skyHeight, 1)
    this.pixels = this.p.c.createImageData(skyWidth, skyHeight)
  }
  render(id: number, fish: Fish | undefined, time: number) {
    const frame = Math.floor(time * 8)
    if (frame === this.frame) return
    this.frame = frame
    this.sheet.color.set(harborView.color)
    tide(this.sheet, line, time)
    connect(this.sheet, id, fish ? 119 : 135, 49, 1.2, time)
    this.sheet.rgba(this.pixels.data)
    this.p.c.putImageData(this.pixels, 0, 0)
    const dy = Math.sin(time * 1.5) * 2
    if (fish) this.p.fish(fish, 241, 51 + dy, 74, false, true)
    this.p.sprite(stardust[id], fish ? 185 : 229, (fish ? 54 : 49) - dy, fish ? 33 : 60)
  }
}
const charts = new WeakMap<HTMLCanvasElement, Sky>()
export function refreshSky(root: HTMLElement, t: Tank, id: number) {
  const canvas = root.querySelector<HTMLCanvasElement>('canvas[data-harbor]')
  if (!canvas) return
  let chart = charts.get(canvas)
  if (!chart) {
    chart = new Sky(canvas)
    charts.set(canvas, chart)
  }
  const actor = t.roster[Number(canvas.dataset.harbor)]
  chart.render(
    id,
    actor,
    t.eco.prefs.reducedFlash || matchMedia('(prefers-reduced-motion:reduce)').matches ? 0.3 : t.frameTime
  )
}

const honey = '#ffe691',
  cream = '#fff8df',
  shade = '#16184b',
  pink = '#ffbad8',
  mint = '#81f6f2'
function lettering(
  p: Press,
  name: string,
  x: number,
  y: number,
  size: number,
  color: string,
  maxWidth: number
) {
  const thickness = Math.max(1, Math.round(size / 17))
  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, -1],
    [0, 1],
    [0, 1.6]
  ])
    p.text(name, x + dx * thickness, y + dy * thickness, size, shade, 'center', maxWidth)
  p.text(name, x, y, size, color, 'center', maxWidth)
}
function chart(p: Press, t: Tank) {
  const found = firstLights(t)
  const sky = harbor(480, 270, 242, true)
  const location = (i: number) => [64 + (i % 5) * 88, 55 + Math.floor(i / 5) * 62]
  for (let i = 0; i < constellations.length; i++) {
    const [x, y] = location(i)
    connect(sky, i, x, y - 3, 0.74, 0.9, true)
  }
  tide(sky, 242, 0.4, true)
  p.c.drawImage(sky.canvas(), 0, 0, 960, 540)
  lettering(p, 'Constellations', 480, 31, 49, honey, 365)
  lettering(p, t.aquarium, 175, 33, 26, mint, 205)
  lettering(p, found.filter(Boolean).length + ' / ' + constellations.length + ' found', 785, 33, 26, pink, 205)
  for (const [i, [name, a, b]] of constellations.entries()) {
    const [x, y] = location(i).map((n) => 2 * n)
    const f = found[i]
    p.sprite(stardust[i], x, y - 7, 65)
    lettering(p, name, x, y + 34, 28, f ? honey : cream, 167)
    if (f) {
      lettering(p, f.profile.name, x, y + 56, 22, mint, 146)
    } else {
      p.sprite(glowArt[a - 1], x - 17, y + 55, 19)
      p.sprite(glowArt[b - 1], x + 17, y + 55, 19)
      lettering(p, '+', x, y + 56, 18, cream, 20)
    }
  }
  lettering(p, 'C O R A L   H A V E N', 480, 479, 26, cream, 412)
}
function card(p: Press, id: number, subject: Fish | undefined) {
  const [name, a, b] = constellations[id]
  const sky = harbor(480, 270, 216, true)
  tide(sky, 216, 0.32, true)
  connect(sky, id, subject ? 138 : 169, 111, 2.15, 0.43)
  p.c.drawImage(sky.canvas(), 0, 0, 960, 540)
  lettering(p, name, 480, 55, 66, honey, 600)
  if (subject) {
    p.fish(subject, 647, 217, 217, false, true)
    p.sprite(stardust[id], 474, 198, 82)
    lettering(p, subject.profile.name, 648, 342, 41, cream, 335)
  } else {
    p.sprite(stardust[id], 624, 226, 201)
  }
  lettering(p, options.glow[a], 370, 395, 34, cream, 144)
  p.sprite(glowArt[a - 1], 272, 393, 44)
  lettering(p, '+', 480, 395, 36, honey, 50)
  lettering(p, options.glow[b], 590, 395, 34, cream, 144)
  p.sprite(glowArt[b - 1], 688, 393, 44)
  lettering(p, 'C O R A L   H A V E N', 480, 485, 28, cream, 420)
}
export async function saveSky(t: Tank, id?: number, subject?: Fish) {
  const paper = document.createElement('canvas')
  const p = new Press(paper, 960, 540, 4)
  if (id === undefined) chart(p, t)
  else card(p, id, subject)
  const blob = await new Promise<Blob | null>((done) => paper.toBlob(done, 'image/png'))
  paper.width = paper.height = 0
  if (!blob) throw Error()
  const title = id === undefined ? 'Constellations' : constellations[id][0].replaceAll(' ', '-')
  download(blob, 'Coral-Haven-' + title + '.png')
}
