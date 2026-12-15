import { Tile, tint } from './pixels.ts'
import { random, clamp } from './math.ts'
import type { Life, Seat } from './sunroom.ts'
import { timber, furniture, tabletop } from './tabletop.ts'
import { drapes, fairyColors, paperLights, trailLights, finish } from './drapes.ts'
import { seascape } from './seaside.ts'

const { round, sin, cos } = Math
const edge = 0x472546,
  honey = 0xffcb6e
function curtains(b: Tile, s: Seat, room: number) {
  const w = s.width
  const reach = Math.min(57, Math.max(18, (room ? 0.47 : 0.675) * s.water.x))
  const color = drapes[room] ?? drapes[0]
  const tie = round(s.desk * 0.56)
  for (const j of [1, -1]) {
    const x = (n: number) => (j === 1 ? n : w - 1 - n)
    for (let y = 0; y < s.desk - 16; y++) {
      const r =
        y < tie
          ? reach * (0.28 + 0.72 * (1 - Math.pow(y / tie, 0.76)))
          : reach * (0.28 + 0.42 * (1 - Math.exp(-(y - tie) * 0.025)))
      const span = round(r)
      for (let i = 0; i <= span; i++) {
        const u = i / span
        const wave = 0.5 + 0.5 * cos(u * 23.6 - 0.22 + y * 0.002)
        const n = round(Math.max(0, 4 * wave - u * 0.4))
        const c = i === span ? edge : i === span - 1 ? color[0] : i >= span - 3 ? color[5] : color[n]
        b.pixel(x(i), y, c)
        if (y % 17 === 8 && n >= 3 && i % 8 === 4) b.pixel(x(i), y, 0xffdfb6)
      }
    }
    const a = x(reach * 0.28)
    b.rect(Math.min(a, x(0)), tie - 4, reach * 0.28 + 1, 8, 0x713459)
    b.rect(Math.min(a, x(0)), tie - 3, reach * 0.28 + 1, 5, honey)
    b.rect(Math.min(a, x(0)), tie - 2, reach * 0.28 + 1, 1, 0xffeb96)
    b.line(a, tie, a + j * 2, tie + 14, edge)
    b.line(a + j, tie, a + j * 3, tie + 14, honey)
    b.oval(a + j * 3, tie + 16, 2, 4, 0xc95760)
    b.oval(a + j * 3, tie + 15, 1, 3, honey)
    b.oval(a, tie, 4, 3, 0x9a4745)
    b.oval(a, tie - 1, 3, 2, honey)
    b.pixel(a, tie - 2, 0xfff9c6)
  }
}
function vine(b: Tile, x: number, length: number, j: number, time: number) {
  const sway = (y: number) => round(1.84 * cos(y * 0.15) + y * 0.02 * sin(time * 0.52 + j))
  const name = [0x255064, 0x258469, 0x50b865, 0xd9ec79]
  const R = random(length)
  let a = x
  for (let y = 0; y < length; y++) {
    const u = x + sway(y)
    b.line(a, y - 1, u, y, name[0], 1)
    b.line(a, y - 1, u, y, name[1])
    a = u
    if (y % 6 === 2) {
      const sign = y % 12 === 2 ? j : -j
      const v = u + sign * (4 + round(R() * 3))
      const t = y + 4 + round(R() * 5)
      const e = v + sign
      b.poly([u, y, v, y + 1, e, t - 4, v, t, u + sign, y + 6], name[0])
      b.poly([u, y + 1, v - sign, y + 2, v, t - 2, u + sign * 2, y + 5], name[1])
      b.line(u, y + 1, v - sign, t - 2, name[2])
      b.pixel(v - sign * 2, y + 3, name[3])
      if (R() > 0.83) {
        b.oval(e, y + 1, 2, 2, 0xea5b78)
        b.pixel(e + 1, y, 0xffc870)
      }
    }
  }
}
function lights(b: Tile, s: Seat, m: Life) {
  const w = s.width
  const sections = Math.max(2, round(w / 115))
  const unit = w / sections
  const fall = round(Math.min(15, s.water.y * 0.4))
  const path = (i: number) => round(2 + fall * sin(((i % unit) / unit) * Math.PI))
  for (let x = 0; x < w; x++) {
    b.pixel(x, path(x), 0x754458)
    b.pixel(x, path(x) + 1, edge)
  }
  const n = Math.max(8, round(w / 19))
  for (let i = 0; i < n; i++) {
    const x = round(((i + 0.33) * w) / n),
      y = path(x) + 4
    b.rect(x - 1, y - 3, 3, 3, 0x372547)
    const c = fairyColors[m.room][i % 4]
    b.oval(x, y + 1, 2, 3, 0x793155)
    b.oval(x, y + 1, 2, 2, c)
    b.rect(x, y - 1, 1, 2, 0xfffddf)
    b.pixel(x - 1, y, 0xfffddf)
  }
  const x = Math.max(19, Math.min(104, s.water.x))
  vine(b, x - 9, round(Math.min(53, s.water.y * 1.7)), 1, m.time)
  vine(b, x - 19, round(Math.min(32, s.water.y - 1)), 1, m.time)
  vine(b, w - x + 9, round(Math.min(39, s.water.y + 12)), -1, m.time)
  if (s.water.y > 53) vine(b, round(w * 0.73), round(s.water.y * 0.45), -1, m.time)
}
function frame(b: Tile, s: Seat) {
  const { x, y, w, h } = s.water
  const navy = 0x232348,
    blue = 0x365171,
    sea = 0x6ca1a0,
    mint = 0xc1f3c2
  b.rect(x - 6, y - 6, w + 12, h + 16, navy)
  b.rect(x - 5, y - 4, w + 10, h + 10, blue)
  b.rect(x - 3, y - 3, w + 6, h + 6, sea)
  b.rect(x - 2, y - 1, w + 4, h + 1, navy)
  for (const xx of [x - 4, x + w + 3]) {
    b.rect(xx, y + 1, 1, h - 4, mint)
    b.rect(xx, y + h * 0.27, 1, h * 0.3, 0x7ecac5)
  }
  // Sliding top hood, stepped base and a tiny glass power light.
  b.rect(x - 8, y - 7, w + 16, 10, navy)
  b.rect(x - 5, y - 9, w + 10, 9, navy)
  b.rect(x - 6, y - 7, w + 12, 4, blue)
  b.rect(x - 5, y - 7, w + 10, 1, sea)
  b.rect(x - 4, y - 3, w + 8, 2, 0x2e3559)
  b.rect(x - 5, y - 1, w + 10, 2, sea)
  b.rect(x - 5, y, w + 10, 1, mint)
  b.rect(x + 4, y - 7, w * 0.39, 1, 0xacead3)
  for (let j = 0; j < 3; j++) b.rect(x + w - 10 - j * 6, y - 5, 3, 2, [0x95f380, honey, 0xf07e6f][j])
  b.rect(x + w / 2 - 21, y - 11, 42, 3, navy)
  b.rect(x + w / 2 - 18, y - 12, 36, 2, blue)
  b.rect(x - 8, y + h - 3, w + 16, 14, navy)
  b.rect(x - 9, y + h + 4, w + 18, 7, navy)
  b.rect(x - 7, y + h + 5, w + 14, 3, blue)
  b.rect(x - 5, y + h + 6, w + 10, 1, 0x668d99)
  b.rect(x - 6, y + h - 2, w + 12, 6, blue)
  b.rect(x - 6, y + h - 2, w + 12, 1, mint)
  b.rect(x - 6, y + h - 1, w + 12, 1, sea)
  b.rect(x - 1, y + h + 8, w + 2, 2, 0x1e1a3e)
  const mid = round(x + w * 0.5),
    u = y + h
  b.rect(mid - 12, u - 1, 25, 8, navy)
  b.rect(mid - 11, u, 23, 6, 0x956450)
  b.rect(mid - 11, u, 22, 5, honey)
  b.rect(mid - 10, u + 1, 20, 1, 0xffec98)
  b.stamp(mid - 5, u, ['.aa.aaaa...', '.aaaaaaa.a.', 'aaaaaaaaaa.', '.aaaaaaa.a.', '..a...a....'], {
    a: 0x8e4852
  })
  b.pixel(mid - 3, u + 2, 0xffedce)
  // Cut an aperture. Corner stops and edge sparkles sit in front of the water.
  b.rect(x, y + 1, w, h - 4, 0)
  for (let i = 0; i < 4; i++) {
    b.rect(x, y + 1 + i, 4 - i, 1, sea)
    b.rect(x + w - 4 + i, y + 1 + i, 4 - i, 1, sea)
  }
  b.rect(x, y + 1, 1, h - 4, 0x86e9ee)
  b.rect(x + w - 1, y + 1, 1, h - 4, 0x8fdddb)
  b.rect(x + 1, y + 4, 1, 22, 0xdcffff)
  b.rect(x + 1, y + 31, 1, 7, 0xdcffff)
  b.rect(x + w - 2, y + h - 18, 1, 11, 0xcefff7)
  b.rect(x + 7, y + 1, 21, 1, 0xcefff7)
}

