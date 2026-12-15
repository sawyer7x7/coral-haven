import { constellations, constellation } from './constellations.ts'
import { recipes, favoriteDish } from './tea.ts'
import { species } from './species.ts'
import { themes } from './ribbons.ts'
import { likes, options } from './genetics.ts'
import { spotNames } from './comfort.ts'
import type { Tank } from './tank.ts'
import type { Tour } from './camera.ts'

export type TitleCard = { name: string; species: string; detail: string; pin?: number; held: boolean }
export function subtitle(t: Tank, route: Tour | null): TitleCard | null {
  const settings = t.eco.prefs.captions
  if (!route || settings === 'Off' || route.exit !== null || !route.fish.swimming) return null
  const seconds = t.time - route.start
  if (!route.held && (seconds < 4.6 || seconds > 22.1)) return null
  const fish = route.fish,
    p = fish.profile
  const win = t.keeper.awards.find((w) => w.fish === fish.id && (p.ribbon === undefined || w.show === p.ribbon))
  const name = p.name
  const card: TitleCard = {
    name,
    species: species[fish.kind].name + ' · Gen ' + p.generation,
    detail: '',
    held: route.held
  }
  if (settings === 'Names') return card
  // The first line introduces this fish. The second uses something real
  // from the family album, its habits or the history of the reef.
  const family = p.parents?.map((i) => t.roster[i].profile.name)
  const friend = p.buddy === undefined ? null : t.roster[p.buddy].profile.name
  const traits = p.genes
  const now = route.held ? Math.floor(seconds / 10) % 2 : Number(seconds >= 13.2)
  const sky = constellations[constellation(traits.glow)]
  if (sky && now === 1 && t.eco.night > 0.35) {
    card.detail = sky[0] + ' · ' + options.glow[traits.glow[0]] + ' + ' + options.glow[traits.glow[1]]
  } else if (win && now === 0) {
    card.pin = win.show
    card.detail = 'Won the ' + themes[win.show].name + ' ribbon on day ' + win.day + '.'
  } else if (family && (!now || win)) {
    card.detail =
      (p.origin === 'Hatched' ? 'Hatched here on day ' + p.born : 'Reef family') +
      ' · Parents ' +
      family.join(' and ')
  } else if (!now) {
    card.detail = likes[traits.nature[0]]
  } else {
    const optionsList: string[] = []
    if (friend) optionsList.push('Swim buddy · ' + friend)
    if (p.spot !== undefined) optionsList.push('Favorite spot · ' + spotNames[p.spot])
    if (traits.glow[0])
      optionsList.push(
        options.glow[traits.glow[0]] + (p.mutation ? ' glow · New mutation' : ' glow · Inherited')
      )
    if (p.bond === 20) optionsList.push('Five hearts and a letter in the album.')
    optionsList.push('Favorite treat · ' + recipes[favoriteDish(traits)].name)
    optionsList.push(species[fish.kind].fact)
    card.detail = optionsList[route.round % optionsList.length]
  }
  return card
}
