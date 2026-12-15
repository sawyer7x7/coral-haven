import { Tank } from '../src/tank.ts'
import { maxResidents } from '../src/genetics.ts'

// Populate a shelf far above the size of either of the supplied examples.
// Use wide characters so tests catch the difference between UTF-16 code
// units and UTF-8 file size.
export function giantReef(years = 20) {
  const t = Tank.classic(),
    k = t.keeper
  k.reward(330000, 9000)
  for (let i = t.roster.length; i < maxResidents; i++) k.purchase('fish' + (i % 9))
  t.eco.day = years * 8 + 41
  k.counts.parties = maxResidents * years
  for (const f of t.roster) {
    const i = f.id
    f.profile.note = '🌸'.repeat(92) + ' 🌊 ' + i
    f.profile.parties = Array.from({ length: years }, (_, j) => ({
      day: j * 8 + 1,
      icing: i % 4,
      season: (i + j) % 4,
      guests: [(i + j + 1) % maxResidents, (i + ((j * 8) % 666) + 130) % maxResidents],
      place: 0
    }))
    for (const [index, event] of [
      'meal',
      'pat',
      'game',
      'grown',
      'friend',
      'habit',
      'family',
      'song'
    ].entries()) {
      f.profile.keepsakes.push([event, 1 + index * 4, (i * 5 + index * 13) % 1440, 0, index % 4, 0, -1, -1])
    }
  }
  return t
}
