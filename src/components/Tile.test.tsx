import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import Tile from './Tile'

describe('Tile', () => {
  describe('rendering', () => {
    it('should render empty cell when value is 0', () => {
      render(<Tile value={0} />)
      expect(screen.getByLabelText('Empty cell')).toBeInTheDocument()
    })

    it('should render tile with value', () => {
      render(<Tile value={2} />)
      expect(screen.getByText('2')).toBeInTheDocument()
    })

    it('should render large numbers correctly', () => {
      render(<Tile value={2048} />)
      expect(screen.getByText('2048')).toBeInTheDocument()
    })

    it('should have correct aria-label for non-zero tiles', () => {
      render(<Tile value={128} />)
      expect(screen.getByLabelText('Tile with value 128')).toBeInTheDocument()
    })
  })

  describe('color classes', () => {
    it('should have bg-tile-2 class for value 2', () => {
      const { container } = render(<Tile value={2} />)
      const tile = container.querySelector('.bg-tile-2')
      expect(tile).toBeInTheDocument()
    })

    it('should have bg-tile-4 class for value 4', () => {
      const { container } = render(<Tile value={4} />)
      const tile = container.querySelector('.bg-tile-4')
      expect(tile).toBeInTheDocument()
    })

    it('should have bg-tile-2048 class for value 2048', () => {
      const { container } = render(<Tile value={2048} />)
      const tile = container.querySelector('.bg-tile-2048')
      expect(tile).toBeInTheDocument()
    })

    it('should have bg-tile-super class for values above 2048', () => {
      const { container } = render(<Tile value={4096} />)
      const tile = container.querySelector('.bg-tile-super')
      expect(tile).toBeInTheDocument()
    })
  })

  describe('text color', () => {
    it('should have dark text for values 2 and 4', () => {
      const { container } = render(<Tile value={2} />)
      const tile = container.querySelector('.text-text-dark')
      expect(tile).toBeInTheDocument()
    })

    it('should have light text for values 8 and above', () => {
      const { container } = render(<Tile value={8} />)
      const tile = container.querySelector('.text-text-light')
      expect(tile).toBeInTheDocument()
    })
  })

  describe('font size', () => {
    it('should have larger font for small numbers', () => {
      const { container } = render(<Tile value={2} />)
      const tile = container.querySelector('.text-4xl')
      expect(tile).toBeInTheDocument()
    })

    it('should have smaller font for 3-digit numbers', () => {
      const { container } = render(<Tile value={128} />)
      const tile = container.querySelector('.text-3xl')
      expect(tile).toBeInTheDocument()
    })

    it('should have smallest font for 4-digit numbers', () => {
      const { container } = render(<Tile value={1024} />)
      const tile = container.querySelector('.text-2xl')
      expect(tile).toBeInTheDocument()
    })
  })

  describe('animations', () => {
    it('should have pop-in animation class when isNew is true', async () => {
      const { container } = render(<Tile value={2} isNew={true} />)
      const tile = container.querySelector('.animate-pop-in')
      expect(tile).toBeInTheDocument()
    })

    it('should have merge animation class when isMerged is true', async () => {
      const { container } = render(<Tile value={4} isMerged={true} />)
      const tile = container.querySelector('.animate-merge')
      expect(tile).toBeInTheDocument()
    })

    it('should not animate empty tiles', () => {
      const { container } = render(<Tile value={0} isNew={true} />)
      const tile = container.querySelector('.animate-pop-in')
      expect(tile).not.toBeInTheDocument()
    })
  })
})
