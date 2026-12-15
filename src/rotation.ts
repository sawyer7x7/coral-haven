// The playlist advances in displayed reef time. It cannot spend shells,
// visit a locked destination or rearrange the active scene during an edit.
export const intervals = [0, 120, 300, 900, 1800] as const
export type Rotation = { interval: number; elapsed: number; omit: number[] }
export const newRotation = (): Rotation => ({ interval: 0, elapsed: 0, omit: [] })
export function lineup(owned: number[], rotation: Rotation) {
  return owned.filter((p) => !rotation.omit.includes(p)).sort((a, b) => a - b)
}
export function validRotation(r: Rotation, owned: number[]) {
  return (
    !!r &&
    Array.isArray(r.omit) &&
    r.omit.every((i) => owned.includes(i)) &&
    new Set(r.omit).size === r.omit.length &&
    intervals.some((n) => n === r.interval) &&
    Number.isFinite(r.elapsed) &&
    r.elapsed >= 0 &&
    r.elapsed <= r.interval &&
    (r.interval === 0 || lineup(owned, r).length >= 2)
  )
}
export function following(owned: number[], rotation: Rotation, current: number) {
  const selected = lineup(owned, rotation)
  if (selected.length < 2) return null
  return selected.find((i) => i > current) ?? selected[0]
}
export const crossing = 2.4
