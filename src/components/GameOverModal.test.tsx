import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import gameReducer, { GameStatus } from '../store/gameSlice'
import GameOverModal from './GameOverModal'

describe('GameOverModal - TASK-014', () => {
  const createStore = (gameStatus: GameStatus = GameStatus.PLAYING, stats = {}) => {
    return configureStore({
      reducer: { game: gameReducer },
      preloadedState: {
        game: {
          grid: [
            [2, 4, 2, 4],
            [4, 2, 4, 2],
            [2, 4, 2, 4],
            [4, 2, 4, 2],
          ],
          score: stats.score ?? 1000,
          highScore: stats.highScore ?? 5000,
          gameStatus,
          highestTile: stats.highestTile ?? 256,
          moveCount: stats.moveCount ?? 50,
          startTime: stats.startTime ?? Date.now() - 120000, // 2 minutes ago
        },
      },
    })
  }

  it('should not render when game status is PLAYING', () => {
    const store = createStore(GameStatus.PLAYING)
    render(
      <Provider store={store}>
        <GameOverModal />
      </Provider>
    )

    expect(screen.queryByText('Game Over')).not.toBeInTheDocument()
  })

  it('should not render when game status is WON', () => {
    const store = createStore(GameStatus.WON)
    render(
      <Provider store={store}>
        <GameOverModal />
      </Provider>
    )

    expect(screen.queryByText('Game Over')).not.toBeInTheDocument()
  })

  it('should render when game status is LOST', () => {
    const store = createStore(GameStatus.LOST)
    render(
      <Provider store={store}>
        <GameOverModal />
      </Provider>
    )

    expect(screen.getByText('Game Over')).toBeInTheDocument()
    expect(screen.getByText('No more moves available!')).toBeInTheDocument()
  })

  it('should display final score', () => {
    const store = createStore(GameStatus.LOST, { score: 2500 })
    render(
      <Provider store={store}>
        <GameOverModal />
      </Provider>
    )

    expect(screen.getByText('2,500')).toBeInTheDocument()
    expect(screen.getByText('Final Score')).toBeInTheDocument()
  })

  it('should display highest tile', () => {
    const store = createStore(GameStatus.LOST, { highestTile: 512 })
    render(
      <Provider store={store}>
        <GameOverModal />
      </Provider>
    )

    expect(screen.getByText('512')).toBeInTheDocument()
    expect(screen.getByText('Highest Tile')).toBeInTheDocument()
  })

  it('should display total moves', () => {
    const store = createStore(GameStatus.LOST, { moveCount: 150 })
    render(
      <Provider store={store}>
        <GameOverModal />
      </Provider>
    )

    expect(screen.getByText('150')).toBeInTheDocument()
    expect(screen.getByText('Total Moves')).toBeInTheDocument()
  })

  it('should display time elapsed', () => {
    const store = createStore(GameStatus.LOST, { 
      startTime: Date.now() - 90000 // 90 seconds ago
    })
    render(
      <Provider store={store}>
        <GameOverModal />
      </Provider>
    )

    expect(screen.getByText('Time Played')).toBeInTheDocument()
    // Time should be formatted (e.g., "1m 30s")
  })

  it('should have Try Again button', () => {
    const store = createStore(GameStatus.LOST)
    render(
      <Provider store={store}>
        <GameOverModal />
      </Provider>
    )

    expect(screen.getByText('Try Again')).toBeInTheDocument()
  })

  it('should dispatch initGame when Try Again is clicked', () => {
    const store = createStore(GameStatus.LOST, { score: 1000 })
    render(
      <Provider store={store}>
        <GameOverModal />
      </Provider>
    )

    fireEvent.click(screen.getByText('Try Again'))
    expect(store.getState().game.gameStatus).toBe(GameStatus.PLAYING)
    expect(store.getState().game.score).toBe(0)
  })

  it('should show "New Best!" when score equals high score', () => {
    const store = createStore(GameStatus.LOST, { 
      score: 5000, 
      highScore: 5000 
    })
    render(
      <Provider store={store}>
        <GameOverModal />
      </Provider>
    )

    expect(screen.getByText('🎉 New Best!')).toBeInTheDocument()
  })

  it('should display best score in footer', () => {
    const store = createStore(GameStatus.LOST, { highScore: 10000 })
    render(
      <Provider store={store}>
        <GameOverModal />
      </Provider>
    )

    expect(screen.getByText('Best Score: 10,000')).toBeInTheDocument()
  })

  it('should have accessible dialog role', () => {
    const store = createStore(GameStatus.LOST)
    render(
      <Provider store={store}>
        <GameOverModal />
      </Provider>
    )

    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })
})
