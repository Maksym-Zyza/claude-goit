import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchPokemonPage, PAGE_SIZE, type PokemonSummary } from './api/pokemon'
import { PokemonGrid } from './components/PokemonGrid'

export default function App() {
  const [items, setItems] = useState<PokemonSummary[]>([])
  const [hasMore, setHasMore] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const offset = useRef(0)
  const inFlight = useRef(false)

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

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6">
          <h1 className="text-2xl font-bold text-slate-900">Каталог покемонів</h1>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">
        <PokemonGrid items={items} />
        {loading && <p className="mt-6 text-center text-slate-500">Завантаження…</p>}
        {error && (
          <div role="alert" className="mt-6 text-center text-red-600">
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
        {hasMore && !loading && !error && items.length > 0 && (
          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={() => void loadMore()}
              className="rounded-lg bg-indigo-600 px-5 py-2 text-white hover:bg-indigo-700"
            >
              Завантажити ще
            </button>
          </div>
        )}
      </main>
    </div>
  )
}
