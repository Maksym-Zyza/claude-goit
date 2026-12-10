import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchAllPokemon, fetchPokemonDetails, fetchPokemonPage } from './pokemon'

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

describe('fetchAllPokemon', () => {
  it('requests the full list and drops alternative forms', async () => {
    const fetchMock = mockFetch({
      next: null,
      results: [
        { name: 'pikachu', url: 'https://pokeapi.co/api/v2/pokemon/25/' },
        { name: 'pikachu-rock-star', url: 'https://pokeapi.co/api/v2/pokemon/10080/' },
        { name: 'ursaluna-bloodmoon', url: 'https://pokeapi.co/api/v2/pokemon/10272/' },
      ],
    })
    const all = await fetchAllPokemon()
    expect(fetchMock.mock.calls[0][0]).toBe('https://pokeapi.co/api/v2/pokemon?limit=100000&offset=0')
    expect(all.map((x) => x.name)).toEqual(['pikachu'])
  })

  it('throws when the response is not ok', async () => {
    mockFetch({}, false, 503)
    await expect(fetchAllPokemon()).rejects.toThrow('503')
  })
})

describe('fetchPokemonPage alternate forms', () => {
  it('drops forms with ids of 10000 or more and reports no more pages', async () => {
    mockFetch({
      next: 'https://pokeapi.co/api/v2/pokemon?offset=1026&limit=2',
      results: [
        { name: 'last-species', url: 'https://pokeapi.co/api/v2/pokemon/1025/' },
        { name: 'pikachu-rock-star', url: 'https://pokeapi.co/api/v2/pokemon/10080/' },
      ],
    })
    const page = await fetchPokemonPage(1024, 2)
    expect(page.items.map((p) => p.id)).toEqual([1025])
    expect(page.hasMore).toBe(false)
  })
})

describe('fetchPokemonDetails', () => {
  it('maps units, names and the four base stats', async () => {
    const fetchMock = mockFetch({
      height: 4,
      weight: 60,
      types: [{ type: { name: 'electric' } }],
      abilities: [{ ability: { name: 'static' } }],
      stats: [
        { base_stat: 35, stat: { name: 'hp' } },
        { base_stat: 50, stat: { name: 'special-attack' } },
        { base_stat: 90, stat: { name: 'speed' } },
      ],
    })
    const details = await fetchPokemonDetails(25)
    expect(fetchMock.mock.calls[0][0]).toBe('https://pokeapi.co/api/v2/pokemon/25')
    expect(details).toEqual({
      types: ['electric'],
      heightM: 0.4,
      weightKg: 6,
      abilities: ['static'],
      stats: [
        { label: 'HP', value: 35 },
        { label: 'Speed', value: 90 },
      ],
    })
  })

  it('turns zero or missing values into null and empty lists', async () => {
    mockFetch({ height: 0, types: null })
    expect(await fetchPokemonDetails(1)).toEqual({
      types: [],
      heightM: null,
      weightKg: null,
      abilities: [],
      stats: [],
    })
  })

  it('throws when the response is not ok', async () => {
    mockFetch({}, false, 404)
    await expect(fetchPokemonDetails(1)).rejects.toThrow('404')
  })
})
