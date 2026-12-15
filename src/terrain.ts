import { meetWater } from './waterline.ts'
import { Coastline, artHeight } from './coastline.ts'
import { RiverBed } from './riverbed.ts'

// Only the solid background is shared. The fish, lights, plants, visitors
// and ripples have their own clocks on top of it.
export type Shore = Pick<
  Coastline,
  'w' | 'home' | 'sunset' | 'built' | 'pierSide' | 'building' | 'basePoint' | 'falls'
>
export type TerrainPlan = readonly [
  width: number,
  id: number,
  built: boolean,
  empty: boolean,
  exhibit: boolean,
  still: boolean
]
export function renderTerrain(plan: TerrainPlan) {
  const [width, id, built, empty, exhibit, still] = plan
  const tile = new RiverBed(width, id, empty, exhibit)
  const sky = new Coastline(width, id, built, still)
  meetWater(tile, sky)
  const { w, home, sunset, pierSide, building, basePoint, falls } = sky
  const shore: Shore = { w, home, sunset, built, pierSide, building, basePoint, falls }
  return { plan, shore, data: tile.rgba(), height: artHeight }
}
export type Landscape = ReturnType<typeof renderTerrain>
