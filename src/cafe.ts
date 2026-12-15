import { flavorArt, flavors, dishes, favoriteDish, recipeFor, recipes } from './tea.ts'
import { nameOf, btn, pushed, portrait } from './cards.ts'
import { supplyTiles, motif } from './keepsakes.ts'
import type { Fish } from './tank.ts'
import { bondMax } from './keeper.ts'
import type { Keeper } from './keeper.ts'

export function cafe(k: Keeper, f: Fish, mix: number[]) {
  const favorite = favoriteDish(f.profile.genes)
  const index = recipeFor(mix)
  const dish = recipes[index],
    chosen = !!dish,
    best = favorite === index,
    discovered = k.recipes.includes(index)
  const full = f.profile.bond === bondMax
  const stock = k.stock.bites
  const ingredients = flavors
    .map((item, i) =>
      btn(
        'flavor',
        flavorArt[i].svg('flavor-art') + item,
        i,
        'game-btn ingredient',
        false,
        pushed(mix.includes(i))
      )
    )
    .join('')
  const cards = recipes
    .map((d, i) => {
      const known = k.recipes.includes(i),
        hint = d.mix.map((id) => flavors[id]).join(' + ')
      return btn(
        'make',
        `${dishes[i].svg('sample-dish')}<span>${d.name}</span>
      ${known ? motif('tick') : i === favorite ? motif('heart') : ''}`,
        i,
        'game-btn recipe',
        false,
        `${pushed(i === index)} title="${hint}" aria-label="${d.name} · ${hint}${known ? ' · Served' : ''}${i === favorite ? ' · Favorite' : ''}"`
      )
    })
    .join('')
  const title = chosen ? dish.name : mix.length ? 'One more flavor' : 'Pick two flavors'
  const hint = chosen
    ? full
      ? discovered
        ? 'Best friends already'
        : 'New recipe · +5 shells'
      : best
        ? 'Favorite · 2 hearts'
        : '1 friendship heart'
    : mix.length
      ? flavors[mix[0]] + ' + …'
      : 'Or choose a recipe'
  const action = !stock
    ? btn('restock', 'Get bites', 'bites', 'game-btn gold')
    : btn('serve', 'Serve', index, 'game-btn mint', !chosen || (full && discovered))
  return `<div class="baker">
    ${portrait(f)}
    <div><h3>${nameOf(f)}</h3><p>Loves ${recipes[favorite].name.toLowerCase()}</p></div>
    ${btn('make', motif('heart') + 'Mix favorite', favorite, 'game-btn pink')}
  </div>
  <div class="pantry">${ingredients}</div>
  <div class="counter">
    ${chosen ? dishes[index].svg('hero-dish') : supplyTiles[0].svg('hero-dish bag')}
    <div role="status" aria-live="polite"><h3>${title}</h3><p>${hint}</p></div>
    ${action}
  </div>
  <div class="cookbook"><span>Recipes served · ${k.recipes.length} / ${recipes.length}</span><span>${supplyTiles[0].svg('charm')}${stock} ${stock === 1 ? 'bite' : 'bites'}</span></div>
  <div class="recipe-row">${cards}</div>
  <div class="plating"><p>Each serving uses 1 berry bite. Earn 5 shells for each new recipe.</p>
    ${stock ? btn('bites', 'Serve plain', '', 'game-btn', full) : btn('restock', 'Refill', 'bites', 'game-btn gold')}
  </div>`
}
