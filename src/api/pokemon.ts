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
  return { items: data.results.map(toSummary), hasMore: data.next !== null }
}

// Alternative forms (e.g. "pikachu-rock-star") have ids above this value and
// often have no official artwork, so they are left out of the full list.
const MAX_SPECIES_ID = 10000

export async function fetchAllPokemon(signal?: AbortSignal): Promise<PokemonSummary[]> {
  const data = await fetchList('limit=100000&offset=0', signal)
  return data.results.map(toSummary).filter((p) => p.id < MAX_SPECIES_ID)
}
