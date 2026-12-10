import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  fetchAllPokemon,
  fetchPokemonPage,
  PAGE_SIZE,
  type PokemonSummary,
} from './api/pokemon'
import { PokemonGrid } from './components/PokemonGrid'
import { PokemonModal } from './components/PokemonModal'
import { SearchBar } from './components/SearchBar'
import { ThemeToggle } from './components/ThemeToggle'
import { useDebouncedValue } from './hooks/useDebouncedValue'
import { filterPokemon } from './lib/filterPokemon'

export default function App() {
  const [items, setItems] = useState<PokemonSummary[]>([])
  const [hasMore, setHasMore] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<PokemonSummary | null>(null)
  const closeModal = useCallback(() => setSelected(null), [])
  const offset = useRef(0)
  const inFlight = useRef(false)

  const [query, setQuery] = useState('')
  const debouncedQuery = useDebouncedValue(query)
  const searchTerm = debouncedQuery.trim()
  const [allPokemon, setAllPokemon] = useState<PokemonSummary[] | null>(null)
  // The term whose full-list request failed. The error is shown only while the
  // current term is that term, so a new term never inherits an old error.
  const [failedTerm, setFailedTerm] = useState<string | null>(null)
  const latestTerm = useRef(searchTerm)
  useEffect(() => {
    latestTerm.current = searchTerm
  }, [searchTerm])

  const loadMore = useCallback(async () => {
    if (inFlight.current) return
    inFlight.current = true
    setLoading(true)
    setError(null)
    try {
      const page = await fetchPokemonPage(offset.current, PAGE_SIZE)
      offset.current += PAGE_SIZE
      setItems((prev) => [...prev, ...page.items])
      setHasMore(page.hasMore)
    } catch {
      setError('Не вдалося завантажити покемонів.')
    } finally {
      inFlight.current = false
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadMore()
  }, [loadMore])

  // Load the full name list once, the first time a search term is entered.
  // The effect depends on a boolean, not on the term, so typing more characters
  // does not abort the request. After a failure it waits until hasError turns
  // false (new term or retry button). Clearing the field aborts the request, so a
  // late rejection cannot record an error.
  const needsAll = searchTerm !== ''
  const hasError = needsAll && failedTerm === searchTerm
  useEffect(() => {
    if (!needsAll || allPokemon || hasError) return
    const controller = new AbortController()
    fetchAllPokemon(controller.signal)
      .then(setAllPokemon)
      .catch(() => {
        if (controller.signal.aborted) return
        setFailedTerm(latestTerm.current)
      })
    return () => controller.abort()
  }, [needsAll, allPokemon, hasError])

  // End of a search session (field cleared): forget the failure, so typing the
  // same term again retries. Done during render, not in an effect cleanup.
  if (!needsAll && failedTerm !== null) setFailedTerm(null)

  const searchLoading = needsAll && !allPokemon && !hasError
  const results = useMemo(
    () => (allPokemon ? filterPokemon(allPokemon, searchTerm) : []),
    [allPokemon, searchTerm],
  )

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <header className="border-b border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
        <div className="mx-auto max-w-7xl px-4 py-6">
          <div className="flex items-center justify-between gap-4">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Каталог покемонів</h1>
            <ThemeToggle />
          </div>
          <div className="mt-4 max-w-md">
            <SearchBar value={query} onChange={setQuery} />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">
        {needsAll ? (
          <>
            {searchLoading && <p role="status" className="text-center text-slate-500 dark:text-slate-400">Шукаємо…</p>}
            {hasError && (
              <div role="alert" className="text-center text-red-600 dark:text-red-400">
                <p>Не вдалося виконати пошук.</p>
                <button
                  type="button"
                  onClick={() => setFailedTerm(null)}
                  className="mt-2 rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700"
                >
                  Спробувати ще раз
                </button>
              </div>
            )}
            {allPokemon && results.length === 0 && (
              <p role="status" className="text-center text-slate-500 dark:text-slate-400">
                Нічого не знайдено за запитом «{searchTerm}»
              </p>
            )}
            <PokemonGrid items={results} onSelect={setSelected} />
          </>
        ) : (
          <>
            <PokemonGrid items={items} onSelect={setSelected} />
            {loading && (
              <p role="status" className="mt-6 text-center text-slate-500 dark:text-slate-400">
                Завантаження…
              </p>
            )}
            {error && (
              <div role="alert" className="mt-6 text-center text-red-600 dark:text-red-400">
                <p>{error}</p>
                <button
                  type="button"
                  onClick={() => void loadMore()}
                  className="mt-2 rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700"
                >
                  Спробувати ще раз
                </button>
              </div>
            )}
            {hasMore && !error && items.length > 0 && (
              <div className="mt-6 text-center">
                {/* Stays mounted and focusable while loading: a truly disabled button
                    loses keyboard focus in browsers. loadMore ignores repeat clicks. */}
                <button
                  type="button"
                  aria-disabled={loading}
                  aria-busy={loading}
                  onClick={() => void loadMore()}
                  className="rounded-lg bg-indigo-600 px-5 py-2 text-white hover:bg-indigo-700 aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
                >
                  Завантажити ще
                </button>
              </div>
            )}
          </>
        )}
      </main>
      {selected && <PokemonModal key={selected.id} pokemon={selected} onClose={closeModal} />}
    </div>
  )
}
