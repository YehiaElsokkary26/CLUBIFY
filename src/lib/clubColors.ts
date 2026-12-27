/**
 * The colour behind each club's logo on cards and covers, taken from the logo
 * itself. Each pair is a bright top and a deeper bottom, so white text stays
 * readable. Clubs that aren't listed fall back to a colour for their category.
 */
type Pair = [string, string]

const BY_CLUB: Record<string, Pair> = {
  athar:      ['#F58220', '#AD4B06'], // orange
  ayb:        ['#D01224', '#7A0A12'], // red
  cura:       ['#4B2BEE', '#2B2A8C'], // indigo, the blend in its logo
  ieee:       ['#1158C7', '#0A357F'], // IEEE blue
  innovators: ['#6E7178', '#26272B'], // silver
  insider:    ['#EF7418', '#3C0C84'], // orange into purple
  inspire:    ['#8A6D00', '#0E0E0E'], // black with the gold of its star
  mun:        ['#1B3A7A', '#0C1F4D'], // navy
  revive:     ['#00855C', '#0E0E0E'], // black with the mint of its leaves
  tedx:       ['#E4002B', '#8F0018'], // TEDx red
  vgs:        ['#17899B', '#0A3F48'], // teal
}

const BY_CATEGORY: Record<string, Pair> = {
  Technology: ['#4B2BEE', '#2B2A8C'],
  Business:   ['#1F6FA3', '#123B5C'],
  Arts:       ['#B23A78', '#6B1F4A'],
  Sports:     ['#1E8A5F', '#0F4D3A'],
  Academic:   ['#6A4FFF', '#3D2A70'],
  Media:      ['#A2551C', '#4A2A10'],
  Community:  ['#24918A', '#15524F'],
}

export function clubGradient(club: { slug: string; category: string }): string {
  const [top, bottom] = BY_CLUB[club.slug] ?? BY_CATEGORY[club.category] ?? BY_CATEGORY.Technology
  return `linear-gradient(160deg, ${top} 0%, ${bottom} 100%)`
}
