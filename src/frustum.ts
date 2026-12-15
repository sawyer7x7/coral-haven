import { clamp, mix, smooth, RATIO } from './math.ts'

const W = 480,
  H = 270
const centers = [240, 162, 323, 309, 321, 248, 297, 254, 201, 297, 297, 297, 297]
// Keep the subject of each little painting visible on a tall monitor. On a
// panorama the outer water absorbs the extra width, and the center keeps the
// proportions of the original. A regular 16:9 screen is an exact copy.
export function composition(place: number, aspect: number) {
  const ratio = clamp(aspect / RATIO, 0.24, 2.4)
  const zoom = 1 + smooth(0.97, 0.3, ratio) * 0.29
  const scaleX = ratio < 1 ? ratio * zoom : Math.min(1.39, Math.sqrt(ratio))
  const scaleY = ratio < 1 ? zoom : scaleX / ratio
  const focus =
    ratio < 1 ? clamp(mix(240, centers[place], smooth(0.98, 0.4, ratio)), 240 * scaleX, W - 240 * scaleX) : 240
  const limit = (x: number, width: number) => clamp(Math.round(x), 0, width - 1)
  const fall = (d: number) => (d > 127 ? Math.min(1, (d - 127) / 113) : 0)
  function horizontal(x: number) {
    const d = x - 239.5
    if (ratio < 1) return limit(focus - 0.5 + d * scaleX, W)
    const amount = fall(Math.abs(d))
    return limit(239.5 + Math.sign(d) * (Math.abs(d) * scaleX + 240 * (1 - scaleX) * amount), W)
  }
  function vertical(y: number) {
    return limit(mix(y, 107 + (y - 107) * scaleY, smooth(0, 42, y) * smooth(231, 164, y)), H)
  }
  const tall = smooth(0.99, 0.32, ratio)
  const wide = smooth(1, 1.98, ratio)
  function shelfX(x: number) {
    const edge = Math.min(x, W - 1 - x)
    const adj = 18 + edge * 0.69 + 56 * smooth(63, 240, edge)
    const alt = edge < 64 ? edge * 1.45 : 93 + (edge - 64) * 0.835
    const n = limit(mix(mix(edge, adj, tall), alt, wide), W / 2)
    return x < 240 ? n : W - 1 - n
  }
  function shelfY(y: number) {
    return limit(y + (Math.min(211, y) - 211) * (0.42 * tall - 0.15 * wide), H)
  }
  // Crystal highlights use the inverse transform to stay attached to their
  // tips. A point beyond the crop is simply off screen.
  const project = (x: number, y: number) => {
    const d = x - focus
    const a =
      ratio < 1 || Math.abs(d) < 127 * scaleX
        ? d / scaleX
        : Math.sign(d) * (127 + ((Math.abs(d) - 127 * scaleX) * 113) / (240 - 127 * scaleX))
    return [(240 + a) / 480, (107 + (y - 107) / scaleY) / 270]
  }
  return { horizontal, vertical, shelfX, shelfY, project }
}

// A negative address selects a foreground pixel in the painted layer. Only
// changes to the aspect or the scene need a new lookup table.
export function makeLookup(place: number, aspect: number, cover: Uint32Array) {
  const { horizontal, vertical, shelfX, shelfY } = composition(place, aspect)
  const near = new Uint8Array(W * H)
  for (const n of cover) near[n] = 1
  const indices = new Int32Array(W * H)
  const xs = Array.from({ length: W }, (_, i) => horizontal(i))
  const shelf = xs.map((_, i) => shelfX(i))
  for (let y = 0; y < H; y++) {
    const y1 = shelfY(y) * W,
      y2 = vertical(y) * W
    for (let i = 0; i < W; i++) {
      const j = shelf[i] + y1
      indices[W * y + i] = near[j] ? ~j : xs[i] + y2
    }
  }
  return indices
}
