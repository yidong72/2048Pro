import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import GameBoard from './GameBoard'
import gameReducer, { GameStatus, type Grid } from '../store/gameSlice'

// Helper to create a test store with specific grid state
const createTestStore = (grid?: Grid) => {
  const initialGrid: Grid = grid || [
    [2, 0, 0, 4],
    [0, 0, 0, 0],
    [0, 2, 0, 0],
    [0, 0, 0, 2],
  ]

  return configureStore({
    reducer: { game: gameReducer },
    preloadedState: {
      game: {
        grid: initialGrid,
        score: 0,
        highScore: 0,
        gameStatus: GameStatus.PLAYING,
        highestTile: 4,
        moveCount: 0,
      },
    },
  })
}

describe('GameBoard', () => {
  describe('rendering', () => {
    it('should render the game board', () => {
      const store = createTestStore()
      render(
        <Provider store={store}>
          <GameBoard />
        </Provider>
      )
      expect(screen.getByRole('grid')).toBeInTheDocument()
    })

    it('should render correct aria-label', () => {
      const store = createTestStore()
      render(
        <Provider store={store}>
          <GameBoard />
        </Provider>
      )
      expect(screen.getByLabelText('2048 game board')).toBeInTheDocument()
    })

    it('should render 16 grid cells', () => {
      const store = createTestStore()
      render(
        <Provider store={store}>
          <GameBoard />
        </Provider>
      )
      const cells = screen.getAllByRole('gridcell')
      // 16 wrapper divs + inner tiles
      expect(cells.length).toBeGreaterThanOrEqual(16)
    })
  })

  describe('grid display', () => {
    it('should display tiles with values from state', () => {
      const grid: Grid = [
        [2, 4, 8, 16],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      const store = createTestStore(grid)
      render(
        <Provider store={store}>
          <GameBoard />
        </Provider>
      )

      expect(screen.getByText('2')).toBeInTheDocument()
      expect(screen.getByText('4')).toBeInTheDocument()
      expect(screen.getByText('8')).toBeInTheDocument()
      expect(screen.getByText('16')).toBeInTheDocument()
    })

    it('should display 2048 tile when present', () => {
      const grid: Grid = [
        [2048, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      const store = createTestStore(grid)
      render(
        <Provider store={store}>
          <GameBoard />
        </Provider>
      )

      expect(screen.getByText('2048')).toBeInTheDocument()
    })

    it('should show empty cells for value 0', () => {
      const grid: Grid = [
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      const store = createTestStore(grid)
      render(
        <Provider store={store}>
          <GameBoard />
        </Provider>
      )

      const emptyCells = screen.getAllByLabelText('Empty cell')
      expect(emptyCells.length).toBe(16)
    })
  })

  describe('responsive layout', () => {
    it('should have max-w-md class for responsive width', () => {
      const store = createTestStore()
      const { container } = render(
        <Provider store={store}>
          <GameBoard />
        </Provider>
      )

      const boardContainer = container.querySelector('.max-w-md')
      expect(boardContainer).toBeInTheDocument()
    })

    it('should have aspect-square class for maintaining square ratio', () => {
      const store = createTestStore()
      const { container } = render(
        <Provider store={store}>
          <GameBoard />
        </Provider>
      )

      const boardContainer = container.querySelector('.aspect-square')
      expect(boardContainer).toBeInTheDocument()
    })

    it('should have 4-column grid layout', () => {
      const store = createTestStore()
      const { container } = render(
        <Provider store={store}>
          <GameBoard />
        </Provider>
      )

      const grid = container.querySelector('.grid-cols-4')
      expect(grid).toBeInTheDocument()
    })
  })
})
