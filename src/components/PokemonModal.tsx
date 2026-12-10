import { useEffect, useRef, useState } from 'react'
import { fetchPokemonDetails, type PokemonDetails, type PokemonSummary } from '../api/pokemon'
import { capitalize, formatDecimal, humanize } from '../lib/format'

interface Result {
  key: string
  details: PokemonDetails | null
}

const MAX_STAT = 255

export function PokemonModal({ pokemon, onClose }: { pokemon: PokemonSummary; onClose: () => void }) {
  const overlayRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  // True when the current mouse press began on the backdrop itself. A press that
  // starts inside the panel (text selection) must not close the dialog.
  const pressedBackdrop = useRef(false)
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<Result | null>(null)
  const key = `${pokemon.id}:${attempt}`
  const current = result?.key === key ? result : null
  const name = capitalize(pokemon.name)

  useEffect(() => {
    const controller = new AbortController()
    fetchPokemonDetails(pokemon.id, controller.signal)
      .then((details) => {
        if (!controller.signal.aborted) setResult({ key, details })
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ key, details: null })
      })
    return () => controller.abort()
  }, [pokemon.id, key])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  // Move focus into the dialog, make the rest of the page inert (no Tab or click
  // reaches it), stop the page behind from scrolling, and undo all of it on
  // close. Focus goes back to the card, or to the search field if the card is gone.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    const overlay = overlayRef.current
    const inerted = Array.from(overlay?.parentElement?.children ?? []).filter(
      (el) => el !== overlay && !el.hasAttribute('inert'),
    )
    inerted.forEach((el) => el.setAttribute('inert', ''))
    document.body.style.overflow = 'hidden'
    panelRef.current?.focus()
    return () => {
      inerted.forEach((el) => el.removeAttribute('inert'))
      document.body.style.overflow = overflow
      if (previous?.isConnected) previous.focus()
      else document.querySelector<HTMLElement>('input')?.focus()
    }
  }, [])

  const details = current?.details ?? null
  const hasDetails =
    !!details &&
    (details.types.length > 0 ||
      details.heightM !== null ||
      details.weightKg !== null ||
      details.abilities.length > 0 ||
      details.stats.length > 0)

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onMouseDown={(e) => {
        pressedBackdrop.current = e.target === e.currentTarget
      }}
      onClick={(e) => {
        if (pressedBackdrop.current && e.target === e.currentTarget) onClose()
        pressedBackdrop.current = false
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pokemon-modal-title"
        tabIndex={-1}
        className="relative max-h-full w-full max-w-md overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl outline-none dark:border-slate-700 dark:bg-slate-900"
      >
        <button
          type="button"
          aria-label="Закрити"
          onClick={onClose}
          className="absolute right-3 top-3 rounded-lg px-2 py-1 text-xl leading-none text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          ×
        </button>
        <div className="flex flex-col items-center">
          <img
            src={pokemon.imageUrl}
            alt={name}
            width={256}
            height={256}
            className="aspect-square w-full max-w-64 object-contain"
          />
          <span className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            #{String(pokemon.id).padStart(3, '0')}
          </span>
          <h2 id="pokemon-modal-title" className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {name}
          </h2>
        </div>

        {!current && (
          <p role="status" className="mt-4 text-center text-slate-500 dark:text-slate-400">
            Завантаження…
          </p>
        )}

        {current && !details && (
          <div role="alert" className="mt-4 text-center text-red-600 dark:text-red-400">
            <p>Не вдалося завантажити деталі.</p>
            <button
              type="button"
              onClick={() => setAttempt((a) => a + 1)}
              className="mt-2 rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700"
            >
              Спробувати ще раз
            </button>
          </div>
        )}

        {details && !hasDetails && (
          <p className="mt-4 text-center text-slate-500 dark:text-slate-400">Додаткових даних немає.</p>
        )}

        {details && hasDetails && (
          <div className="mt-4 space-y-4 text-slate-900 dark:text-slate-100">
            {details.types.length > 0 && (
              <section>
                <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400">Типи</h3>
                <ul className="mt-1 flex flex-wrap gap-2">
                  {details.types.map((type) => (
                    <li
                      key={type}
                      className="rounded-full bg-indigo-100 px-3 py-1 text-sm text-indigo-800 dark:bg-indigo-900 dark:text-indigo-100"
                    >
                      {humanize(type)}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {(details.heightM !== null || details.weightKg !== null) && (
              <dl className="grid grid-cols-2 gap-4">
                {details.heightM !== null && (
                  <div>
                    <dt className="text-sm font-semibold text-slate-500 dark:text-slate-400">Зріст</dt>
                    <dd>{formatDecimal(details.heightM)} м</dd>
                  </div>
                )}
                {details.weightKg !== null && (
                  <div>
                    <dt className="text-sm font-semibold text-slate-500 dark:text-slate-400">Вага</dt>
                    <dd>{formatDecimal(details.weightKg)} кг</dd>
                  </div>
                )}
              </dl>
            )}

            {details.abilities.length > 0 && (
              <section>
                <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400">Здібності</h3>
                <ul className="mt-1 flex flex-wrap gap-2">
                  {details.abilities.map((ability) => (
                    <li
                      key={ability}
                      className="rounded-full bg-slate-100 px-3 py-1 text-sm dark:bg-slate-800"
                    >
                      {humanize(ability)}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {details.stats.length > 0 && (
              <section>
                <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400">Характеристики</h3>
                <ul className="mt-1 space-y-2">
                  {details.stats.map((stat) => (
                    <li key={stat.label} className="flex items-center gap-3 text-sm">
                      <span className="w-16 shrink-0">{stat.label}</span>
                      <span className="w-8 shrink-0 text-right tabular-nums">{stat.value}</span>
                      <span
                        aria-hidden="true"
                        className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
                      >
                        <span
                          className="block h-full rounded-full bg-indigo-600 dark:bg-indigo-400"
                          style={{ width: `${Math.min(100, (stat.value / MAX_STAT) * 100)}%` }}
                        />
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
