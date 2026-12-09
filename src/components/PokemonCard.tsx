import type { PokemonSummary } from '../api/pokemon'

function capitalize(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1)
}

export function PokemonCard({ pokemon }: { pokemon: PokemonSummary }) {
  const name = capitalize(pokemon.name)
  return (
    <li className="flex flex-col items-center rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md">
      <img
        src={pokemon.imageUrl}
        alt={name}
        width={192}
        height={192}
        loading="lazy"
        className="aspect-square w-full max-w-48 object-contain"
      />
      <span className="mt-2 text-sm text-slate-500">
        #{String(pokemon.id).padStart(3, '0')}
      </span>
      <h2 className="text-lg font-semibold text-slate-900">{name}</h2>
    </li>
  )
}
