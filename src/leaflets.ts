import { decorSprites, vendor, motif } from './keepsakes.ts'
import { dishes } from './tea.ts'
import { glowArt } from './auras.ts'
import { guestTiles, guestSprite } from './guests.ts'
import { sprig } from './workshop.ts'
import { art } from './art.ts'
export function iconsForBook(i: number) {
  switch (i) {
    case 1:
      return dishes[4].svg('sticker') + motif('heart')
    case 2:
      return vendor.svg('sticker') + motif('shell')
    case 3:
      return decorSprites[0][0].svg('sticker') + art('sun')
    case 4:
      return motif('egg') + motif('heart')
    case 5:
      return glowArt[5].svg('sticker') + motif('spark')
    case 6:
      return sprig(0, 0).svg('sticker') + motif('pearl')
    case 7:
      return guestTiles[guestSprite(2, 0)].svg('sticker') + motif('post')
    case 8:
      return decorSprites[5][1].svg('sticker') + motif('notes')
    default:
      return ''
  }
}
