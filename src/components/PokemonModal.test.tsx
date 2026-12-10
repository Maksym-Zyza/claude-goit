import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PokemonModal } from './PokemonModal'

const pikachu = { id: 25, name: 'pikachu', imageUrl: 'https://example.com/25.png' }

const FULL_BODY = {
  height: 4,
  weight: 60,
  types: [{ type: { name: 'electric' } }],
  abilities: [{ ability: { name: 'static' } }, { ability: { name: 'lightning-rod' } }],
  stats: [
    { base_stat: 35, stat: { name: 'hp' } },
    { base_stat: 55, stat: { name: 'attack' } },
    { base_stat: 40, stat: { name: 'defense' } },
    { base_stat: 50, stat: { name: 'special-attack' } },
    { base_stat: 90, stat: { name: 'speed' } },
  ],
}

function mockFetch(body: unknown, ok = true) {
  const fn = vi.fn().mockResolvedValue({ ok, status: ok ? 200 : 500, json: async () => body })
  vi.stubGlobal('fetch', fn)
  return fn
}

afterEach(() => vi.unstubAllGlobals())

describe('PokemonModal', () => {
  it('shows loading, then the details', async () => {
    mockFetch(FULL_BODY)
    render(<PokemonModal pokemon={pikachu} onClose={() => {}} />)
    expect(screen.getByRole('dialog', { name: 'Pikachu' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Завантаження…')

    expect(await screen.findByText('Electric')).toBeInTheDocument()
    expect(screen.getByText('#025')).toBeInTheDocument()
    expect(screen.getByText('0,4 м')).toBeInTheDocument()
    expect(screen.getByText('6 кг')).toBeInTheDocument()
    expect(screen.getByText('Static')).toBeInTheDocument()
    expect(screen.getByText('Lightning rod')).toBeInTheDocument()
    expect(screen.getByText('HP')).toBeInTheDocument()
    expect(screen.getByText('Speed')).toBeInTheDocument()
    expect(screen.queryByText('special-attack')).not.toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('closes with the button, with Escape and with a click outside, but not inside', async () => {
    mockFetch(FULL_BODY)
    const onClose = vi.fn()
    const { container } = render(<PokemonModal pokemon={pikachu} onClose={onClose} />)
    await screen.findByText('Electric')

    fireEvent.click(screen.getByRole('dialog'))
    fireEvent.click(screen.getByText('Electric'))
    expect(onClose).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Закрити' }))
    expect(onClose).toHaveBeenCalledTimes(1)

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(2)

    const backdrop = container.firstElementChild as Element
    fireEvent.mouseDown(backdrop)
    fireEvent.click(backdrop)
    expect(onClose).toHaveBeenCalledTimes(3)
  })

  it('does not close when a press starts inside the panel and ends on the backdrop', async () => {
    mockFetch(FULL_BODY)
    const onClose = vi.fn()
    const { container } = render(<PokemonModal pokemon={pikachu} onClose={onClose} />)
    await screen.findByText('Electric')
    const backdrop = container.firstElementChild as Element
    fireEvent.mouseDown(screen.getByText('Electric'))
    fireEvent.click(backdrop)
    expect(onClose).not.toHaveBeenCalled()
  })

  it('makes the rest of the page inert while open and restores it on close', async () => {
    mockFetch(FULL_BODY)
    const { unmount } = render(
      <div>
        <main data-testid="page">catalog</main>
        <PokemonModal pokemon={pikachu} onClose={() => {}} />
      </div>,
    )
    expect(screen.getByTestId('page')).toHaveAttribute('inert')
    expect(screen.getByRole('dialog').closest('[inert]')).toBeNull()
    await screen.findByText('Electric')
    unmount()
  })

  it('removes inert from the page when the dialog is closed', async () => {
    mockFetch(FULL_BODY)
    function Host() {
      const [open, setOpen] = useState(true)
      return (
        <div>
          <main data-testid="page">catalog</main>
          {open && <PokemonModal pokemon={pikachu} onClose={() => setOpen(false)} />}
        </div>
      )
    }
    render(<Host />)
    await screen.findByText('Electric')
    expect(screen.getByTestId('page')).toHaveAttribute('inert')
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.getByTestId('page')).not.toHaveAttribute('inert')
  })

  it('returns focus to the search field when the opener is gone', async () => {
    mockFetch(FULL_BODY)
    const input = document.createElement('input')
    const opener = document.createElement('button')
    document.body.append(input, opener)
    opener.focus()
    const { unmount } = render(<PokemonModal pokemon={pikachu} onClose={() => {}} />)
    await screen.findByText('Electric')
    opener.remove()
    unmount()
    expect(input).toHaveFocus()
    input.remove()
  })

  it('hides fields that have no data, with their labels', async () => {
    mockFetch({ height: 0, weight: 0, types: [], abilities: [], stats: [{ base_stat: 35, stat: { name: 'hp' } }] })
    render(<PokemonModal pokemon={pikachu} onClose={() => {}} />)
    expect(await screen.findByText('Характеристики')).toBeInTheDocument()
    for (const label of ['Типи', 'Зріст', 'Вага', 'Здібності']) {
      expect(screen.queryByText(label)).not.toBeInTheDocument()
    }
  })

  it('never renders undefined or null, even for a sparse response', async () => {
    mockFetch({ types: [null, {}], abilities: [{ ability: {} }], stats: [{ stat: { name: 'hp' } }] })
    render(<PokemonModal pokemon={pikachu} onClose={() => {}} />)
    expect(await screen.findByText('Додаткових даних немає.')).toBeInTheDocument()
    const text = screen.getByRole('dialog').textContent ?? ''
    expect(text).not.toMatch(/undefined|null|NaN/)
    expect(screen.queryByRole('heading', { level: 3 })).not.toBeInTheDocument()
  })

  it('shows an error and recovers on retry', async () => {
    const fn = mockFetch({}, false)
    render(<PokemonModal pokemon={pikachu} onClose={() => {}} />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося завантажити деталі.')

    fn.mockResolvedValue({ ok: true, status: 200, json: async () => FULL_BODY })
    fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))
    expect(await screen.findByText('Electric')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
