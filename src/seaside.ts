import { lunarDisk } from './moonart.ts'
import { Tile, tint } from './pixels.ts'
import { clamp, random } from './math.ts'
import { outside, type Shore } from './panorama.ts'
import { lodgeView, northernLights } from './pinelodge.ts'
import { cityView } from './citylights.ts'
import { gardenView } from './teagarden.ts'
import type { Life } from './sunroom.ts'

const { cos, sin, round, floor } = Math
const twopi = Math.PI * 2
function cloud(b: Tile, x: number, y: number, r: number, base: number, rim: number, shadow: number) {
  for (const [u, v, w, h] of [
    [0, 0, 19, 4],
    [-9, -3, 8, 5],
    [2, -6, 8, 9],
    [9, -2, 6, 6],
    [-3, -5, 7, 5],
    [17, 0, 8, 3],
    [-21, 1, 7, 2]
  ]) {
    const cx = round(x + u * r),
      cy = round(y + v * r)
    b.oval(cx, cy, w * r, h * r, shadow)
    b.oval(cx - 1, cy - 1, w * r, h * r - 0.5, base)
    b.oval(cx - 1, cy - 2, w * r - 0.7, h * r - 1, rim)
    b.oval(cx + 1, cy + 1, w * r - 0.7, h * r - 0.83, base)
  }
  b.rect(x - r * 23, y + 1, r * 36, 1, shadow)
  b.rect(x + r * 16, y + 5, r * 11, 1, shadow)
}
function lighthouse(b: Tile, x: number, y: number, time: number, dim: number) {
  const roof = tint(0xdb485c, 0x863159, dim),
    light = tint(0xffedd5, 0x9980ae, dim)
  const shade = tint(0xb4b4cb, 0x575990, dim),
    dark = tint(0x48618c, 0x373567, dim)
  const band = tint(0xad445e, 0x55335f, dim)
  b.poly([x - 5, y + 1, x - 3, y - 22, x + 3, y - 22, x + 5, y + 1], dark)
  b.poly([x - 4, y, x - 2, y - 21, x + 2, y - 21, x + 4, y], shade)
  b.poly([x - 4, y, x - 2, y - 21, x, y - 21, x + 1, y], light)
  for (const j of [7, 16]) {
    const size = j === 7 ? 3 : 2
    b.rect(x - size, y - j, size * 2 + 1, 4, band)
    b.rect(x - size, y - j, size + 1, 4, roof)
  }
  b.rect(x - 1, y - 11, 2, 2, dark)
  b.rect(x - 1, y - 3, 2, 4, dark)
  b.rect(x - 4, y - 26, 9, 6, dark)
  b.rect(x - 3, y - 25, 7, 4, shade)
  b.rect(x - 2, y - 25, 5, 4, 0xff9f54)
  b.rect(x - 1, y - 25, 3, 3, 0xfff296)
  b.rect(x - 5, y - 21, 11, 1, dark)
  b.line(x, y - 30, x, y - 33, dark)
  b.poly([x - 5, y - 26, x, y - 30, x + 5, y - 26], band)
  b.poly([x - 4, y - 26, x, y - 29, x + 2, y - 26], roof)
  b.rect(x + 5, y - 5, 8, 6, light)
  b.poly([x + 3, y - 5, x + 6, y - 8, x + 10, y - 8, x + 14, y - 5], roof)
  b.rect(x + 8, y - 4, 2, 3, dark)
  // A lazy light sweeps the water. No flashes, even during a storm.
  const l = cos(time * 0.82)
  if (dim > 0.18 && Math.abs(l) > 0.24) {
    for (let i = 0; i < 56; i++) {
      const p = round(x + i * l),
        r = round(0.022 * i) + 1
      for (let j = -r; j <= r; j++)
        b.pixel(p, y - 23 + j, tint(b.get(p, y - 23 + j), 0xffee98, dim * (1 - i / 56) * 0.69))
    }
  }
}
function schooner(b: Tile, x: number, y: number, l: number, shift: number) {
  const dark = tint(0x425483, 0x302454, shift)
  const white = tint(0xfff5d3, 0xcbbde0, shift),
    peach = tint(0xf16b60, 0xaa5573, shift)
  b.line(x, y - 12 * l, x, y, dark)
  b.poly([x - 1, y - 11 * l, x - 1, y - 2 * l, x - 6 * l, y - 2 * l], white)
  b.poly([x + 1, y - 9 * l, x + 1, y - 2 * l, x + 4 * l, y - 2 * l], peach)
  b.poly([x - 7 * l, y - 1, x + 6 * l, y - 1, x + 4 * l, y + 1, x - 4 * l, y + 1], dark)
  b.rect(x - 4 * l, y + 3, 7 * l, 1, tint(0x7893be, 0x474483, shift))
}
export function seascape(out: Tile, s: Shore, m: Life, room = 0) {
  const w = s.width,
    land = s.desk - 22
  const tall = s.water.x < 48
  const horizon = round(
    (tall ? Math.max(36, s.water.y * 0.745) : land * 0.5) + (0.5 - m.moon.height) * (tall ? 5 : 9)
  )
  const { night, ambient: over, dusk, time: t, season: k = 0 } = m
  const dim = clamp(0.78 * night + 0.16 * over + 0.11 * dusk)
  const sky = (sun: number, sunset: number, nightColor: number, grey: number) => {
    const bright = tint(tint(sun, sunset, dusk), nightColor, night)
    return tint(bright, grey, over * (1 - 0.71 * night))
  }
  const zenith = sky(
    room === 3 ? 0x8387ec : [0x55bdeb, 0x47b1ed, 0x819ad8, 0x77abdf][k],
    0x9577c5,
    0x1a2059,
    0x637298
  )
  const base = sky(
    room === 3 ? 0xffbfb0 : [0xc3f4eb, 0x95ffec, 0xffd497, 0xecfaff][k],
    0xffae80,
    room === 3 ? 0xc13d96 : 0x6d5cae,
    0xb2c2cd
  )
  const water = sky(
    room === 1 ? 0x65e9bf : [0x66dde3, 0x57ebcf, 0xe89375, 0x93e3fb][k],
    0xf49a88,
    0x684aa0,
    0x729fb6
  )
  const deep = sky(room === 1 ? 0x137c9c : 0x2589c7, 0x675492, 0x19275c, 0x385989)
  const highlight = sky(0xe3fff3, 0xffda94, 0xccb6fb, 0xb7cfe7)
  const glow = sky(0xfffddb, 0xffffad, 0xfff3df, 0xe0dedc)
  for (let y = 0; y < horizon; y++)
    out.span(0, w - 1, y, tint(zenith, base, Math.round((y * 19) / horizon) / 19))
  const view = outside(s, m, horizon, dim)
  if (room === 2) northernLights(out, view)
  const amount = clamp((night + 0.36 * dusk) * (1 - 0.79 * over))
  const rng = random(1344)
  for (let j = 0; j < w * 0.4; j++) {
    const x = floor(rng() * w),
      y = floor(rng() * horizon)
    const twinkle = clamp(0.78 + 0.36 * sin(t * 2.31 + j))
    const c = tint(out.get(x, y), 0xfff6d7, amount * twinkle)
    if (j % 10 === 2 && amount * twinkle > 0.54) {
      out.line(x - 1, y, x + 1, y, c)
      out.line(x, y - 1, x, y + 1, c)
    }
    out.pixel(x, y, c)
  }
  const orbit = ((m.hour + 18) % 24) / 24
  const diskX = round(
    w * 0.5 + (orbit < 0.5 ? -1 : 1) * Math.max(w * 0.29, w * 0.5 - Math.max(33, s.water.x * 0.68))
  )
  const diskY = round(horizon * (0.79 - Math.abs(sin(orbit * twopi)) * 0.41))
  if (over < 0.63) {
    const skyGlow = tint(glow, base, 0.23 + night * (1 - m.moon.lit) * 0.62)
    for (let r = 29; r >= 13; r -= 4)
      out.oval(diskX, diskY, r, r, tint(out.get(diskX, diskY), skyGlow, 0.14 * (1 - over)))
    if (night > 0.52) lunarDisk(out, diskX, diskY, 11, m.moon.turns, tint(zenith, base, diskY / horizon))
    else {
      out.oval(diskX, diskY, 11, 11, tint(0xffcd6f, 0xccdbff, night))
      out.oval(diskX - 1, diskY - 1, 10, 10, glow)
    }
  }
  const shade = sky(0xa2c5e4, 0xca718e, 0x3d3d84, 0x737f9e)
  const white = sky(0xfff9e7, 0xffbe94, 0x665997, 0xbbc1d0)
  const cream = sky(0xfffff6, 0xffdfa4, 0x9c87cc, 0xd0d7dc)
  const R = random(8733)
  for (let i = 0; i < round(w / 36); i++) {
    const speed = 0.38 + 0.69 * R(),
      y = 5 + floor(R() * horizon * 0.84),
      r = 0.49 + R() * 0.88
    const x = round(((R() * (w + 100) + t * speed * (1 + over)) % (w + 100)) - 50)
    cloud(out, x, y, r, white, cream, shade)
  }
  const hill = sky([0x7cbad4, 0x53b0a2, 0xb2758b, 0xb4c8e3][k], 0xba758e, 0x464281, 0x8099af)
  for (let x = 0; x < w; x++) {
    const top = round(horizon - 7 + sin(x * 0.08) * 2 + sin(x * 0.041) * 6 + cos(x * 0.28))
    out.rect(x, top, 1, Math.max(0, horizon - top), hill)
    if (k === 3 && top < horizon) out.rect(x, top, 1, 2 + Math.floor(1 + cos(x * 0.13)), white)
  }
  for (let y = horizon; y < land; y++)
    out.span(0, w - 1, y, tint(water, deep, Math.round(((y - horizon) * 12) / (land - horizon)) / 12))
  out.span(0, w - 1, horizon, highlight)
  const spark = random(7092)
  for (let i = 0; i < w * 2; i++) {
    const y = floor(horizon + (land - horizon) * spark()),
      x = floor(spark() * w + 2 * sin(t * 1.6 + i))
    const ripple = (Math.sin(i + t * 1.72) + 1) * 0.5
    const light = Math.abs(x - diskX) < 7 + (y - horizon) * 0.17 && over < 0.73
    const c = light ? tint(glow, water, night * (1 - m.moon.lit) * 0.74) : highlight
    out.span(x, x + round(spark() * 7), y, tint(out.get(x, y), c, (0.16 + 0.58 * ripple) * (light ? 1 : 0.66)))
  }
  if (room === 1) gardenView(out, view)
  if (room === 2) lodgeView(out, view)
  if (room === 3) cityView(out, view)
  if (!room && !tall) {
    const head = round(clamp(s.water.x * 0.74, 42, 103))
    const beach = horizon + 14
    const stone = tint(0x606796, 0x343060, dim),
      grass = tint([0x5ac388, 0x27ad6a, 0xd07040, 0xa6c8ef][k], 0x24497d, dim)
    const g = tint([0xa3e787, 0xb2e563, 0xffbb53, 0xf3ffff][k], 0x5072a0, dim)
    out.poly([0, horizon + 2, head - 21, horizon + 4, head, beach, 0, beach + 2], stone)
    for (let i = 0; i < head; i++) {
      const h = round(Math.max(0, i - head + 20) * 0.53 + cos(i * 0.37))
      if (i < head - 4) out.rect(i, horizon + 1 + h, 1, 3 + (h % 3), grass)
      if (i < head - 7 && i % 7 < 5) out.pixel(i, horizon + 1 + h, g)
    }
    grove(out, head - 8, horizon + 3, k, dim)
    lighthouse(out, head - 20, horizon + 2, t, dim)
    if (k === 3) out.path([head - 25, horizon - 24, head - 20, horizon - 28, head - 15, horizon - 24], g)
    out.rect(0, beach + 3, head + 1, 1, highlight)
    out.rect(head - 27, beach + 5, 17, 1, stone)
  }
  const travel = (t * 0.009) % 2
  const boatX = round(
    w - 26 - Math.min(travel, 2 - travel) * (tall ? w * 0.74 : Math.max(31, s.water.x * 0.69))
  )
  if (!room) schooner(out, boatX, horizon + 16 + round(sin(1.32 * t)), 1.1, dim)
  if (night < 0.5 && over < 0.68)
    for (let i = 0; i < 4; i++) {
      const x = round((t * 3.8 + 6 * i + w * 0.82) % (w + 40)) - 20
      const y = round(horizon * 0.42 + 4 * cos(i * 3.1 + t * 0.46) + i * 2)
      const flap = round(1.55 * sin(t * 4.8 + i))
      out.path([x - 3, y - flap, x - 1, y - 1, x, y, x + 2, y - 1, x + 3, y - flap], 0x48619e)
    }
  // A few petals, fireflies, turning leaves or flakes on the breeze.
  const wind = random(42549)
  const winter = k === 3
  const flakes = w * (winter ? 0.47 : 0.09)
  const dust = tint([0xffa7c0, 0xfff978, 0xffa246, 0xf1ffff][k], 0x9996d4, k === 1 ? 0 : dim * 0.54)
  for (let i = 0; i < flakes; i++) {
    const drift = winter ? 1.6 : 5
    const x = floor((wind() * w + drift * t * (1 + wind() * 0.6) + sin(t * 0.83 + i) * 5 + w) % w)
    const y = floor(
      k === 1
        ? horizon * (0.68 + wind() * 0.86) + sin(i * 1.38 + t * 0.9) * 6
        : (wind() * land + t * (wind() * 6 + 4)) % land
    )
    if (k === 1) {
      if (dim > 0.21) {
        const pulse = clamp(0.45 + 0.65 * sin(t * 1.82 + i))
        const body = out.get(x, y)
        if (pulse > 0.84) out.oval(x, y, 1, 1, tint(body, dust, (pulse - 0.8) * 1.5))
        out.pixel(x, y, tint(body, dust, pulse))
      }
    } else {
      out.pixel(x, y, dust)
      if (i % 3 === 1) out.pixel(x + 1, y + round(sin(t * 1.3 + i)), tint(dust, white, 0.37))
    }
  }
  if (m.rain > 0.04) {
    const drizzle = random(88415)
    for (let i = 0; i < w * m.rain; i++) {
      const x = floor(drizzle() * w),
        y = floor((t * (49 + drizzle() * 42) + drizzle() * land) % land)
      const length = 2 + round(4 * drizzle())
      out.line(x, y, x - 1, y + length, tint(out.get(x, y), 0xcaf5ff, 0.44))
    }
    for (let i = 0; i < w * 0.16 * m.rain; i++) {
      const x = floor(drizzle() * w),
        y = floor((drizzle() * land + t * (0.66 + drizzle() * 3)) % land)
      const c = out.get(x, y)
      out.line(x, y - 1, x, y + 1, tint(c, 0x324272, 0.24))
      out.pixel(x, y + 2, tint(c, 0xffffff, 0.62))
    }
  }
}

