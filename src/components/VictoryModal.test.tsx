import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import gameReducer, { GameStatus, setGameStatus, initGame } from '../store/gameSlice'
import VictoryModal from './VictoryModal'

describe('VictoryModal - TASK-013', () => {
  const createStore = (gameStatus: GameStatus = GameStatus.PLAYING, score = 0) => {
    return configureStore({
      reducer: { game: gameReducer },
      preloadedState: {
        game: {
          grid: [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
          score,
          highScore: score,
          gameStatus,
          highestTile: 2048,
          moveCount: 100,
          startTime: Date.now() - 60000,
        },
      },
    })
  }

  it('should not render when game status is PLAYING', () => {
    const store = createStore(GameStatus.PLAYING)
    render(
      <Provider store={store}>
        <VictoryModal />
      </Provider>
    )

    expect(screen.queryByText('You Win!')).not.toBeInTheDocument()
  })

  it('should not render when game status is LOST', () => {
    const store = createStore(GameStatus.LOST)
    render(
      <Provider store={store}>
        <VictoryModal />
      </Provider>
    )

    expect(screen.queryByText('You Win!')).not.toBeInTheDocument()
  })

  it('should render when game status is WON', () => {
    const store = createStore(GameStatus.WON, 5000)
    render(
      <Provider store={store}>
        <VictoryModal />
      </Provider>
    )

    expect(screen.getByText('You Win!')).toBeInTheDocument()
    expect(screen.getByText('Congratulations! You reached 2048!')).toBeInTheDocument()
    expect(screen.getByText('5,000')).toBeInTheDocument()
  })

  it('should have Continue Playing button', () => {
    const store = createStore(GameStatus.WON)
    render(
      <Provider store={store}>
        <VictoryModal />
      </Provider>
    )

    expect(screen.getByText('Continue Playing')).toBeInTheDocument()
  })

  it('should have New Game button', () => {
    const store = createStore(GameStatus.WON)
    render(
      <Provider store={store}>
        <VictoryModal />
      </Provider>
    )

    expect(screen.getByText('New Game')).toBeInTheDocument()
  })

  it('should dispatch continueEndless when Continue Playing is clicked', () => {
    const store = createStore(GameStatus.WON)
    render(
      <Provider store={store}>
        <VictoryModal />
      </Provider>
    )

    fireEvent.click(screen.getByText('Continue Playing'))
    expect(store.getState().game.gameStatus).toBe(GameStatus.ENDLESS)
  })

  it('should dispatch initGame when New Game is clicked', () => {
    const store = createStore(GameStatus.WON, 5000)
    render(
      <Provider store={store}>
        <VictoryModal />
      </Provider>
    )

    fireEvent.click(screen.getByText('New Game'))
    expect(store.getState().game.gameStatus).toBe(GameStatus.PLAYING)
    expect(store.getState().game.score).toBe(0)
  })

  it('should have accessible dialog role', () => {
    const store = createStore(GameStatus.WON)
    render(
      <Provider store={store}>
        <VictoryModal />
      </Provider>
    )

    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('should display final score', () => {
    const store = createStore(GameStatus.WON, 12345)
    render(
      <Provider store={store}>
        <VictoryModal />
      </Provider>
    )

    expect(screen.getByText('12,345')).toBeInTheDocument()
    expect(screen.getByText('Final Score')).toBeInTheDocument()
  })
})