function warm(b: Tile, s: Seat, x: number, y: number, r: number, color: number, k: number, water = false) {
  for (let j = Math.max(0, y - r); j < Math.min(s.height, y + r); j++) {
    for (let i = Math.max(0, x - r); i < Math.min(s.width, x + r); i++) {
      const index = j * s.width + i,
        c = b.color[index]
      if (!c || (!water && i > s.water.x && i < s.water.x + s.water.w && j >= s.water.y && j < s.desk)) continue
      const p = Math.max(0, 1 - ((i - x) ** 2 + (j - y) ** 2) / (r * r))
      b.color[index] = tint(c, color, p * p * k)
    }
  }
}
function lighting(room: Tile, sky: Tile, s: Seat, m: Life) {
  const evening = m.dusk * 0.21,
    night = m.night,
    over = m.ambient * 0.22
  const palette = new Map<number, number>()
  const mood = (c: number) => {
    const r = c >> 16,
      g = (c >> 8) & 255,
      a = c & 255
    const blue = (round(r * 0.44 + a * 0.082) << 16) | (round(g * 0.47 + 6) << 8) | round(a * 0.69 + 30)
    const warm = c > 0xcc0000 && g > 160 && a < 130
    const dark = tint(blue, 0x352c5e, 0.2)
    const dim = tint(c, 0x545489, over)
    const sunset = tint(dim, 0xfd8058, evening)
    return tint(sunset, dark, night * (warm ? 0.52 : 1))
  }
  for (let n = 0; n < room.color.length; n++) {
    const c = room.color[n]
    if (!c) continue
    let shade = palette.get(c)
    if (shade === undefined) {
      shade = mood(m.room ? finish(m.room, c) : c)
      palette.set(c, shade)
    }
    sky.color[n] = shade
  }
  const light = clamp(0.79 * m.night + 0.25 * m.ambient + 0.43 * m.dusk)
  if (light < 0.035) return
  const w = s.width,
    q = s.water
  if (q.x > 48) {
    const x = w - round(clamp(q.x * 0.51, 28, 76)) + 1,
      y = s.desk - 33
    warm(sky, s, x - 13, y + 57, 58, 0xff913b, light * 0.19, true)
    warm(sky, s, x, y, 63, 0xff5041, light * 0.25, true)
    warm(sky, s, x, y, 34, 0xff9f52, light * 0.39, true)
    warm(sky, s, x, y, 22, 0xffd451, light * 0.44, true)
    warm(sky, s, x, y, 10, 0xfff59d, light * 0.64, true)
  }
  // Moving caustics spill a little blue light over the wooden desk.
  const rng = random(342)
  const wall = s.desk + 12
  for (let j = wall; j < s.height - 5; j++) {
    const fade = clamp(1 - (j - wall) / (s.height - wall))
    const streak = 0.39 + 0.1 * cos((j - wall) * 0.88 + m.time * 0.63)
    for (let i = q.x + 5; i < q.x + q.w - 5; i++) {
      const v = Math.max(0, sin(0.094 * i + 0.37 * j + m.time * 0.98) + cos(0.06 * i - 0.11 * j + m.time * 0.4))
      const color = sky.get(i, j)
      const d = light * (streak + v * 0.23) * (0.15 + 0.45 * fade * fade)
      if (color) sky.pixel(i, j, tint(color, 0x3889cc, d))
    }
    for (let k = 0; k < 3; k++) {
      const x = q.x + round(rng() * q.w)
      sky.pixel(x, j, tint(sky.get(x, j), 0x79ffff, dot(fade, k, j) * light * 0.38))
    }
  }
  function dot(fade: number, i: number, j: number) {
    return fade * Math.max(0, sin(m.time * 0.88 + i * 3 + j * 7))
  }
  const count =
    m.room === 1 ? Math.max(4, round(w / 28)) : m.room === 2 ? Math.floor(w / 10) : Math.max(8, round(w / 19))
  const unit = w / Math.max(2, round(w / 115))
  for (let i = 0; i < count; i++) {
    const x =
      m.room === 1
        ? round(((i + 0.5) * w) / count)
        : m.room === 2
          ? i * 10 + 2
          : round(((i + 0.33) * w) / count)
    const y =
      m.room === 1
        ? round(clamp(q.y * 0.42, 11, 25) * (i % 2 ? 0.93 : 0.65))
        : m.room === 2
          ? round(Math.min(15, q.y * 0.33) * sin((((x * round(w / 33)) / w) % 2) * Math.PI * 0.5)) +
            (q.y < 40 ? 3 : 8)
          : round(2 + round(Math.min(15, q.y * 0.4)) * sin(((x % unit) / unit) * Math.PI)) + 5
    const hue = m.room ? fairyColors[m.room][i % 4] : [0xff8190, 0xffce50, 0x8ffdb6, 0x77dbfc][i % 4]
    const strength = (m.room === 2 ? 0.36 : 0.74) + 0.12 * sin(m.time * 1.4 + i * 0.96)
    warm(sky, s, x, y, 11, hue, light * strength * 0.48)
    warm(sky, s, x, y, 4, 0xffffac, light * 0.8)
  }
}
export function drawRoom(room: Tile, b: Tile, s: Seat, m: Life, look: number) {
  const w = s.width,
    y = s.desk - 24
  room.color.fill(0)
  b.color.fill(0)
  seascape(b, s, m, m.room)
  const x = s.water.x
  const side = round(clamp(x + 6, 28, w * 0.23))
  for (const i of [side, w - side]) timber(room, i - 4, -3, 9, y + 4, true)
  if (!m.room && x > 36) {
    const bar = round(y * 0.33)
    timber(room, -1, bar, w + 2, 7)
  }
  if (x > 138) {
    for (const i of [x * 0.5, w - x * 0.5]) timber(room, round(i - 3), -4, 6, y, true)
  }
  timber(room, -2, y, w + 4, 16)
  timber(room, 0, y + 8, w, 5)
  curtains(room, s, m.room)
  if (m.room === 1) paperLights(room, s, m)
  else if (m.room === 2) trailLights(room, s, m)
  else lights(room, s, m)
  furniture(room, s)
  frame(room, s)
  tabletop(room, s, m, look)
  // Keep the sky behind the window. The only clear pixels are in the glass.
  b.rect(s.water.x, s.water.y, s.water.w, s.water.h, 0)
  lighting(room, b, s, m)
}
