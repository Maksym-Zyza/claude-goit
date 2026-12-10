import type { PokemonSummary } from '../api/pokemon'
import { capitalize } from '../lib/format'

interface Props {
  pokemon: PokemonSummary
  onSelect: (pokemon: PokemonSummary) => void
}

export function PokemonCard({ pokemon, onSelect }: Props) {
  const name = capitalize(pokemon.name)
  return (
    <li className="relative flex flex-col items-center rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900 shadow-sm transition hover:shadow-md focus-within:ring-2 focus-within:ring-indigo-500">
      <img
        src={pokemon.imageUrl}
        alt={name}
        width={192}
        height={192}
        loading="lazy"
        className="aspect-square w-full max-w-48 object-contain"
      />
      <span className="mt-2 text-sm text-slate-500 dark:text-slate-400">
        #{String(pokemon.id).padStart(3, '0')}
      </span>
      <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
        {/* The ::after layer stretches the button over the whole card. */}
        <button
          type="button"
          onClick={() => onSelect(pokemon)}
          className="cursor-pointer outline-none after:absolute after:inset-0 after:content-['']"
        >
          {name}
        </button>
      </h2>
    </li>
  )
}
