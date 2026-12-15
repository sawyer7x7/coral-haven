// This worker is compiled into the same offline HTML file. Its only
// inputs are the size, terrain index and visible construction flags.
import { renderTerrain, type TerrainPlan } from './terrain.ts'
globalThis.onmessage = ({ data }: MessageEvent<TerrainPlan>) => {
  const pixels = renderTerrain(data)
  globalThis.postMessage(pixels, { transfer: [pixels.data.buffer] })
}
