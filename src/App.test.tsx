import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'

const entry = (id: number, name: string) => ({
  name,
  url: `https://pokeapi.co/api/v2/pokemon/${id}/`,
})
const FIRST_PAGE = [entry(1, 'bulbasaur'), entry(2, 'ivysaur')]
const FULL = [entry(4, 'charmander'), entry(6, 'charizard'), entry(25, 'pikachu')]

let failFull = false
let failPage = false
let fullCalls = 0

function installFetch() {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (url.includes('limit=100000')) {
        fullCalls++
        if (failFull) return { ok: false, status: 500, json: async () => ({}) }
        return { ok: true, status: 200, json: async () => ({ next: null, results: FULL }) }
      }
      if (/\/pokemon\/\d+$/.test(url)) {
        return { ok: true, status: 200, json: async () => ({ height: 7, weight: 69, types: [{ type: { name: 'grass' } }] }) }
      }
      if (failPage) return { ok: false, status: 500, json: async () => ({}) }
      return { ok: true, status: 200, json: async () => ({ next: 'x', results: FIRST_PAGE }) }
    }),
  )
}

async function flush() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(350)
  })
}

async function type(value: string) {
  fireEvent.change(screen.getByLabelText(/Пошук покемона/), { target: { value } })
  await flush()
}

