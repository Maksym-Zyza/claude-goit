import type { PokemonSummary } from '../api/pokemon'
import { PokemonCard } from './PokemonCard'

interface Props {
  items: PokemonSummary[]
  onSelect: (pokemon: PokemonSummary) => void
}

export function PokemonGrid({ items, onSelect }: Props) {
  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
      {items.map((pokemon) => (
        <PokemonCard key={pokemon.id} pokemon={pokemon} onSelect={onSelect} />
      ))}
    </ul>
  )
}
