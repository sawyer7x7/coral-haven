// Small indexed-colour drawing kit for the aquarium. Coordinates always land
// on whole texels, so sprites, the field guide and the HUD share the same art.
export const ink = 0x211a4b
export const snow = 0xfff9dc
export type Palette = Record<string, number>
export const hex = (n: number) => '#' + n.toString(16).padStart(6, '0')
export function tint(a: number, b: number, t: number) {
  const k = 1 - t
  return (
    (Math.round((a >> 16) * k + (b >> 16) * t) << 16) |
    (Math.round(((a >> 8) & 255) * k + ((b >> 8) & 255) * t) << 8) |
    Math.round((a & 255) * k + (b & 255) * t)
  )
}
export class Tile {
  w: number
  h: number
  color: Uint32Array
  constructor(w: number, h: number) {
    this.w = w
    this.h = h
    this.color = new Uint32Array(w * h)
  }
  clone() {
    const r = new Tile(this.w, this.h)
    r.color.set(this.color)
    return r
  }
  get(x: number, y: number) {
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.color[x + y * this.w]
  }
  pixel(x: number, y: number, c: number) {
    x = Math.round(x)
    y = Math.round(y)
    if (x >= 0 && x < this.w && y >= 0 && y < this.h) this.color[x + this.w * y] = c
  }
  span(x1: number, x2: number, y: number, c: number) {
    y = Math.round(y)
    if (y < 0 || y >= this.h) return
    const a = Math.max(0, Math.round(x1)),
      b = Math.min(this.w - 1, Math.round(x2))
    if (b >= a) this.color.fill(c, a + y * this.w, b + 1 + y * this.w)
  }
  rect(x: number, y: number, w: number, h: number, c: number) {
    for (let j = 0; j < h; j++) this.span(x, x + w - 1, y + j, c)
  }
  oval(cx: number, cy: number, rx: number, ry: number, c: number) {
    if (ry === 0) {
      this.span(cx - rx, cx + rx, cy, c)
      return
    }
    for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) {
      const dx = Math.sqrt(Math.max(0, 1 - ((y - cy) / ry) ** 2)) * rx
      this.span(Math.ceil(cx - dx), Math.floor(cx + dx), y, c)
    }
  }
  line(x: number, y: number, u: number, v: number, c: number, r = 0) {
    const s = Math.max(1, Math.ceil(Math.max(Math.abs(u - x), Math.abs(v - y))))
    for (let i = 0; i <= s; i++) {
      const a = Math.round(x + ((u - x) * i) / s),
        b = Math.round(y + ((v - y) * i) / s)
      if (r > 0) this.oval(a, b, r, r, c)
      else this.pixel(a, b, c)
    }
  }
  path(p: number[], c: number, r = 0) {
    for (let i = 2; i < p.length; i += 2) this.line(p[i - 2], p[i - 1], p[i], p[i + 1], c, r)
  }
  poly(p: number[], c: number) {
    let top = this.h,
      btm = 0
    for (let j = 1; j < p.length; j += 2) {
      top = Math.min(top, p[j])
      btm = Math.max(btm, p[j])
    }
    for (let y = Math.ceil(top); y <= btm; y++) {
      const ends: number[] = []
      for (let j = 0; j < p.length; j += 2) {
        const k = (j + 2) % p.length,
          a = p[j + 1],
          b = p[k + 1]
        if ((a <= y && b > y) || (a > y && b <= y)) ends.push(p[j] + ((p[k] - p[j]) * (y - a)) / (b - a))
      }
      ends.sort((a, b) => a - b)
      for (let i = 0; i < ends.length - 1; i += 2) this.span(ends[i], ends[i + 1], y, c)
    }
    this.path([...p, p[0], p[1]], c)
  }
  paste(src: Tile, x: number, y: number, mirror = false) {
    for (let i = 0; i < src.w * src.h; i++)
      if (src.color[i]) {
        this.pixel(x + (mirror ? src.w - 1 - (i % src.w) : i % src.w), y + Math.floor(i / src.w), src.color[i])
      }
  }
  stamp(x: number, y: number, rows: string[], pal: Palette) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) if (pal[row[i]]) this.pixel(x + i, y + j, pal[row[i]])
    })
  }
  outline(c = ink, diagonal = false) {
    const src = this.clone()
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        if (src.get(x, y)) continue
        if (
          src.get(x - 1, y) ||
          src.get(x + 1, y) ||
          src.get(x, y - 1) ||
          src.get(x, y + 1) ||
          (diagonal &&
            (src.get(x - 1, y - 1) || src.get(x - 1, y + 1) || src.get(x + 1, y - 1) || src.get(x + 1, y + 1)))
        )
          this.pixel(x, y, c)
      }
    return this
  }
  // Coalesce scanline runs by palette entry. One path per colour keeps the
  // guide lightweight even on browsers without accelerated graphics.
  svg(classes = '', size?: number) {
    const paths = new Map<number, string>()
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const c = this.get(x, y)
        if (!c) continue
        const start = x
        while (this.get(x + 1, y) === c) x++
        const n = x + 1 - start
        paths.set(c, (paths.get(c) || '') + 'M' + start + ' ' + y + 'h' + n + 'v1h-' + n + 'Z')
      }
    const markup = Array.from(paths, ([c, path]) => '<path fill="' + hex(c) + '" d="' + path + '"/>').join('')
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" class="' +
      classes +
      '" viewBox="0 0 ' +
      this.w +
      ' ' +
      this.h +
      '" ' +
      (size ? 'width="' + size + '" height="' + size + '" ' : '') +
      'shape-rendering="crispEdges">' +
      markup +
      '</svg>'
    )
  }
  rgba(buf = new Uint8ClampedArray(this.color.length * 4)) {
    for (let i = 0; i < this.color.length; i++) {
      const c = this.color[i]
      buf[i * 4] = c >> 16
      buf[i * 4 + 1] = (c >> 8) & 255
      buf[i * 4 + 2] = c & 255
      buf[i * 4 + 3] = c ? 255 : 0
    }
    return buf
  }
  canvas() {
    const canvas = document.createElement('canvas')
    canvas.width = this.w
    canvas.height = this.h
    const data = new ImageData(this.rgba(), this.w, this.h)
    canvas.getContext('2d')!.putImageData(data, 0, 0)
    return canvas
  }
}
