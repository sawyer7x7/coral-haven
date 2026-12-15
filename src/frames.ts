import { motifs } from './keepsakes.ts'
import { friendArt } from './trinkets.ts'
import { glowArt } from './auras.ts'
import { grid, inset, crop } from './framing.ts'
import type { Shot } from './framing.ts'
import type { Tile } from './pixels.ts'

const ink = '#1d1642',
  paper = '#fff3cc',
  sky = '#ffcf56',
  pink = '#ff7994',
  mint = '#5bddbb'
const stickers = new WeakMap<Tile, HTMLCanvasElement>()
function frame(c: CanvasRenderingContext2D, shot: Shot) {
  const { w, h } = grid(shot),
    box = inset(shot)
  const rect = (x: number, y: number, a: number, b: number, color: string) => {
    c.fillStyle = color
    c.fillRect(x, y, a, b)
  }
  function tile(sprite: Tile, x: number, y: number, size: number) {
    let image = stickers.get(sprite)
    if (!image) {
      image = sprite.canvas()
      stickers.set(sprite, image)
    }
    const scale = size / Math.max(image.width, image.height)
    const width = Math.round(scale * image.width),
      height = Math.round(scale * image.height)
    c.drawImage(image, Math.round(x - width / 2), Math.round(y - height / 2), width, height)
  }
  function write(
    text: string,
    x: number,
    y: number,
    width: number,
    size: number,
    color: string,
    align: CanvasTextAlign = 'center'
  ) {
    c.fillStyle = color
    c.textBaseline = 'middle'
    c.textAlign = align
    c.font = '400 ' + size + 'px Jersey, monospace'
    const measured = c.measureText(text).width
    if (measured > width)
      c.font = '400 ' + Math.max(7, Math.floor((size * width) / measured)) + 'px Jersey, monospace'
    c.fillText(text, x, y, width)
  }
  const title = shot.caption.trim()
  const day = 'DAY ' + String(shot.day).padStart(2, '0')
  if (shot.edge === 'Film') {
    rect(0, 0, w, h, '#1b182a')
    for (let i = 4; i < h - 4; i += 9) for (const x of [3, w - 8]) rect(x, i, 5, 5, '#ffe8c2')
    const split = w >= 152
    if (split) {
      rect(13, h - 11, 4, 4, '#ff684f')
      write(day, 20, h - 9, 39, 11, '#ffae66', 'left')
      write(title, w - 12, h - 9, w - 76, 13, '#fff4da', 'right')
    } else write(title || day, w / 2, h - 9, w - 25, 11, '#ffd690')
    return
  }
  const picnic = shot.edge === 'Picnic'
  rect(0, 0, w, h, ink)
  rect(1, 1, w - 2, h - 2, picnic ? paper : '#433882')
  if (picnic) {
    for (let i = 0; i < w - 4; i += 6) {
      const color = i % 12 === 0 ? pink : mint
      rect(2 + i, 2, Math.min(5, w - 4 - i), 2, color)
      rect(2 + i, h - 4, Math.min(5, w - 4 - i), 2, color)
    }
    for (let i = 6; i < h - 6; i += 6) {
      const color = i % 12 === 0 ? pink : mint
      rect(2, i, 2, 4, color)
      rect(w - 4, i, 2, 4, color)
    }
    rect(6, 6, w - 12, box.h + 2, '#873e67')
    const wide = w >= 112
    if (wide) {
      tile(friendArt[0], 18, h - 13, 18)
      tile(friendArt[2], w - 18, h - 13, 18)
      tile(motifs.heart, 36, h - 12, 10)
      tile(motifs.heart, w - 36, h - 12, 10)
    }
    write(title || day, w / 2, h - 12, wide ? w - 89 : w - 8, 15, '#783657')
  } else {
    rect(2, 2, w - 4, h - 4, '#252052')
    rect(6, 6, w - 12, box.h + 2, '#aa9dff')
    const star = (x: number, y: number) => {
      rect(x - 1, y, 3, 1, sky)
      rect(x, y - 1, 1, 3, paper)
    }
    for (let i = 4; i < w - 5; i += 9) {
      if (i % 27 === 4) star(i, 4)
      else rect(i, 3, 1, 1, '#bfb4ff')
    }
    for (let i = 12; i < h - 24; i += 9) {
      if (i % 27 === 12) {
        star(4, i)
        star(w - 5, h - 18 - i)
      } else {
        rect(4, i, 1, 1, '#bcb1fc')
        rect(w - 5, i, 1, 1, '#bcb1fc')
      }
    }
    if (w >= 95) {
      tile(glowArt[4], 17, h - 13, 18)
      tile(glowArt[2], w - 17, h - 13, 17)
      star(34, h - 12)
      star(w - 34, h - 12)
      rect(27, h - 17, 1, 1, paper)
      rect(w - 27, h - 17, 1, 1, paper)
    }
    write(title || day, w / 2, h - 12, w >= 95 ? w - 78 : w - 8, 16, '#fff6c8')
  }
}

// The artwork is static until the caption, date or framing changes. Keep
// a transparent plate so a video only has to draw two textured rectangles.
export class Composer {
  private plate = document.createElement('canvas')
  private previous = ''
  paint(target: HTMLCanvasElement, source: HTMLCanvasElement, shot: Shot, scale: number) {
    const { w, h } = grid(shot),
      b = inset(shot),
      r = crop(shot)
    if (target.width !== w * scale || target.height !== h * scale) {
      target.width = w * scale
      target.height = h * scale
    }
    const ctx = target.getContext('2d', { alpha: false })!
    ctx.imageSmoothingEnabled = false
    if (shot.edge !== 'Clean') {
      const key = [w, h, scale, shot.edge, shot.day, shot.caption].join('|')
      if (this.previous !== key) {
        this.plate.width = target.width
        this.plate.height = target.height
        const art = this.plate.getContext('2d')!
        art.imageSmoothingEnabled = false
        art.scale(scale, scale)
        frame(art, shot)
        this.previous = key
      }
      ctx.drawImage(this.plate, 0, 0)
    }
    ctx.drawImage(source, r.x, r.y, r.w, r.h, b.x * scale, b.y * scale, b.w * scale, b.h * scale)
  }
}
