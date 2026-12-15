import { motifs, hats } from './keepsakes.ts'
import { personalSprite } from './anatomy.ts'
import { glowArt } from './auras.ts'
import { labels, word } from './genetics.ts'
import { cardW, cardH, highlight } from './pedigree.ts'
import type { MapView, TreePlot } from './pedigree.ts'
import type { Relative } from './genetics.ts'
import type { Tile } from './pixels.ts'
import { safe } from './cards.ts'
import { download } from './files.ts'

// One self-contained drawing for the draggable map and the keepsake.
// Reuse identical pixel stamps in large families. Names only enter SVG as
// escaped text and never become markup, links, element IDs or filenames.
const stamps = new WeakMap<Tile, string>()
function source(tile: Tile) {
  let encoded = stamps.get(tile)
  if (!encoded) {
    encoded = tile.canvas().toDataURL()
    stamps.set(tile, encoded)
  }
  return encoded
}
const ink = '#2b224f'
export function treeDrawing(all: Relative[], layout: TreePlot, p: MapView) {
  const { w, h, nodes, layers, count } = layout,
    root = nodes[0].fish
  const f = all[root],
    k = p.gene
  const { route, origin } = highlight(all, root, p)
  const refs = new Map<string, string>(),
    defs: string[] = []
  function sprite(tile: Tile, x: number, y: number, width: number, flip = false) {
    const image = source(tile)
    let ref = refs.get(image)
    if (!ref) {
      ref = 'ped-ref-' + refs.size
      refs.set(image, ref)
      defs.push(
        `<image id="${ref}" href="${image}" image-rendering="pixelated" width="${tile.w}" height="${tile.h}"/>`
      )
    }
    const scale = width / tile.w
    return `<use href="#${ref}" transform="translate(${Math.round(x + (flip ? 0.5 : -0.5) * width)} ${Math.round(y - (tile.h * scale) / 2)}) scale(${flip ? -scale : scale} ${scale})"/>`
  }
  const pencil = document.createElement('canvas').getContext('2d')!
  function text(line: string, x: number, y: number, size: number, col = ink, limit = 240) {
    const content = line.replace(/[\ufffe\uffff]/g, '')
    pencil.font = size + 'px Jersey, monospace'
    const shrink =
      pencil.measureText(content).width > limit ? ` textLength="${limit}" lengthAdjust="spacingAndGlyphs"` : ''
    return `<text x="${x}" y="${y}" fill="${col}" font-size="${size}"${shrink}>${safe(content)}</text>`
  }
  const box = (x: number, y: number, a: number, b: number, fill: string) =>
    `<rect x="${x}" y="${y}" width="${a}" height="${b}" fill="${fill}"/>`
  const path = (d: string, color: string, width: number) =>
    `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none"/>`
  const bands = [
    ['#a1d7ff', '#e1f7ff'],
    ['#96e1d3', '#e0fff4'],
    ['#ffc5ca', '#fff1df'],
    ['#c2b4fc', '#eeeaff']
  ]
  const links: string[] = [],
    portraits: string[] = []
  const title = f.profile.name + ' · Family tree'
  const gene = k
    ? (p.side ? 'Hidden ' : 'Visible ') +
      labels[k].toLowerCase() +
      ' · ' +
      word(k, f.profile.genes[k][p.side], f.kind)
    : ''
  const legend = k
    ? gene + (origin === 'mutation' ? ' · New mutation' : origin !== 'first' ? ' · Known path' : '')
    : layers + ' generations · ' + count + ' fish'
  for (const [i, node] of nodes.entries()) {
    const { x, y, fish, parents } = node,
      a = all[fish],
      b = a.profile,
      g = b.genes
    const which = route.get(fish),
      traced = which !== undefined
    if (parents.length) {
      const join = y - cardH / 2 - 21
      for (const n of parents) {
        const parent = nodes[n]
        const follows = traced && route.has(parent.fish)
        const curve = `M${parent.x} ${parent.y + cardH / 2}V${join}H${x}`
        links.push(path(curve, ink, 7), path(curve, '#b4a4d6', 3))
        if (follows) links.push(path(curve, '#f74477', 5))
      }
      const down = `M${x} ${join}V${y - cardH / 2}`
      links.push(path(down, ink, 7), path(down, traced ? '#f74477' : '#b4a4d6', traced ? 5 : 3))
      links.push(sprite(traced ? motifs.heart : motifs.sprig, x, join, 21))
    }
    const [base, bright] =
      i === 0 || traced ? ['#ffc657', '#fff8be'] : bands[(node.depth - 1 + bands.length) % bands.length]
    const face = personalSprite(a.kind, g).normal
    const hat = b.hat >= 0,
      glow = g.glow[0]
    const wPic = Math.min(91, Math.round(((hat ? 46 : 57) * face.w) / face.h))
    const tile = cardW / 2,
      cap = cardH / 2
    const info = node.repeated
      ? 'See first card'
      : traced
        ? (which ? 'Hidden' : 'Visible') +
          (k === 'glow' && b.mutation && !which ? ' · New' : ' · Gen ' + b.generation)
        : 'Gen ' + b.generation + (b.mutation ? ' · New glow' : '')
    portraits.push(`<g data-point="${i}" transform="translate(${x} ${y})">
     ${box(-tile, -cap, cardW, cardH + 4, ink)}
     ${box(-tile + 3, -cap + 3, cardW - 6, cardH - 6, base)}
     ${box(-tile + 7, -cap + 7, cardW - 14, cardH - 16, bright)}
     ${box(-tile + 7, 10, cardW - 14, 38, '#fffbed')}
     ${box(-tile + 7, 8, cardW - 14, 3, base)}
     ${sprite(face, 0, hat ? -14 : -21, wPic, i % 2 !== 0)}
     ${hat ? sprite(hats[b.hat], (i % 2 === 0 ? -1 : 1) * wPic * 0.15, -38, wPic * 0.37) : ''}
     ${glow ? sprite(glowArt[glow - 1], -51, -32, 26) : ''}
     ${i === 0 ? sprite(motifs.level, 51, -33, 25) : b.mutation ? sprite(motifs.spark, 52, -34, 20) : ''}
     ${text(b.name, 0, 29, 23, ink, cardW - 22)}
     ${text(info, 0, 44, 17, traced ? '#a51a4e' : '#435486', cardW - 22)}
   </g>`)
  }
  const area = box(0, 0, w, h, ink) + box(4, 4, w - 8, h - 8, '#ffcd80') + box(9, 9, w - 18, h - 18, '#fff5d9')
  const banner = box(9, 9, w - 18, 58, '#315db3') + box(9, 9, w - 18, 4, '#55b6f3') + box(9, 65, w - 18, 4, ink)
  const marks = [36, w - 36].map((x) => sprite(motifs.family, x, 38, 34)).join('')
  const label = text(title, w / 2, 37, 33, '#ffffff', w - 135) + text(legend, w / 2, 58, 21, '#ffeb8e', w - 135)
  const foot = text('CORAL HAVEN', w / 2, h - 15, 18, '#845374', 230)
  const body = area + banner + marks + label + links.join('') + portraits.join('') + foot
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="Jersey,monospace" text-anchor="middle" shape-rendering="crispEdges">
 <title>${safe(title.replace(/[\ufffe\uffff]/g, ''))}</title><defs>${defs.join('')}</defs>${body}</svg>`
}

// Keep small trees easy to share. When a full-resolution bitmap would
// exceed the pixel budget, retain every branch as an offline vector file.
export const exportScale = ({ w, h }: TreePlot) =>
  Math.min(3, 6600 / w, 6400 / h, Math.sqrt(14400000 / (w * h)))
export async function saveDrawing(drawing: string, plot: TreePlot, root: number) {
  await document.fonts.ready
  const font = document
    .querySelector('style')
    ?.textContent?.match(/@font-face\s*\{[^}]+\}/g)
    ?.find((face) => face.includes('Jersey') && face.includes('data:'))
  const paper = font ? drawing.replace('<defs>', '<defs><style>' + font + '</style>') : drawing
  const vector = new Blob([paper], { type: 'image/svg+xml;charset=utf-8' })
  const stem = 'Coral-Haven-Family-' + (root + 1)
  const scale = exportScale(plot)
  if (scale >= 1) {
    const image = new Image()
    const url = URL.createObjectURL(vector)
    try {
      image.src = url
      await image.decode()
      const out = document.createElement('canvas')
      out.width = Math.round(plot.w * scale)
      out.height = Math.round(plot.h * scale)
      const context = out.getContext('2d', { alpha: false })!
      context.drawImage(image, 0, 0, out.width, out.height)
      const bitmap = await new Promise<Blob | null>((done) => out.toBlob(done))
      if (bitmap) {
        download(bitmap, stem + '.png')
        return 'PNG'
      }
    } catch {
      /* A browser can forbid rasterizing a font-bearing SVG. */
    } finally {
      URL.revokeObjectURL(url)
    }
  }
  download(vector, stem + '.svg')
  return 'SVG'
}
