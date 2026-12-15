import { mill } from './seasons.ts'
import type { Tank } from './tank.ts'
import { composition } from './frustum.ts'
import { Tile } from './pixels.ts'
import { clamp, random, fromScreen, viewHeight } from './math.ts'

// A different little current for each landscape. Individual sprites turn
// through three drawn poses and ride the same flow field as the food.
export const driftTiles = [
  ['.....ppp.', '...ppwwpr', '..pwwwwwp', '.pwwwlllp', 'pwwlllpp.', 'pllllr...', '.pppr....'],
  ['......p..', '.....pw..', '....pwlp.', '..ppwllp.', '.pwllpp..', '.plpp....', '..p......'],
  ['..p......', '.pwlp....', '.pwwlp...', '.plwwllp.', '..plwlpp.', '....plp..', '.........'],
  [
    '.....g...',
    '....gyg..',
    '.g..gyg..',
    '.gyggyggg',
    '..yygyyg.',
    'ggygoyyg.',
    '.ggygg..g',
    '...g.....',
    '..g......'
  ],
  ['.....g..', '...gog..', '...gyg..', '..gyyyg.', '..gygg..', '.gg.....', '.g......'],
  ['...g.....', '.g.gyg...', 'gogyyg.g.', 'ggyoyggyg', '..gygyyg.', '.ggyggg..', '...gg....', '...g.....'],
  ['....y....', '..yyyyy..', '.yywwwyy.', '.yywwwyy.', '.yywwwyy.', '..yyyyy..', '....y....'],
  ['....j....', '..jjujj..', '.jujujuj.', '.juuuuuj.', '.jujujuj.', '..jjujj..', '....j....'],
  ['...dd....', '..dum....', '.duuum...', 'duuuttt..', '.duttm...', '..dtm....', '...m.....'],
  ['...s....', '..sws...', '.swwws..', 'swwwwms.', '.smwms..', '..sms...', '...s....'],
  [
    '.....y.....',
    '....ywy....',
    '...ywwyy...',
    'yyyywwwyyyy',
    '.ywwwwwwwy.',
    '..ywwwwwy..',
    '..yywwwyy..',
    '..ywy.ywy..',
    '.yy.....yy.'
  ]
].map((lines) => {
  const tile = new Tile(11, 11)
  tile.stamp(Math.floor((11 - lines[0].length) / 2), Math.floor((11 - lines.length) / 2), lines, {
    p: 0xff86af,
    w: 0xfffcd4,
    r: 0xe75c91,
    l: 0xffc1c6,
    g: 0xc94f36,
    y: 0xffce45,
    o: 0xff8428,
    j: 0x84ff98,
    u: 0xfaffd6,
    m: 0x77d4ff,
    s: 0x9df7ff,
    d: 0x46ba93,
    t: 0x53fbae
  })
  return tile
})
const rng = random(70732)
const drifters = Array.from({ length: 36 }, () => ({
  u: rng(),
  v: rng(),
  z: rng() * 7.8 - 5.5,
  w: rng() * 0.42 + 0.73,
  theta: rng() * 6.28
}))
type Paint = (u: number, v: number, z: number, w: number, id: number, opacity?: number) => void

export function drift(tank: Tank, paint: Paint) {
  const id = tank.keeper.backdrop
  const place = id === mill ? [2, 1, 4, 6][tank.keeper.season] : id
  if (!place) return
  const t = tank.frameTime
  const night = tank.eco.night
  const a = tank.aspect
  if (place === 1 || place === 2 || place === 4) {
    const blossom = place === 2
    const leaves = place === 4
    const count = Math.round(clamp(a / 1.3, 0.58, 1.6) * (blossom ? 15 : 8))
    for (let i = 0; i < count; i++) {
      const d = drifters[i]
      const speed = d.w * (leaves ? 0.039 : 0.031)
      const theta = d.theta + t * d.w
      const v = (d.v + t * speed) % 1
      const u = d.u + (0.027 * Math.sin(theta) + 0.036 * Math.sin(theta * 0.4)) / Math.max(1, a * 0.5)
      const p = fromScreen(u, v, d.z, a)
      const flow = tank.water.flow(p.x, p.y, d.z)
      const turn = 1 + Math.round(Math.sin(theta * 2.25))
      const sprite = blossom ? 45 + turn : leaves ? 48 + turn : 53
      const opacity = (1 - Math.max(0, v - 0.64) * 4.5) * clamp(v * 9) * 0.89
      if (opacity <= 0) continue
      paint(
        u + (0.12 * flow.x) / (viewHeight(d.z) * a),
        v + flow.y * 0.018,
        d.z,
        (blossom ? 0.026 : 0.031) * d.w,
        sprite,
        opacity
      )
    }
    if (!blossom)
      for (let i = 12; i < 34; i++) {
        const d = drifters[i]
        const pulse = 0.53 + 0.47 * Math.sin(d.theta + t * 2.5 * d.w)
        const x = d.u + 0.025 * Math.sin(t * 0.49 + d.theta)
        const y = d.v * 0.63 + 0.18 + 0.04 * Math.cos(t * 0.92 + d.theta)
        paint(x, y, d.z, (0.008 + 0.017 * pulse) * d.w, place === 1 ? 52 : 51, pulse * (0.51 + night * 0.45))
      }
  }
  if (place === 3) {
    // Glints sit at specific crystal tips on the reef map.
    const tips = [
      [99, 104],
      [146, 91],
      [151, 131],
      [352, 74],
      [311, 95],
      [288, 130],
      [179, 155]
    ]
    const { project } = composition(place, a)
    for (const [i, [x, y]] of tips.entries()) {
      const v = Math.sin(t * 1.5 + i * 2.5)
      const [u, h] = project(x, y)
      if (v > 0 && u > 0 && u < 1) paint(u, h, -4, 0.019 + v * 0.025, 54, v)
    }
    for (let i = 0; i < 14; i++) {
      const d = drifters[i]
      const y = (d.v + t * 0.034 * d.w) % 1
      paint(d.u + 0.015 * Math.sin(t * 0.32 + d.theta), y, d.z, 0.018 * d.w, 54, Math.sin(Math.PI * y) * 0.62)
    }
  }
  if (place === 5) {
    const period = 14
    const time = t % period
    const y = (Math.floor(t / period) % 4) * 0.046 + 0.074
    for (let j = 0; j < 11; j++) {
      const p = (time - j * 0.048) / 3.1
      if (p <= 0 || p >= 1) continue
      paint(
        0.91 - p * 0.87,
        y + p * 0.33,
        -3.6,
        0.046 / (1 + 0.39 * j),
        j === 0 ? 55 : 54,
        Math.sin(p * Math.PI) ** 0.45 * (1 - j * 0.072)
      )
    }
    for (let i = 1; i <= 14; i++) {
      const d = drifters[i + 4]
      const flicker = Math.sin(d.theta + t * 0.82 * d.w)
      if (flicker > 0)
        paint(d.u, d.v * 0.49 + 0.05, -5, 0.018 + 0.018 * flicker, i % 2 ? 15 : 54, flicker * 0.86)
    }
  }
}
