/**
 * Tests for Game Mode Context
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import React from 'react'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import { GameModeProvider, useGameMode, TIME_RUSH_CONFIG, SURVIVAL_CONFIG } from './GameModeContext'
import gameReducer from '../store/gameSlice'

// Mock the storage module
vi.mock('../utils/storage', () => ({
  loadGameState: vi.fn(() => null),
  loadHighScore: vi.fn(() => 0),
  loadGameStartTime: vi.fn(() => null),
  saveGameState: vi.fn(),
  saveHighScore: vi.fn(),
  saveGameStartTime: vi.fn(),
}))

// Create a test store
const createTestStore = () => {
  return configureStore({
    reducer: {
      game: gameReducer,
    },
  })
}

// Wrapper component for hooks
const createWrapper = () => {
  const store = createTestStore()
  return ({ children }: { children: React.ReactNode }) => (
    <Provider store={store}>
      <GameModeProvider>{children}</GameModeProvider>
    </Provider>
  )
}

describe('GameModeContext', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('useGameMode hook', () => {
    it('should provide default classic mode', () => {
      const { result } = renderHook(() => useGameMode(), {
        wrapper: createWrapper(),
      })

      expect(result.current.mode).toBe('classic')
      expect(result.current.timer).toBeNull()
      expect(result.current.autoSpawnProgress).toBe(0)
    })

    it('should allow setting mode to timeRush', () => {
      const { result } = renderHook(() => useGameMode(), {
        wrapper: createWrapper(),
      })

      act(() => {
        result.current.setMode('timeRush')
      })

      expect(result.current.mode).toBe('timeRush')
      expect(result.current.timer).toBe(TIME_RUSH_CONFIG.initialTime)
    })

    it('should allow setting mode to survival', () => {
      const { result } = renderHook(() => useGameMode(), {
        wrapper: createWrapper(),
      })

      act(() => {
        result.current.setMode('survival')
      })

      expect(result.current.mode).toBe('survival')
      expect(result.current.timer).toBeNull()
    })

    it('should reset mode to classic', () => {
      const { result } = renderHook(() => useGameMode(), {
        wrapper: createWrapper(),
      })

      act(() => {
        result.current.setMode('timeRush')
      })

      expect(result.current.mode).toBe('timeRush')

      act(() => {
        result.current.resetMode()
      })

      expect(result.current.mode).toBe('classic')
    })
  })

  describe('Time Rush mode', () => {
    it('should initialize timer to 60 seconds', () => {
      const { result } = renderHook(() => useGameMode(), {
        wrapper: createWrapper(),
      })

      act(() => {
        result.current.setMode('timeRush')
      })

      expect(result.current.timer).toBe(60)
    })

    it('should start timer when game starts', () => {
      const { result } = renderHook(() => useGameMode(), {
        wrapper: createWrapper(),
      })

      act(() => {
        result.current.setMode('timeRush')
        result.current.startGame()
      })

      expect(result.current.isTimerRunning).toBe(true)
    })

    it('should pause and resume timer', () => {
      const { result } = renderHook(() => useGameMode(), {
        wrapper: createWrapper(),
      })

      act(() => {
        result.current.setMode('timeRush')
        result.current.startGame()
      })

      expect(result.current.isTimerRunning).toBe(true)

      act(() => {
        result.current.pauseTimer()
      })

      expect(result.current.isTimerRunning).toBe(false)

      act(() => {
        result.current.resumeTimer()
      })

      expect(result.current.isTimerRunning).toBe(true)
    })
  })

  describe('Survival mode', () => {
    it('should not have timer in survival mode', () => {
      const { result } = renderHook(() => useGameMode(), {
        wrapper: createWrapper(),
      })

      act(() => {
        result.current.setMode('survival')
      })

      expect(result.current.timer).toBeNull()
    })

    it('should reset autoSpawnProgress when mode changes', () => {
      const { result } = renderHook(() => useGameMode(), {
        wrapper: createWrapper(),
      })

      act(() => {
        result.current.setMode('survival')
      })

      expect(result.current.autoSpawnProgress).toBe(0)
    })
  })

  describe('Configuration constants', () => {
    it('should have correct Time Rush config', () => {
      expect(TIME_RUSH_CONFIG.initialTime).toBe(60)
      expect(TIME_RUSH_CONFIG.timePerMerge).toBe(1)
      expect(TIME_RUSH_CONFIG.warningThreshold).toBe(10)
    })

    it('should have correct Survival config', () => {
      expect(SURVIVAL_CONFIG.spawnInterval).toBe(5000)
    })
  })
})