// The same headland outside the Sunroom and in the tide book.
function grove(b: Tile, x: number, y: number, k: number, dim: number) {
  const edge = tint([0x843d77, 0x235b68, 0x8b405e, 0x436299][k], 0x322b61, dim)
  const deep = tint([0xea6b9e, 0x4abf61, 0xf67442, 0x89bceb][k], 0x5b599a, dim)
  const crown = tint([0xffb1b9, 0xa2e24e, 0xffbb33, 0xd5f6ff][k], 0x8c76bf, dim)
  const gleam = tint([0xffecda, 0xe0ff81, 0xffe46e, 0xffffff][k], 0xc1abde, dim)
  for (const [dx, h, r] of [
    [-19, 12, 8],
    [-7, 19, 9],
    [4, 8, 6]
  ]) {
    const left = x + dx,
      v = y - h
    b.rect(left, y - h, 2, h + 2, edge)
    b.line(left - 4, v + 4, left, y - 4, edge)
    for (const [u, w] of [
      [-5, 0],
      [4, -2],
      [0, -5]
    ]) {
      b.oval(left + u, v + w, r, r * 0.81, edge)
      b.oval(left + u, v + w - 1, r - 1, r * 0.74, deep)
      b.oval(left + u - 1, v + w - 3, r - 2, r * 0.47, crown)
      b.span(left + u - 2, left + u + 1, v + w - 5, gleam)
      b.pixel(left + u - 3, v + w - 4, gleam)
      b.pixel(left + u + 3, v + w, gleam)
    }
  }
}
