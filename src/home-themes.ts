import type { Tune } from './ecology.ts'
import { meter, type Chord } from './scores.ts'

// Each row is four bars. A digit is a scale degree, a dot lets a note
// ring. The figures sit in a different key and meter under each sky.
// Play A, a second ending to A, a bridge, then A with a quieter ending.
// The weather tune answers each of these four-bar calls.
type Bar = [root: number, melody: string]
type Phrase = [Bar, Bar, Bar, Bar]
type Theme = {
  title: string
  voice: 'marimba' | 'flute' | 'celesta' | 'lute' | 'reed' | 'strings'
  level: number
  call: Phrase
  answer: [Bar, Bar]
  bridge: Phrase
  close: [Bar, Bar]
}

// In vessel order. Spell the harmonies out alongside the melodies so
// switching homes changes the bass and accompaniment as well as the solo.
export const themes: Theme[] = [
  {
    // Pebble Pool. Two little skips, then a long landing.
    title: 'Skipping Stones',
    voice: 'marimba',
    level: 0.061,
    call: [
      [1, '1.335.'],
      [6, '6..5.3'],
      [4, '4.226.'],
      [5, '5..2..']
    ],
    answer: [
      [4, '4.668.'],
      [5, '7..5.2']
    ],
    bridge: [
      [6, '3..1.3'],
      [3, '5.557.'],
      [4, '6..4.1'],
      [5, '2..5..']
    ],
    close: [
      [4, '4.221.'],
      [1, '1.....']
    ]
  },
  {
    // Fern Hollow. An unbroken upward curl and an echo down the bank.
    title: 'Fernsong',
    voice: 'flute',
    level: 0.041,
    call: [
      [4, '1..234'],
      [1, '5...3.'],
      [6, '6..531'],
      [4, '4.....']
    ],
    answer: [
      [3, '7..653'],
      [6, '6...5.']
    ],
    bridge: [
      [4, '6..8..'],
      [1, '5...31'],
      [4, '4..654'],
      [5, '2.....']
    ],
    close: [
      [4, '4..321'],
      [1, '3.....']
    ]
  },
  {
    // Pearl Garden. A high, falling figure, answered an octave below.
    title: 'Mother of Pearl',
    voice: 'celesta',
    level: 0.049,
    call: [
      [6, '8.6..3'],
      [1, '.53.1.'],
      [4, '6.4..1'],
      [5, '.52...']
    ],
    answer: [
      [3, '7.5..3'],
      [4, '.68...']
    ],
    bridge: [
      [1, '3.5..8'],
      [5, '.97.5.'],
      [6, '8.6..3'],
      [3, '5.....']
    ],
    close: [
      [4, '4.6..4'],
      [1, '3..1..']
    ]
  },
  {
    // Lantern Lake. Pairs of plucked notes on either side of a rest.
    title: 'Bridge Lights',
    voice: 'lute',
    level: 0.058,
    call: [
      [1, '53..13'],
      [5, '52..57'],
      [6, '86..53'],
      [4, '41..6.']
    ],
    answer: [
      [4, '86..46'],
      [5, '75..2.']
    ],
    bridge: [
      [3, '.35.73'],
      [6, '.36.86'],
      [4, '.14.64'],
      [5, '52....']
    ],
    close: [
      [6, '86..31'],
      [1, '51....']
    ]
  },
  {
    // Sky Terrace. A windmill turning around a held fifth.
    title: 'Paper Kites',
    voice: 'reed',
    level: 0.038,
    call: [
      [1, '3..5.8'],
      [4, '6.86..'],
      [1, '5..3.5'],
      [5, '2.52..']
    ],
    answer: [
      [6, '6..8.9'],
      [5, '7.57..']
    ],
    bridge: [
      [4, '4.16..'],
      [6, '3..6.8'],
      [3, '7.35..'],
      [5, '5...2.']
    ],
    close: [
      [1, '5..8.5'],
      [4, '4...1.']
    ]
  },
  {
    // Moon Palace. A slowly opening fourth under a long bow.
    title: 'Silver Tide',
    voice: 'strings',
    level: 0.037,
    call: [
      [6, '3...6.'],
      [4, '8.....'],
      [1, '5...32'],
      [1, '3.....']
    ],
    answer: [
      [3, '7...53'],
      [6, '6.....']
    ],
    bridge: [
      [5, '2.....'],
      [1, '5...8.'],
      [6, '6...53'],
      [4, '4.....']
    ],
    close: [
      [1, '5...32'],
      [1, '1.....']
    ]
  }
]

const tonic: Record<Tune, number> = { Day: 65, Cloudy: 67, Rain: 62, Storm: 64, Night: 60 }
const major = [0, 2, 4, 5, 7, 9, 11]
const minor = [0, 2, 3, 5, 7, 8, 10]
const grid: Record<Tune, number[]> = {
  Day: [0, 1, 2, 3, 4, 5],
  Cloudy: [0, 1, 3, 4, 6, 7],
  Rain: [0, 1, 2, 3, 4, 5],
  Storm: [0, 2, 4, 6, 8, 9],
  Night: [0, 1, 2, 3, 4, 5]
}

export function homeBar(theme: Theme, tune: Tune, bar: number) {
  const slot = bar % 8
  if (slot >= 4) return
  const section = Math.floor(bar / 8) % 4
  const [root, motif] =
    section === 2
      ? theme.bridge[slot]
      : !section || slot < 2
        ? theme.call[slot]
        : (section === 1 ? theme.answer : theme.close)[slot - 2]
  const scale = tune === 'Rain' || tune === 'Storm' ? minor : major
  const key = (n: number) => tonic[tune] + scale[(n - 1) % 7] + 12 * Math.floor((n - 1) / 7)
  // Keep the top three voices in a narrow register as the bass moves.
  const upper = [root, root + 2, root + 4].map((n) => 55 + ((key(n) - 55) % 12)).sort((a, b) => a - b)
  const chord: Chord = [39 + ((key(root) - 39) % 12), upper[0], upper[1], upper[2]]
  const line = Array<number>(meter[tune]).fill(0)
  for (let i = 0; i < motif.length; i++) if (motif[i] !== '.') line[grid[tune][i]] = key(Number(motif[i]))
  return { chord, line, voice: theme.voice, level: theme.level }
}
