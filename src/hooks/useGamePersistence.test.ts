import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import React from 'react'
import gameReducer, { GameStatus, initGame, moveLeft } from '../store/gameSlice'
import { useGamePersistence } from './useGamePersistence'
import * as storage from '../utils/storage'
import type { ReactNode } from 'react'

// Mock game mode - defaults to classic
let mockMode = 'classic'

// Mock the GameModeContext
vi.mock('../contexts/GameModeContext', () => ({
  useGameMode: () => ({
    mode: mockMode,
    timer: null,
    isTimerRunning: false,
    autoSpawnProgress: 0,
    lastMergeCount: 0,
    setMode: vi.fn(),
    startGame: vi.fn(),
    pauseTimer: vi.fn(),
    resumeTimer: vi.fn(),
    addMergeTime: vi.fn(),
    resetMode: vi.fn(),
  }),
}))

// Mock storage module
vi.mock('../utils/storage', () => ({
  saveGameState: vi.fn(),
  saveHighScore: vi.fn(),
  saveGameStartTime: vi.fn(),
  loadGameState: vi.fn(() => null),
  loadHighScore: vi.fn(() => 0),
  loadGameStartTime: vi.fn(() => null),
}))

describe('useGamePersistence - TASK-008', () => {
  let store: ReturnType<typeof configureStore>

  const createStore = () => {
    return configureStore({
      reducer: {
        game: gameReducer,
      },
    })
  }

  const wrapper = ({ children }: { children: ReactNode }) => (
    <Provider store={store}>{children}</Provider>
  )

  beforeEach(() => {
    vi.clearAllMocks()
    store = createStore()
    mockMode = 'classic'
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('should not save on initial render', () => {
    renderHook(() => useGamePersistence(), { wrapper })

    expect(storage.saveGameState).not.toHaveBeenCalled()
    expect(storage.saveHighScore).not.toHaveBeenCalled()
  })

  it('should save game state when state changes', async () => {
    const { rerender } = renderHook(() => useGamePersistence(), { wrapper })

    // Dispatch an action to change state
    store.dispatch(initGame())
    rerender()

    expect(storage.saveGameState).toHaveBeenCalled()
    expect(storage.saveHighScore).toHaveBeenCalled()
  })

  it('should save start time when it exists', () => {
    renderHook(() => useGamePersistence(), { wrapper })

    // Initialize game (sets start time)
    store.dispatch(initGame())

    // Re-render to trigger effect
    renderHook(() => useGamePersistence(), { wrapper })

    expect(storage.saveGameStartTime).toHaveBeenCalled()
  })
})

describe('useGamePersistence - per-mode high scores - TASK-027', () => {
  let store: ReturnType<typeof configureStore>

  const createStore = () => {
    return configureStore({
      reducer: {
        game: gameReducer,
      },
    })
  }

  const wrapper = ({ children }: { children: ReactNode }) => (
    <Provider store={store}>{children}</Provider>
  )

  beforeEach(() => {
    vi.clearAllMocks()
    store = createStore()
    mockMode = 'classic'
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('should save high score with classic mode by default', async () => {
    mockMode = 'classic'
    const { rerender } = renderHook(() => useGamePersistence(), { wrapper })

    store.dispatch(initGame())
    rerender()

    expect(storage.saveHighScore).toHaveBeenCalledWith(expect.any(Number), 'classic')
  })

  it('should save high score with timeRush mode', async () => {
    mockMode = 'timeRush'
    const { rerender } = renderHook(() => useGamePersistence(), { wrapper })

    store.dispatch(initGame())
    rerender()

    expect(storage.saveHighScore).toHaveBeenCalledWith(expect.any(Number), 'timeRush')
  })

  it('should save high score with survival mode', async () => {
    mockMode = 'survival'
    const { rerender } = renderHook(() => useGamePersistence(), { wrapper })

    store.dispatch(initGame())
    rerender()

    expect(storage.saveHighScore).toHaveBeenCalledWith(expect.any(Number), 'survival')
  })

  it('should return current mode in hook result', () => {
    mockMode = 'timeRush'
    const { result } = renderHook(() => useGamePersistence(), { wrapper })

    expect(result.current.currentMode).toBe('timeRush')
  })

  it('should load high score for current mode on initial mount', () => {
    mockMode = 'timeRush'
    vi.mocked(storage.loadHighScore).mockReturnValue(5000)
    
    renderHook(() => useGamePersistence(), { wrapper })

    // Should load high score for current mode on mount
    expect(storage.loadHighScore).toHaveBeenCalledWith('timeRush')
  })
})
