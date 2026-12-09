import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { PokemonCard } from './PokemonCard'

it('shows capitalized name, padded number and image alt', () => {
  render(
    <ul>
      <PokemonCard pokemon={{ id: 25, name: 'pikachu', imageUrl: 'https://example.com/25.png' }} />
    </ul>,
  )
  expect(screen.getByRole('heading', { name: 'Pikachu' })).toBeInTheDocument()
  expect(screen.getByText('#025')).toBeInTheDocument()
  expect(screen.getByAltText('Pikachu')).toHaveAttribute('src', 'https://example.com/25.png')
})
