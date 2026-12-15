import { Press } from './post.ts'
import { motifs, hats, decorSprites } from './keepsakes.ts'
import { neighbors } from './comfort.ts'
import { friendArt } from './trinkets.ts'
import { dishes } from './tea.ts'
import { pagePatches } from './patchwork.ts'
import type { Patch } from './patchwork.ts'
import type { Tank } from './tank.ts'

export const fabrics = [
  {
    name: 'Picnic',
    edge: '#bf4568',
    thread: '#8d3450',
    sash: '#fff1c6',
    ink: '#592c50',
    squares: ['#ffacba', '#ffe09f', '#99e9d7', '#ffc8a9', '#bcdcff', '#e6c4fc']
  },
  {
    name: 'Sea glass',
    edge: '#318fab',
    thread: '#225c7b',
    sash: '#e4ffee',
    ink: '#283569',
    squares: ['#92e4f5', '#a4f0c4', '#ffe3a1', '#a1ccfc', '#c4bcff', '#a8efe3']
  },
  {
    name: 'Starlight',
    edge: '#584883',
    thread: '#2e2456',
    sash: '#302b5a',
    ink: '#fff3ba',
    squares: ['#7759c0', '#43599f', '#a85292', '#337698', '#4454af', '#824b97']
  }
]
export function symbol(p: Pick<Patch, 'kind' | 'target'>) {
  switch (p.kind) {
    case 'pat':
      return motifs.heart
    case 'play':
      return motifs.level
    case 'hat':
      return hats[p.target]
    case 'taste':
      return dishes[p.target]
    case 'swim':
      return motifs.notes
    case 'visit':
      return p.target < neighbors ? friendArt[p.target] : decorSprites[p.target - neighbors][0]
  }
}

// A 16:9 desktop picture. Each patch keeps the name and hat that the
// swimmer wore at the time of the request. Genes never change after birth.
export function drawQuilt(canvas: HTMLCanvasElement, t: Tank, number: number, fabric: number) {
  const page = pagePatches(t.keeper.patchwork, number)
  const p = new Press(canvas, 960, 540)
  const { edge, ink, sash, squares, thread } = fabrics[fabric]
  const seam = fabric === 2 ? '#f9ebff88' : '#7739576b'
  const chalk = '#fff9e7'
  function stitching(x: number, y: number, w: number, h: number, color: string) {
    for (let i = x + 4; i <= x + w - 7; i += 10) {
      p.fill(i, y, 6, 2, color)
      p.fill(i, y + h - 2, 6, 2, color)
    }
    for (let j = y + 5; j <= y + h - 7; j += 10) {
      p.fill(x, j, 2, 6, color)
      p.fill(x + w - 2, j, 2, 6, color)
    }
  }
  function cross(x: number, y: number, c: string) {
    for (let i = -1; i <= 1; i++) {
      p.fill(x + i * 3 - 1, y + i * 3 - 1, 3, 3, c)
      p.fill(x - i * 3 - 1, y + i * 3 - 1, 3, 3, c)
    }
  }
  p.fill(0, 0, 960, 540, thread)
  p.fill(4, 4, 952, 532, edge)
  stitching(8, 8, 944, 524, chalk)
  p.fill(15, 15, 930, 510, sash)
  for (let i = 0; i < 6; i++) {
    for (const x of [40 + i * 44, 920 - i * 44]) {
      if (i % 2 === 0) p.sprite(fabric === 2 ? motifs.spark : motifs.heart, x, 40, 19)
      else cross(x, 40, edge)
    }
  }
  p.text('FRIENDSHIP QUILT', 480, 38, 39, ink, 'center')
  p.sprite(motifs.sprig, 307, 39, 26, true)
  p.sprite(motifs.sprig, 653, 39, 26)
  const w = 226,
    h = 140
  p.fill(25, 59, 910, 426, thread)
  for (let i = 0; i < 12; i++) {
    const col = i % 4,
      row = Math.floor(i / 4)
    const frame = page[i]
    const x = 28 + col * w,
      y = 62 + row * h
    const cloth = squares[([0, 2, 1, 5, 4, 3, 5, 2, 1, 5, 0, 4][i] + number - 1) % 6]
    p.fill(x + 1, y + 1, w - 2, h - 2, frame ? cloth : sash)
    p.fill(x + 1, y + 1, w - 2, 4, '#ffffff49')
    p.fill(x + 1, y + 1, 4, h - 2, '#ffffff40')
    p.fill(x + 1, y + h - 6, w - 2, 5, '#6c285528')
    p.fill(x + w - 6, y + 1, 5, h - 2, '#6c285528')
    const rest = fabric === 2 ? '#ffffff0d' : '#b5503910'
    if ((col + row) % 2 === 0) {
      for (let u = 8; u < w - 6; u += 16) p.fill(x + u, y + 2, 8, h - 4, rest)
      for (let v = 8; v < h - 6; v += 16) p.fill(x + 2, y + v, w - 4, 8, rest)
    } else {
      for (let u = 13; u < w - 4; u += 14) for (let v = 13; v < h - 4; v += 14) p.fill(x + u, y + v, 4, 4, rest)
    }
    stitching(x + 6, y + 6, w - 12, h - 12, seam)
    if (frame) {
      const f = t.roster[frame.fish]
      const width = f.kind > 5 ? 86 : frame.hat >= 0 ? 92 : 100
      const badge = symbol(frame)
      const s = Math.min(39, Math.round((39 * badge.w) / badge.h))
      p.sprite(badge, x + 34, y + 34, s)
      p.fish(f, x + 113, y + 57, width, frame.kind === 'pat' || frame.kind === 'taste', col < 2, frame.hat)
      cross(x + 193, y + 32, ink + '88')
      cross(x + 37, y + 97, ink + '66')
      cross(x + 189, y + 94, ink + '66')
      p.text(frame.name, x + 113, y + 116, 26, ink, 'center', 150)
    } else {
      cross(x + 113, y + 70, seam)
      p.sprite(motifs.quilt, x + 113, y + 70, 39)
    }
  }
  for (let i = 0; i <= 4; i++)
    for (let j = 0; j <= 3; j++) {
      const x = 28 + i * w,
        y = 62 + j * h
      p.fill(x - 6, y - 6, 12, 12, thread)
      cross(x - 1, y - 1, chalk)
    }
  p.text('CORAL HAVEN', 39, 503, 26, ink, 'left')
  const days = page.length
    ? 'Day ' + page[0].day + (page[0].day === page.at(-1)!.day ? '' : ' – ' + page.at(-1)!.day)
    : 'The first stitch'
  p.text(days, 480, 503, 25, ink, 'center', 365)
  p.text('Quilt ' + number, 921, 503, 26, ink, 'right')
}