beforeEach(() => {
  vi.useFakeTimers()
  failFull = false
  failPage = false
  fullCalls = 0
  installFetch()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('App search', () => {
  it('shows matches for the typed name, then the catalog again when cleared', async () => {
    render(<App />)
    await flush()
    expect(screen.getByText('Bulbasaur')).toBeInTheDocument()

    await type('char')
    expect(screen.getByText('Charmander')).toBeInTheDocument()
    expect(screen.getByText('Charizard')).toBeInTheDocument()
    expect(screen.queryByText('Pikachu')).not.toBeInTheDocument()
    expect(screen.queryByText('Bulbasaur')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Завантажити ще' })).not.toBeInTheDocument()

    await type('')
    expect(screen.getByText('Bulbasaur')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Завантажити ще' })).toBeInTheDocument()
  })

  it('loads the full list only once', async () => {
    render(<App />)
    await flush()
    await type('pika')
    await type('char')
    await type('')
    await type('pika')
    expect(fullCalls).toBe(1)
  })

  it('shows a message when nothing matches', async () => {
    render(<App />)
    await flush()
    await type('zzz')
    expect(screen.getByRole('status')).toHaveTextContent('Нічого не знайдено за запитом «zzz»')
  })

  it('shows an error and retries when the full list fails to load', async () => {
    failFull = true
    render(<App />)
    await flush()
    await type('pika')
    expect(screen.getByRole('alert')).toHaveTextContent('Не вдалося виконати пошук.')

    failFull = false
    fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))
    await flush()
    expect(screen.getByText('Pikachu')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('retries the full list when a new term is typed after a failure', async () => {
    failFull = true
    render(<App />)
    await flush()
    await type('pika')
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(fullCalls).toBe(1)

    failFull = false
    await type('char')
    expect(fullCalls).toBe(2)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByText('Charizard')).toBeInTheDocument()
  })

  it('keeps the error until the debounce ends, without flashing the loading text', async () => {
    failFull = true
    render(<App />)
    await flush()
    await type('pika')
    expect(screen.getByRole('alert')).toBeInTheDocument()

    // Clear the field but do not let the debounce fire yet.
    fireEvent.change(screen.getByLabelText(/Пошук покемона/), { target: { value: '' } })
    expect(screen.queryByText('Шукаємо…')).not.toBeInTheDocument()

    await flush()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByText('Шукаємо…')).not.toBeInTheDocument()
  })

  it('retries when the same term is typed again after clearing a failed search', async () => {
    failFull = true
    render(<App />)
    await flush()
    await type('pika')
    expect(screen.getByRole('alert')).toBeInTheDocument()
    await type('')

    failFull = false
    await type('pika')
    expect(fullCalls).toBe(2)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByText('Pikachu')).toBeInTheDocument()
  })

  it('brings back the catalog error and its retry after a search is cleared', async () => {
    failPage = true
    render(<App />)
    await flush()
    expect(screen.getByRole('alert')).toHaveTextContent('Не вдалося завантажити покемонів.')

    await type('pika')
    expect(screen.getByText('Pikachu')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    await type('')
    expect(screen.getByRole('alert')).toHaveTextContent('Не вдалося завантажити покемонів.')

    failPage = false
    fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))
    await flush()
    expect(screen.getByText('Bulbasaur')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

describe('App catalog', () => {
  const SECOND_PAGE = [entry(3, 'venusaur')]

  function stubPages(handler: (offset: number) => unknown) {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => handler(Number(new URL(url).searchParams.get('offset')))),
    )
  }
  const ok = (results: unknown[], next: string | null) => ({
    ok: true,
    status: 200,
    json: async () => ({ next, results }),
  })
  const fail = { ok: false, status: 500, json: async () => ({}) }

  it('shows the loading text, then the first cards', async () => {
    let release!: () => void
    stubPages(
      () =>
        new Promise((resolve) => {
          release = () => resolve(ok(FIRST_PAGE, 'x'))
        }),
    )
    render(<App />)
    expect(screen.getByText('Завантаження…')).toBeInTheDocument()
    expect(screen.queryByText('Bulbasaur')).not.toBeInTheDocument()

    await act(async () => release())
    expect(screen.queryByText('Завантаження…')).not.toBeInTheDocument()
    expect(screen.getByText('Bulbasaur')).toBeInTheDocument()
    expect(screen.getByText('Ivysaur')).toBeInTheDocument()
  })

  it('shows an error with a retry button when the first page fails, and recovers', async () => {
    let failing = true
    stubPages(() => (failing ? fail : ok(FIRST_PAGE, 'x')))
    render(<App />)
    await flush()
    expect(screen.getByRole('alert')).toHaveTextContent('Не вдалося завантажити покемонів.')
    expect(screen.queryByText('Bulbasaur')).not.toBeInTheDocument()

    failing = false
    fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))
    await flush()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByText('Bulbasaur')).toBeInTheDocument()
  })

  it('appends the next page and hides the button on the last page', async () => {
    stubPages((offset) => (offset === 0 ? ok(FIRST_PAGE, 'x') : ok(SECOND_PAGE, null)))
    render(<App />)
    await flush()

    fireEvent.click(screen.getByRole('button', { name: 'Завантажити ще' }))
    await flush()
    expect(screen.getByText('Bulbasaur')).toBeInTheDocument()
    expect(screen.getByText('Venusaur')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Завантажити ще' })).not.toBeInTheDocument()
  })

  it('keeps the load-more button mounted, focused and aria-disabled while the next page loads', async () => {
    let release!: () => void
    stubPages((offset) =>
      offset === 0
        ? ok(FIRST_PAGE, 'x')
        : new Promise((resolve) => {
            release = () => resolve(ok(SECOND_PAGE, null))
          }),
    )
    render(<App />)
    await flush()
    const button = screen.getByRole('button', { name: 'Завантажити ще' })
    button.focus()
    fireEvent.click(button)
    await act(async () => {})

    expect(screen.getByRole('button', { name: 'Завантажити ще' })).toBe(button)
    expect(button).toHaveAttribute('aria-disabled', 'true')
    expect(button).toHaveFocus()
    expect(screen.getByRole('status')).toHaveTextContent('Завантаження…')

    await act(async () => release())
    expect(screen.queryByRole('button', { name: 'Завантажити ще' })).not.toBeInTheDocument()
  })

  it('keeps loaded cards when a later page fails', async () => {
    stubPages((offset) => (offset === 0 ? ok(FIRST_PAGE, 'x') : fail))
    render(<App />)
    await flush()

    fireEvent.click(screen.getByRole('button', { name: 'Завантажити ще' }))
    await flush()
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByText('Bulbasaur')).toBeInTheDocument()
  })
})

describe('App details modal', () => {
  it('opens details for a clicked card and closes with Escape', async () => {
    render(<App />)
    await flush()
    fireEvent.click(screen.getByRole('button', { name: 'Bulbasaur' }))
    expect(screen.getByRole('dialog', { name: 'Bulbasaur' })).toBeInTheDocument()
    await flush()
    expect(screen.getByText('Grass')).toBeInTheDocument()
    expect(screen.getByText('0,7 м')).toBeInTheDocument()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('opens details for a card found by search', async () => {
    render(<App />)
    await flush()
    await type('pika')
    fireEvent.click(screen.getByRole('button', { name: 'Pikachu' }))
    expect(screen.getByRole('dialog', { name: 'Pikachu' })).toBeInTheDocument()
  })
})
