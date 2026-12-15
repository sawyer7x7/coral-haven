import { clamp } from './math.ts'
const { abs, round, max, min, floor } = Math
export const paneWidth = (ratio: number) => clamp(round((ratio * 540) / 24) * 24, 216, 2100)
type Box = { x: number; y: number; w: number; h: number }

export function arrangement(count: number, width: number, height: number): Box[] {
  if (!count || !width || !height) return []
  // Split an odd row equally. Every pixel belongs to a tank or the narrow
  // wooden divider. Portrait monitors get more rows, wide ones more columns.
  const aspect = width / height
  let rows = 1,
    score = Infinity
  for (let n = 1; n <= count; n++) {
    const ratio = (aspect * n * n) / count
    const cost = abs(Math.log(ratio / 1.44)) + 0.32 * Number(count % n !== 0)
    if (cost < score) {
      score = cost
      rows = n
    }
  }
  const gap = max(2, round(min(width, height) / 175))
  const list: Box[] = []
  for (let i = 0; i < rows; i++) {
    const cols = floor(count / rows) + Number(i < count % rows)
    const y = round((i * (height + gap)) / rows)
    const h = round(((i + 1) * (height + gap)) / rows) - gap - y
    for (let j = 0; j < cols; j++) {
      const x = round((j * (width + gap)) / cols)
      const w = round(((j + 1) * (width + gap)) / cols) - gap - x
      list.push({ x, y, w: max(1, w), h: max(1, h) })
    }
  }
  return list
}
