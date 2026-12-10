export const PAGE_SIZE = 24

const API_URL = 'https://pokeapi.co/api/v2/pokemon'
const ARTWORK_URL =
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork'

export interface PokemonSummary {
  id: number
  name: string
  imageUrl: string
}

export interface PokemonPage {
  items: PokemonSummary[]
  hasMore: boolean
}

interface PokemonListResponse {
  next: string | null
  results: { name: string; url: string }[]
}

function idFromUrl(url: string): number {
  const match = /\/pokemon\/(\d+)\/?$/.exec(url)
  if (!match) throw new Error(`Unexpected Pokémon URL: ${url}`)
  return Number(match[1])
}

function toSummary({ name, url }: { name: string; url: string }): PokemonSummary {
  const id = idFromUrl(url)
  return { id, name, imageUrl: `${ARTWORK_URL}/${id}.png` }
}

// Alternative forms (e.g. "pikachu-rock-star") have ids above this value and
// often have no official artwork, so they are left out of the catalog and search.
const MAX_SPECIES_ID = 10000

async function fetchList(query: string, signal?: AbortSignal): Promise<PokemonListResponse> {
  const res = await fetch(`${API_URL}?${query}`, { signal })
  if (!res.ok) throw new Error(`PokeAPI responded with ${res.status}`)
  return (await res.json()) as PokemonListResponse
}

export async function fetchPokemonPage(
  offset: number,
  limit: number = PAGE_SIZE,
  signal?: AbortSignal,
): Promise<PokemonPage> {
  const data = await fetchList(`limit=${limit}&offset=${offset}`, signal)
  const all = data.results.map(toSummary)
  const items = all.filter((p) => p.id < MAX_SPECIES_ID)
  // Forms come after all species in the API order, so a filtered entry means
  // the real catalog has ended even if the API still reports a next page.
  return { items, hasMore: data.next !== null && items.length === all.length }
}

export interface PokemonStat {
  label: string
  value: number
}

export interface PokemonDetails {
  types: string[]
  heightM: number | null
  weightKg: number | null
  abilities: string[]
  stats: PokemonStat[]
}

interface PokemonDetailsResponse {
  height?: number | null
  weight?: number | null
  types?: ({ type?: { name?: string } } | null)[]
  abilities?: ({ ability?: { name?: string } } | null)[]
  stats?: ({ base_stat?: number | null; stat?: { name?: string } } | null)[]
}

const STAT_LABELS: Record<string, string> = {
  hp: 'HP',
  attack: 'Attack',
  defense: 'Defense',
  speed: 'Speed',
}

function names<T>(list: (T | null)[] | undefined, pick: (item: T) => string | undefined): string[] {
  if (!Array.isArray(list)) return []
  return list.map((item) => (item ? pick(item) : undefined)).filter((n): n is string => !!n)
}

// PokeAPI stores height in decimetres and weight in hectograms. Zero or a
// missing value means "unknown", so it becomes null and the UI hides the field.
function scaled(value: number | null | undefined): number | null {
  return typeof value === 'number' && value > 0 ? value / 10 : null
}

export async function fetchPokemonDetails(id: number, signal?: AbortSignal): Promise<PokemonDetails> {
  const res = await fetch(`${API_URL}/${id}`, { signal })
  if (!res.ok) throw new Error(`PokeAPI responded with ${res.status}`)
  const data = (await res.json()) as PokemonDetailsResponse
  const stats: PokemonStat[] = []
  for (const entry of Array.isArray(data.stats) ? data.stats : []) {
    const label = entry?.stat?.name ? STAT_LABELS[entry.stat.name] : undefined
    if (label && typeof entry?.base_stat === 'number') stats.push({ label, value: entry.base_stat })
  }
  return {
    types: names(data.types, (t) => t.type?.name),
    heightM: scaled(data.height),
    weightKg: scaled(data.weight),
    abilities: names(data.abilities, (a) => a.ability?.name),
    stats,
  }
}

export async function fetchAllPokemon(signal?: AbortSignal): Promise<PokemonSummary[]> {
  const data = await fetchList('limit=100000&offset=0', signal)
  return data.results.map(toSummary).filter((p) => p.id < MAX_SPECIES_ID)
}
