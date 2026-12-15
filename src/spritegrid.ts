// Fill four columns at a time. A second bank keeps existing sprite IDs
// and the texture height within the 2048-pixel WebGL 2 minimum.
export const atlasRows = 64
export const atlasPage = atlasRows * 4
export const atlasWidth = 256
export const cellX = (n: number) => 32 * ((n % 4) + 4 * Math.floor(n / atlasPage))
export const cellY = (n: number) => 32 * Math.floor((n % atlasPage) / 4)
