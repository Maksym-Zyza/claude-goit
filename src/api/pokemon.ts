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

export async function fetchPokemonPage(
  offset: number,
  limit: number = PAGE_SIZE,
  signal?: AbortSignal,
): Promise<PokemonPage> {
  const res = await fetch(`${API_URL}?limit=${limit}&offset=${offset}`, { signal })
  if (!res.ok) throw new Error(`PokeAPI responded with ${res.status}`)
  const data = (await res.json()) as PokemonListResponse
  return {
    items: data.results.map(({ name, url }) => {
      const id = idFromUrl(url)
      return { id, name, imageUrl: `${ARTWORK_URL}/${id}.png` }
    }),
    hasMore: data.next !== null,
  }
}
