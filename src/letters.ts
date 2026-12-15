import type { Fish } from './tank.ts'
import { favoriteDish, recipes } from './tea.ts'

// The front of every friendship letter is personal to its sender. Phrases
// depend on the visible personality, the hidden one and the fish's life.
const dear = [
  [
    'I followed a bubble all the way to the sky today. It popped just before I could ask it a question.',
    'I found a tiny doorway under the coral. Tomorrow I’m going to see who lives there.',
    'There’s a ripple in the sand that looks exactly like a map. I think it leads to the moon.'
  ],
  [
    'I saved the softest patch of moss for you. Come take a nap with me when your day is done.',
    'I fell asleep counting the lights on the water. I’m up to six. I’ll try for seven tomorrow.',
    'The rain made the loveliest sound on the glass. I had a dream we were both clouds.'
  ],
  [
    'I’ve been practicing my bubble rings. One turned into a heart, so I sent it up to you.',
    'I made a little chain of bubbles for your window. They don’t last long, but I can always make more.',
    'I tried to count my bubbles today. Every time I got to ten I laughed and made another one.'
  ],
  [
    'I used to watch you from behind the coral. Now I like sitting by the glass when you’re here.',
    'I found a quiet spot where the water barely moves. You can sit beside me. We don’t have to talk.',
    'The big reef feels small and safe when you’re here. I left a pink pebble by the glass for you.'
  ],
  [
    'The school and I practiced swimming in a heart. We’re still working on the pointy bit at the bottom.',
    'I told the crab about you. Now we both wave when you stop by the glass.',
    'I made room between my friends for one more swimmer. I’m keeping that spot for you.'
  ],
  [
    'I raced a sunbeam from one end of the reef to the other. It was a tie. I’m ready for a rematch.',
    'I tried a backwards loop and landed in the soft sand. The starfish gave it five stars!',
    'I’ve been practicing a special flip. Next time you see me dart past, that one is for you.'
  ]
]
export function letter(f: Fish) {
  const p = f.profile
  const note = dear[p.genes.nature[0]][(f.id + favoriteDish(p.genes) + p.born) % 3]
  const closing = p.mutation
    ? 'I shine my brightest with you.'
    : p.origin === 'Hatched'
      ? 'Thanks for looking after me since I was an egg.'
      : p.origin === 'Adopted'
        ? 'Thanks for bringing me home.'
        : [
            'Thanks for all the little pats.',
            'It’s lovely sharing this reef with you.',
            'You make the water feel like home.'
          ][f.id % 3]
  const snack = recipes[favoriteDish(p.genes)].name.toLowerCase()
  return { note, closing, ps: 'P.S. Let’s share some ' + snack + ' soon.' }
}
