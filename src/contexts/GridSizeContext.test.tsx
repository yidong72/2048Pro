/**
 * Tests for GridSizeContext
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { GridSizeProvider, useGridSize, GRID_SIZE_LABELS } from './GridSizeContext'
import type { GridSize } from './GridSizeContext'

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
}

beforeEach(() => {
  Object.defineProperty(window, 'localStorage', { value: localStorageMock })
  localStorageMock.getItem.mockReturnValue(null)
})

afterEach(() => {
  vi.clearAllMocks()
})

// Test component that uses the context
const TestComponent = () => {
  const { gridSize, setGridSize } = useGridSize()
  return (
    <div>
      <span data-testid="grid-size">{gridSize}</span>
      <button onClick={() => setGridSize(3)} data-testid="set-3">Set 3x3</button>
      <button onClick={() => setGridSize(4)} data-testid="set-4">Set 4x4</button>
      <button onClick={() => setGridSize(5)} data-testid="set-5">Set 5x5</button>
    </div>
  )
}

describe('GridSizeContext', () => {
  describe('useGridSize hook', () => {
    it('should throw error when used outside provider', () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
      
      expect(() => {
        render(<TestComponent />)
      }).toThrow('useGridSize must be used within a GridSizeProvider')
      
      consoleError.mockRestore()
    })
  })

  describe('GridSizeProvider', () => {
    it('should provide default grid size of 4', () => {
      render(
        <GridSizeProvider>
          <TestComponent />
        </GridSizeProvider>
      )

      expect(screen.getByTestId('grid-size').textContent).toBe('4')
    })

    it('should load grid size from localStorage', () => {
      localStorageMock.getItem.mockReturnValue('5')

      render(
        <GridSizeProvider>
          <TestComponent />
        </GridSizeProvider>
      )

      expect(screen.getByTestId('grid-size').textContent).toBe('5')
    })

    it('should use default size for invalid localStorage value', () => {
      localStorageMock.getItem.mockReturnValue('invalid')

      render(
        <GridSizeProvider>
          <TestComponent />
        </GridSizeProvider>
      )

      expect(screen.getByTestId('grid-size').textContent).toBe('4')
    })

    it('should update grid size when setGridSize is called', () => {
      render(
        <GridSizeProvider>
          <TestComponent />
        </GridSizeProvider>
      )

      expect(screen.getByTestId('grid-size').textContent).toBe('4')

      fireEvent.click(screen.getByTestId('set-5'))

      expect(screen.getByTestId('grid-size').textContent).toBe('5')
    })

    it('should save grid size to localStorage', () => {
      render(
        <GridSizeProvider>
          <TestComponent />
        </GridSizeProvider>
      )

      fireEvent.click(screen.getByTestId('set-3'))

      expect(localStorageMock.setItem).toHaveBeenCalledWith('2048-pro-grid-size', '3')
    })
  })

  describe('GRID_SIZE_LABELS', () => {
    it('should have labels for all grid sizes', () => {
      const sizes: GridSize[] = [3, 4, 5]
      sizes.forEach(size => {
        expect(GRID_SIZE_LABELS[size]).toBeDefined()
        expect(typeof GRID_SIZE_LABELS[size]).toBe('string')
      })
    })

    it('should have correct labels', () => {
      expect(GRID_SIZE_LABELS[3]).toContain('Easy')
      expect(GRID_SIZE_LABELS[4]).toContain('Classic')
      expect(GRID_SIZE_LABELS[5]).toContain('Hard')
    })
  })
})
