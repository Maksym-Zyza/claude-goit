import { describe, expect, it } from 'vitest'
import type { PokemonSummary } from '../api/pokemon'
import { filterPokemon } from './filterPokemon'

const p = (id: number, name: string): PokemonSummary => ({ id, name, imageUrl: '' })
const all = [
  p(4, 'charmander'),
  p(5, 'charmeleon'),
  p(6, 'charizard'),
  p(25, 'pikachu'),
  p(29, 'nidoran-f'),
  p(83, 'farfetchd'),
  p(122, 'mr-mime'),
  p(250, 'ho-oh'),
  p(474, 'porygon-z'),
  p(772, 'type-null'),
  p(32, 'nidoran-m'),
]

describe('filterPokemon', () => {
  it('matches a substring of the name', () => {
    expect(filterPokemon(all, 'char').map((x) => x.name)).toEqual([
      'charmander',
      'charmeleon',
      'charizard',
    ])
  })
  it('ignores case and surrounding spaces', () => {
    expect(filterPokemon(all, '  PIKA ').map((x) => x.id)).toEqual([25])
  })
  it('returns nothing for an empty or blank query', () => {
    expect(filterPokemon(all, '')).toEqual([])
    expect(filterPokemon(all, '   ')).toEqual([])
  })
  it('returns nothing when there is no match', () => {
    expect(filterPokemon(all, 'zzz')).toEqual([])
  })
  it('matches names with hyphens when the query uses spaces, dots or symbols', () => {
    expect(filterPokemon(all, 'mr mime').map((x) => x.id)).toEqual([122])
    expect(filterPokemon(all, 'Mr. Mime').map((x) => x.id)).toEqual([122])
    expect(filterPokemon(all, 'Nidoran♀').map((x) => x.id)).toEqual([29])
    expect(filterPokemon(all, "farfetch'd").map((x) => x.id)).toEqual([83])
  })
  it('returns nothing for a query made only of punctuation', () => {
    expect(filterPokemon(all, ' .- ')).toEqual([])
  })
  it('finds names with a separator when the query has none', () => {
    expect(filterPokemon(all, 'mrmime').map((x) => x.id)).toEqual([122])
    expect(filterPokemon(all, 'hooh').map((x) => x.id)).toEqual([250])
    expect(filterPokemon(all, 'porygonz').map((x) => x.id)).toEqual([474])
    expect(filterPokemon(all, 'typenull').map((x) => x.id)).toEqual([772])
  })
  it('does not match across the separator in the middle of a name', () => {
    expect(filterPokemon(all, 'rmi')).toEqual([])
  })
  it('returns nothing for a lone gender symbol', () => {
    expect(filterPokemon(all, '♀')).toEqual([])
    expect(filterPokemon(all, ' ♂ ')).toEqual([])
  })
  it('maps a gender symbol after a name, with or without a space', () => {
    expect(filterPokemon(all, 'nidoran ♀').map((x) => x.id)).toEqual([29])
    expect(filterPokemon(all, 'Nidoran♂').map((x) => x.id)).toEqual([32])
  })
})
