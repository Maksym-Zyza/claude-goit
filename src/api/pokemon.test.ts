import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchPokemonPage } from './pokemon'

function mockFetch(body: unknown, ok = true, status = 200) {
  const fn = vi.fn().mockResolvedValue({ ok, status, json: async () => body })
  vi.stubGlobal('fetch', fn)
  return fn
}

afterEach(() => vi.unstubAllGlobals())

describe('fetchPokemonPage', () => {
  it('maps results to id, name and artwork url', async () => {
    const fetchMock = mockFetch({
      next: 'https://pokeapi.co/api/v2/pokemon?offset=2&limit=2',
      results: [
        { name: 'bulbasaur', url: 'https://pokeapi.co/api/v2/pokemon/1/' },
        { name: 'pikachu', url: 'https://pokeapi.co/api/v2/pokemon/25/' },
      ],
    })
    const page = await fetchPokemonPage(0, 2)
    expect(fetchMock.mock.calls[0][0]).toBe('https://pokeapi.co/api/v2/pokemon?limit=2&offset=0')
    expect(page.hasMore).toBe(true)
    expect(page.items[1]).toEqual({
      id: 25,
      name: 'pikachu',
      imageUrl:
        'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/25.png',
    })
  })

  it('reports no more pages when next is null', async () => {
    mockFetch({ next: null, results: [] })
    expect((await fetchPokemonPage(1350, 24)).hasMore).toBe(false)
  })

  it('throws when the response is not ok', async () => {
    mockFetch({}, false, 500)
    await expect(fetchPokemonPage(0)).rejects.toThrow('500')
  })
})
