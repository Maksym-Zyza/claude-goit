import type { PokemonSummary } from '../api/pokemon'

// PokeAPI names are slugs: "mr-mime", "nidoran-f", "farfetchd". Normalise both the
// name and the query the same way so "Mr. Mime" and "Nidoran♀" still match.
// A gender symbol is mapped to the slug suffix only after a name; alone it stays
// as it is and matches nothing.
function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/(?<=[\p{L}\p{N}])\s*♀/gu, ' f')
    .replace(/(?<=[\p{L}\p{N}])\s*♂/gu, ' m')
    .replace(/[.'’]/g, '')
    .replace(/[\s-]+/g, ' ')
    .trim()
}

const withoutSpaces = (text: string) => text.replaceAll(' ', '')

export function filterPokemon(all: PokemonSummary[], query: string): PokemonSummary[] {
  const needle = normalize(query)
  if (needle === '') return []
  const compactNeedle = withoutSpaces(needle)
  return all.filter((p) => {
    const name = normalize(p.name)
    // The second check lets "mrmime", "hooh" or "porygonz" find names written
    // with a separator. It is a prefix check to keep stray matches out ("rm").
    return name.includes(needle) || withoutSpaces(name).startsWith(compactNeedle)
  })
}
