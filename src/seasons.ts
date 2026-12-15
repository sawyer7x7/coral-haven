// A season is two aquarium days, so a whole year fits in one lunar month.
// Local modes use calendar months and never need location access.
export const seasons = ['Spring', 'Summer', 'Autumn', 'Winter'] as const
export const calendars = ['Reef', 'North', 'South', ...seasons] as const
export type Calendar = (typeof calendars)[number]
export function seasonAt(mode: Calendar, day: number, month?: number) {
  if (mode === 'Reef') return Math.floor((day - 1) / 2) % 4
  if (mode === 'North' || mode === 'South') {
    return (Math.floor(((month ?? new Date().getMonth()) + 1) / 3) + (mode === 'North' ? 3 : 1)) % 4
  }
  return seasons.indexOf(mode)
}
export const mill = 9
// One purchase, one decoration layout, four different paintings.
export const seasonMap = (id: number, season: number) => (id === mill ? mill + season : id)
