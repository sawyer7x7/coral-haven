import { firstLights, constellations } from './constellations.ts'
import { lastTank, vessels } from './journey.ts'
import { players, favoriteToy, toys, tried } from './toybox.ts'
import { readyPatches } from './patchwork.ts'
import { ribbonCount } from './ribbons.ts'
import { upcoming } from './passport.ts'
import { places } from './scenery.ts'
import type { Tank } from './tank.ts'

export type Idea = { id: string; text: string; label: string; act: 'jump' | 'water-toy' | 'star' | 'profile' }
export function reefIdeas(t: Tank) {
  const k = t.keeper
  const ideas: Idea[] = []
  const dots = new Set<string>()
  const add = (id: string, text: string, label: string, act: Idea['act'] = 'jump') =>
    ideas.push({ id, text, label, act })
  // Each offer links to an existing page. None accepts a gift or spends
  // shells on the player's behalf.
  if (k.newborn !== null) {
    dots.add('nursery')
    add('nursery', t.roster[k.newborn].profile.name + ' just hatched. Let’s go say hello!', 'Meet baby')
  } else if (k.egg) {
    dots.add('nursery')
    add(
      'nursery',
      k.life?.single
        ? 'The nursery is warm. A new hatchling is on the way.'
        : 'A little egg is tucked up in the nursery. Warm it with a tap.',
      'Visit egg'
    )
  }
  if (k.life?.single) {
    const h = k.journey!.current
    if (t.roster.length === 1)
      add('nursery', 'Find a mate for ' + t.roster[0].profile.name + ' at the nursery.', 'Find a mate')
    if (!k.life.places[h].friend.every((id) => id >= 0))
      add('habitats', 'Guide a resident to a quiet corner and watch the meadow grow.', 'Explore')
    if (k.life.project.includes(h) && !k.life.places[h].exhibit)
      add('habitats', 'A restored shoreline is ready for its own underwater exhibit.', 'Plan an exhibit')
    if (k.returned)
      add('habitats', 'Read the Keeper log to see how the aquarium grew while you were away.', 'Keeper log')
  }
  if (k.journey && k.tier < lastTank) {
    if (k.canUpgrade) {
      dots.add('tanks')
      add('tanks', vessels[k.tier + 1].name + ' is ready! Pick up a bigger tank for your school.', 'Upgrade')
    } else if (k.full) {
      dots.add('tanks')
      add('tanks', 'Every space is taken. Let’s see how to get a bigger tank.', 'My tanks')
    } else if (!k.egg && t.roster.length === 2) {
      add(
        'tanks',
        'Hatch a baby for free or adopt a fish in the shop. Then save up for Fern Hollow.',
        'My tanks'
      )
    }
  }
  const lights = firstLights(t)
  const star = lights.findIndex((f, i) => !!f && !k.starGifts.includes(i))
  if (star >= 0) {
    dots.add('stars')
    add(
      String(star),
      lights[star]!.profile.name + ' lit up the ' + constellations[star][0] + '. There’s a gift for you!',
      'See stars',
      'star'
    )
  }
  if (readyPatches(k.patchwork)) {
    dots.add('requests')
    add('requests', 'One of your fish finished a request. Stitch a new quilt patch!', 'See patches')
  }
  const port = upcoming(k)
  if (port >= 0) {
    dots.add('atlas')
    add(
      'atlas',
      'A souvenir is waiting at ' + places[port].name + '. Pick a fish to collect it.',
      'Visit island'
    )
  }
  if (k.gifts.length) {
    dots.add('guests')
    add('guests', 'A visitor left a little something for you.', 'Guest book')
  }
  if (k.ready.length) {
    dots.add('progress')
    add('progress', 'You reached a keeper goal. Come pick up your reward!', 'See goals')
  }
  const welcome = !players(k.toys) && k.toys.selected !== 0
  if (welcome) add('0', 'I saved you a beach ball! Pick a fish to give it a nudge.', 'Play ball', 'water-toy')
  if (ribbonCount(t)) {
    dots.add('fair')
    add('fair', 'Someone in your school could win a ribbon today!', 'Reef show')
  }
  if (k.harvest) {
    dots.add('garden')
    add('garden', 'Your coral is glistening. Come gather a pearl!', 'Pick pearls')
  }
  if (!welcome) {
    const friend = t.fish.find((f) => {
      const n = favoriteToy(f.profile.genes)
      return k.toys.owned.includes(n) && !tried(k.toys, f, n)
    })
    if (friend) {
      const n = favoriteToy(friend.profile.genes)
      add(
        String(n),
        friend.profile.name + ' loves the ' + toys[n].name.toLowerCase() + '. Let’s play!',
        'See toy',
        'water-toy'
      )
    } else add('toys', 'Have you tried throwing a toy across the water?', 'Toy box')
  }
  if (!k.egg && k.newborn === null && !k.full && t.roster.some((f) => !k.eligible(f) && k.partner(f))) {
    add('nursery', 'Two of your fish could start a family. Take a peek at their traits.', 'Meet a pair')
  }
  const fish = t.roster.find((f) => f.profile.favorite) ?? t.fish[t.eco.day % t.fish.length]
  add(
    String(fish.id),
    'Say hello to ' + fish.profile.name + ' and find out which treats they love.',
    'Visit fish',
    'profile'
  )
  add('dreams', 'Sketch your dream fish. I can help you pick the parents.', 'Start sketch')
  add('party', 'There’s always time for cake. Who should we invite?', 'Fish party')
  add('!desk', 'Set up a quiet corner with your reef and a little cat.', 'Desk display')
  add('tunes', 'Every family has a tune. Listen for notes that your fish share.', 'Fish songs')
  add('field', 'Watch a fish up close to record a new discovery.', 'Field notes')
  add('meadow', 'Cross two sea plants and see what sprouts.', 'Sea garden')
  add('scrapbook', 'Save a scrapbook page for a favorite fish.', 'Scrapbook')
  return { ideas, dots }
}
