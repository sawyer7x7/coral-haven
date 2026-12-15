import { Tile, ink, snow } from './pixels.ts'
import { guestTiles, guestSprite, visitors } from './guests.ts'
import type { Memory } from './guests.ts'
import { recipes } from './tea.ts'

// Each visitor brings one open invitation. A new visit never replaces
// an unfinished note, so no date or stretch of time away loses progress.
const notes = [
  [
    [
      'I’m taking a picnic to the little cove. Do you have something I could tuck under my flipper?',
      'The tide washed our crumbs away, but I saved you the smoothest pebble.'
    ],
    [
      'Someone drew a little map on that pebble. Will you pack a snack for the trip?',
      'It led straight to a patch of sea lettuce. My very favorite place!'
    ],
    [
      'The whole cove is coming over to see my new garden. Could we share a treat?',
      'We planted the last row together. The little ones named it after you.'
    ]
  ],
  [
    [
      'I’m practicing for a bubble show. Could I have something sweet after rehearsal?',
      'I blew such a big bubble that I floated right off the stage!'
    ],
    [
      'I need a new stage hand. Do you know a crab who might work for a snack?',
      'Our crab has two lovely claws for opening curtains. And for holding dessert.'
    ],
    [
      'We open tonight. There’s a place at the front for you and a picnic after the show.',
      'Everyone clapped when I floated off the stage. I might keep that bit.'
    ]
  ],
  [
    [
      'My deep-sea reading club is meeting by the little blue lights. Any treats for eight arms?',
      'I used one arm to turn pages and the other seven to share your parcel.'
    ],
    [
      'This week we’re writing our own stories. A little something from the café might help.',
      'I wrote one about a tiny octopus who could swim to the stars.'
    ],
    [
      'We’re reading my story aloud tonight. Could you pack a snack for the shy author?',
      'They asked for another chapter. This time the octopus comes home to your reef.'
    ]
  ],
  [
    [
      'I’ve been following a rain cloud since breakfast. Do you have time to make me lunch?',
      'Your parcel arrived just as the rain stopped. I found a rainbow in the spray.'
    ],
    [
      'I promised to show the little rays where rainbows start. Could I bring them a treat?',
      'We waited all day. No rainbow, but a very good picnic.'
    ],
    [
      'The rain is back for another try. Will you pack our lucky snack?',
      'Two rainbows this time! I carried a little of each color home on my wings.'
    ]
  ],
  [
    [
      'I’m learning to dance without bumping the coral. A little snack for after practice?',
      'I managed a whole turn. Only one patch of sand got dizzy.'
    ],
    [
      'A school of tiny fish offered to teach me their steps. Can we share a plate?',
      'I followed the smallest one and finished right on the beat.'
    ],
    [
      'Tonight we dance together under the moon. Could you bring a treat for the band?',
      'I carried all the musicians home on my back. They played the whole way.'
    ]
  ],
  [
    [
      'I’m weaving a ribbon from sea grass. Could I trade you a knot for a bite to eat?',
      'The ribbon grew so long that a pair of shrimp used it as a swing.'
    ],
    [
      'Two more shrimp have joined the queue. Can I pack a little lunch for them?',
      'We tied another swing and put a bell on each end.'
    ],
    [
      'Our little playground opens today. We saved room for dessert and one more friend.',
      'We rang every bell at once for you. Did you hear us across the water?'
    ]
  ]
]
export const metals = ['Copper', 'Silver', 'Gold']
export const palette = [0xacefe7, 0xffdd96, 0xd7b6f7, 0x9bd6ff, 0xbac9f9, 0xffb4c6]
function draw(id: number, tier: number) {
  const t = new Tile(46, 46)
  const border = [0xc16242, 0x728cbe, 0xaf5d21][tier]
  const face = [0xffae76, 0xd9f4ff, 0xffde60][tier]
  t.rect(2, 2, 42, 42, face)
  for (let i = 0; i < 9; i++) {
    t.rect(2 + 5 * i, 1, 2, 44, face)
    t.rect(1, 2 + 5 * i, 44, 2, face)
  }
  t.rect(4, 4, 38, 38, border)
  t.rect(6, 6, 34, 34, palette[id])
  t.rect(6, 38, 34, 2, face)
  for (let i = 0; i <= tier; i++) {
    const x = 23 + i * 9 - Math.floor(tier * 4.5)
    t.oval(x, 39, 2, 2, ink)
    t.oval(x, 39, 1, 1, snow)
  }
  const art = guestTiles[guestSprite(id, tier === 2 ? 3 : 0)]
  t.paste(art, 7, 5)
  return t.outline()
}
const collection = visitors.map((_, id) => metals.map((_, level) => draw(id, level)))
export function seal(m: Memory) {
  return collection[m.id][Math.max(0, Math.min(2, (m.sent ?? 0) - 1))]
}
export function parcel(m: Memory) {
  const sent = m.sent ?? 0,
    open = !m.posted
  const n = Math.max(0, open ? sent : sent - 1)
  const [name, , , stock] = visitors[m.id]
  const [note, thanks] = notes[m.id][n % notes[m.id].length]
  const dish = ([1, 0, 4, 3, 2, 5][m.id] + n) % recipes.length
  const pearls = stock === 'charm' ? 4 : stock === 'cocoa' ? 2 : 1
  const goods = stock === 'bites' ? 4 : 1
  const reward = stock === 'bites' ? '4 berry bites' : stock === 'cocoa' ? '1 cozy cocoa' : '1 star charm'
  const metal = metals[Math.min(2, n)]
  return { name, note, thanks, open, stock, dish, pearls, goods, reward, metal, upgrade: n < 3 }
}
