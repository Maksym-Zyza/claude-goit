import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { PokemonCard } from './PokemonCard'

const pikachu = { id: 25, name: 'pikachu', imageUrl: 'https://example.com/25.png' }

it('shows capitalized name, padded number and image alt', () => {
  render(
    <ul>
      <PokemonCard pokemon={pikachu} onSelect={() => {}} />
    </ul>,
  )
  expect(screen.getByRole('heading', { name: 'Pikachu' })).toBeInTheDocument()
  expect(screen.getByText('#025')).toBeInTheDocument()
  expect(screen.getByAltText('Pikachu')).toHaveAttribute('src', 'https://example.com/25.png')
})

it('calls onSelect with the pokemon when the card button is clicked', () => {
  const onSelect = vi.fn()
  render(
    <ul>
      <PokemonCard pokemon={pikachu} onSelect={onSelect} />
    </ul>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Pikachu' }))
  expect(onSelect).toHaveBeenCalledWith(pikachu)
})
