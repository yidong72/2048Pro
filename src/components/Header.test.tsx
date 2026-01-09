import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import Header from './Header'
import gameReducer, { GameStatus, MAX_UNDOS } from '../store/gameSlice'

// Helper to create a test store
const createTestStore = (
  score = 0, 
  highScore = 0, 
  options?: { 
    undosRemaining?: number, 
    historyLength?: number,
    gameStatus?: GameStatus 
  }
) => {
  const { 
    undosRemaining = MAX_UNDOS, 
    historyLength = 0,
    gameStatus = GameStatus.PLAYING 
  } = options || {}
  
  const history = Array(historyLength).fill({
    grid: Array.from({ length: 4 }, () => Array(4).fill(0)),
    score: 0,
  })
  
  return configureStore({
    reducer: { game: gameReducer },
    preloadedState: {
      game: {
        grid: Array.from({ length: 4 }, () => Array(4).fill(0)),
        score,
        highScore,
        gameStatus,
        highestTile: 0,
        moveCount: 0,
        startTime: null,
        history,
        undosRemaining,
      },
    },
  })
}

describe('Header', () => {
  describe('title', () => {
    it('should display the game title "2048"', () => {
      const store = createTestStore()
      render(
        <Provider store={store}>
          <Header />
        </Provider>
      )

      expect(screen.getByText('2048')).toBeInTheDocument()
    })

    it('should display "Pro Edition" subtitle', () => {
      const store = createTestStore()
      render(
        <Provider store={store}>
          <Header />
        </Provider>
      )

      expect(screen.getByText('Pro Edition')).toBeInTheDocument()
    })
  })

  describe('score display', () => {
    it('should display current score', () => {
      const store = createTestStore(100, 500)
      render(
        <Provider store={store}>
          <Header />
        </Provider>
      )

      expect(screen.getByText('100')).toBeInTheDocument()
    })

    it('should display high score', () => {
      const store = createTestStore(100, 500)
      render(
        <Provider store={store}>
          <Header />
        </Provider>
      )

      expect(screen.getByText('500')).toBeInTheDocument()
    })

    it('should display "Score" label', () => {
      const store = createTestStore()
      render(
        <Provider store={store}>
          <Header />
        </Provider>
      )

      expect(screen.getByText('Score')).toBeInTheDocument()
    })

    it('should display "Best" label for high score', () => {
      const store = createTestStore()
      render(
        <Provider store={store}>
          <Header />
        </Provider>
      )

      expect(screen.getByText('Best')).toBeInTheDocument()
    })

    it('should update when score changes', () => {
      const store = createTestStore(0, 0)
      const { rerender } = render(
        <Provider store={store}>
          <Header />
        </Provider>
      )

      expect(screen.getByText('0')).toBeInTheDocument()

      // Update store with new score
      const newStore = createTestStore(100, 100)
      rerender(
        <Provider store={newStore}>
          <Header />
        </Provider>
      )

      expect(screen.getByText('100')).toBeInTheDocument()
    })
  })

  describe('New Game button', () => {
    it('should render New Game button', () => {
      const store = createTestStore()
      render(
        <Provider store={store}>
          <Header />
        </Provider>
      )

      expect(screen.getByRole('button', { name: /new game/i })).toBeInTheDocument()
    })

    it('should have correct aria-label', () => {
      const store = createTestStore()
      render(
        <Provider store={store}>
          <Header />
        </Provider>
      )

      expect(screen.getByLabelText('Start a new game')).toBeInTheDocument()
    })

    it('should dispatch initGame when clicked', () => {
      const store = createTestStore(500, 500)
      render(
        <Provider store={store}>
          <Header />
        </Provider>
      )

      const button = screen.getByRole('button', { name: /new game/i })
      fireEvent.click(button)

      // After clicking New Game, score should reset to 0
      const state = store.getState()
      expect(state.game.score).toBe(0)
    })
  })

  describe('instructions', () => {
    it('should display game instructions', () => {
      const store = createTestStore()
      render(
        <Provider store={store}>
          <Header />
        </Provider>
      )

      expect(screen.getByText(/join the tiles/i)).toBeInTheDocument()
      expect(screen.getByText('2048!')).toBeInTheDocument()
    })
  })

  describe('styling', () => {
    it('should have max-w-md for responsive width', () => {
      const store = createTestStore()
      const { container } = render(
        <Provider store={store}>
          <Header />
        </Provider>
      )

      const header = container.querySelector('.max-w-md')
      expect(header).toBeInTheDocument()
    })
  })

  describe('Undo button - TASK-022', () => {
    it('should render Undo button', () => {
      const store = createTestStore(0, 0, { historyLength: 1 })
      render(
        <Provider store={store}>
          <Header />
        </Provider>
      )

      expect(screen.getByRole('button', { name: /undo/i })).toBeInTheDocument()
    })

    it('should display undos remaining count', () => {
      const store = createTestStore(0, 0, { undosRemaining: 2, historyLength: 1 })
      render(
        <Provider store={store}>
          <Header />
        </Provider>
      )

      expect(screen.getByText('2')).toBeInTheDocument()
    })

    it('should be disabled when no undos remaining', () => {
      const store = createTestStore(0, 0, { undosRemaining: 0, historyLength: 1 })
      render(
        <Provider store={store}>
          <Header />
        </Provider>
      )

      const undoButton = screen.getByRole('button', { name: /undo/i })
      expect(undoButton).toBeDisabled()
    })

    it('should be disabled when history is empty', () => {
      const store = createTestStore(0, 0, { undosRemaining: 3, historyLength: 0 })
      render(
        <Provider store={store}>
          <Header />
        </Provider>
      )

      const undoButton = screen.getByRole('button', { name: /undo/i })
      expect(undoButton).toBeDisabled()
    })

    it('should be disabled when game status is WON', () => {
      const store = createTestStore(0, 0, { 
        undosRemaining: 3, 
        historyLength: 1, 
        gameStatus: GameStatus.WON 
      })
      render(
        <Provider store={store}>
          <Header />
        </Provider>
      )

      const undoButton = screen.getByRole('button', { name: /undo/i })
      expect(undoButton).toBeDisabled()
    })

    it('should be disabled when game status is LOST', () => {
      const store = createTestStore(0, 0, { 
        undosRemaining: 3, 
        historyLength: 1, 
        gameStatus: GameStatus.LOST 
      })
      render(
        <Provider store={store}>
          <Header />
        </Provider>
      )

      const undoButton = screen.getByRole('button', { name: /undo/i })
      expect(undoButton).toBeDisabled()
    })

    it('should be enabled when game status is ENDLESS with history', () => {
      const store = createTestStore(0, 0, { 
        undosRemaining: 3, 
        historyLength: 1, 
        gameStatus: GameStatus.ENDLESS 
      })
      render(
        <Provider store={store}>
          <Header />
        </Provider>
      )

      const undoButton = screen.getByRole('button', { name: /undo/i })
      expect(undoButton).not.toBeDisabled()
    })

    it('should have descriptive aria-label', () => {
      const store = createTestStore(0, 0, { undosRemaining: 2, historyLength: 1 })
      render(
        <Provider store={store}>
          <Header />
        </Provider>
      )

      const undoButton = screen.getByRole('button', { name: /undo last move/i })
      expect(undoButton).toBeInTheDocument()
    })
  })
})
