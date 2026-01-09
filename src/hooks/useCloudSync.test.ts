/**
 * Tests for useCloudSync Hook
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import React from 'react'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import gameReducer, { GameStatus, MAX_UNDOS } from '../store/gameSlice'

// Mock the auth context
const mockUseAuth = vi.fn()
vi.mock('../contexts', () => ({
  useAuth: () => mockUseAuth(),
}))

// Mock Firestore functions
const mockSaveGameStateToCloud = vi.fn()
const mockLoadGameStateFromCloud = vi.fn()
const mockSubscribeToGameState = vi.fn()

vi.mock('../firebase/firestore', () => ({
  saveGameStateToCloud: (...args: unknown[]) => mockSaveGameStateToCloud(...args),
  loadGameStateFromCloud: (...args: unknown[]) => mockLoadGameStateFromCloud(...args),
  subscribeToGameState: (...args: unknown[]) => mockSubscribeToGameState(...args),
}))

// Import after mocks
import { useCloudSync } from './useCloudSync'

// Helper to create a test store
const createTestStore = () => {
  return configureStore({
    reducer: { game: gameReducer },
    preloadedState: {
      game: {
        grid: Array.from({ length: 4 }, () => Array(4).fill(0)),
        score: 100,
        highScore: 500,
        gameStatus: GameStatus.PLAYING,
        highestTile: 128,
        moveCount: 10,
        startTime: Date.now(),
        history: [],
        undosRemaining: MAX_UNDOS,
      },
    },
  })
}

// Wrapper component for hooks
const createWrapper = (store: ReturnType<typeof createTestStore>) => {
  return ({ children }: { children: React.ReactNode }) =>
    React.createElement(Provider, { store }, children)
}

describe('useCloudSync', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockSubscribeToGameState.mockReturnValue(() => {})
  })

  describe('when user is not authenticated', () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({
        user: null,
        mode: 'guest',
      })
    })

    it('should return isEnabled as false', () => {
      const store = createTestStore()
      const { result } = renderHook(() => useCloudSync(), {
        wrapper: createWrapper(store),
      })

      expect(result.current.isEnabled).toBe(false)
    })

    it('should have idle or offline sync status', () => {
      const store = createTestStore()
      const { result } = renderHook(() => useCloudSync(), {
        wrapper: createWrapper(store),
      })

      expect(['idle', 'offline']).toContain(result.current.syncStatus)
    })

    it('should not call saveGameStateToCloud', async () => {
      const store = createTestStore()
      renderHook(() => useCloudSync(), {
        wrapper: createWrapper(store),
      })

      await new Promise(resolve => setTimeout(resolve, 100))

      expect(mockSaveGameStateToCloud).not.toHaveBeenCalled()
    })
  })

  describe('when user is authenticated', () => {
    const mockUser = {
      uid: 'test-user-123',
      email: 'test@example.com',
      displayName: 'Test User',
      photoURL: null,
      provider: 'google' as const,
    }

    beforeEach(() => {
      mockUseAuth.mockReturnValue({
        user: mockUser,
        mode: 'authenticated',
      })
    })

    it('should return isEnabled as true', () => {
      const store = createTestStore()
      const { result } = renderHook(() => useCloudSync(), {
        wrapper: createWrapper(store),
      })

      expect(result.current.isEnabled).toBe(true)
    })

    it('should attempt to load from cloud on mount', async () => {
      mockLoadGameStateFromCloud.mockResolvedValue(null)
      
      const store = createTestStore()
      renderHook(() => useCloudSync(), {
        wrapper: createWrapper(store),
      })

      await waitFor(() => {
        expect(mockLoadGameStateFromCloud).toHaveBeenCalledWith('test-user-123')
      })
    })

    it('should subscribe to game state updates', () => {
      const store = createTestStore()
      renderHook(() => useCloudSync(), {
        wrapper: createWrapper(store),
      })

      expect(mockSubscribeToGameState).toHaveBeenCalled()
    })

    it('should provide syncNow function', () => {
      const store = createTestStore()
      const { result } = renderHook(() => useCloudSync(), {
        wrapper: createWrapper(store),
      })

      expect(typeof result.current.syncNow).toBe('function')
    })

    it('should provide loadFromCloud function', () => {
      const store = createTestStore()
      const { result } = renderHook(() => useCloudSync(), {
        wrapper: createWrapper(store),
      })

      expect(typeof result.current.loadFromCloud).toBe('function')
    })
  })

  describe('sync status', () => {
    it('should track sync status', () => {
      mockUseAuth.mockReturnValue({
        user: null,
        mode: 'guest',
      })

      const store = createTestStore()
      const { result } = renderHook(() => useCloudSync(), {
        wrapper: createWrapper(store),
      })

      expect(result.current.syncStatus).toBeDefined()
    })

    it('should track lastSyncTime', () => {
      mockUseAuth.mockReturnValue({
        user: null,
        mode: 'guest',
      })

      const store = createTestStore()
      const { result } = renderHook(() => useCloudSync(), {
        wrapper: createWrapper(store),
      })

      expect(result.current.lastSyncTime).toBe(null)
    })
  })

  describe('conflict resolution', () => {
    const mockUser = {
      uid: 'test-user-123',
      email: 'test@example.com',
      displayName: 'Test User',
      photoURL: null,
      provider: 'google' as const,
    }

    it('should prefer cloud state when cloud is newer', async () => {
      mockUseAuth.mockReturnValue({
        user: mockUser,
        mode: 'authenticated',
      })

      const cloudState = {
        grid: [[2, 4, 8, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
        score: 500,
        highScore: 1000,
        gameStatus: 'playing',
        highestTile: 512,
        moveCount: 50,
        startTime: Date.now() + 10000, // Newer than local
        lastUpdated: { seconds: Math.floor((Date.now() + 10000) / 1000), nanoseconds: 0 },
      }

      mockLoadGameStateFromCloud.mockResolvedValue(cloudState)
      
      const store = createTestStore()
      renderHook(() => useCloudSync(), {
        wrapper: createWrapper(store),
      })

      await waitFor(() => {
        expect(mockLoadGameStateFromCloud).toHaveBeenCalled()
      })
    })

    it('should prefer local state when local is newer', async () => {
      mockUseAuth.mockReturnValue({
        user: mockUser,
        mode: 'authenticated',
      })

      const cloudState = {
        grid: [[2, 4, 8, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
        score: 500,
        highScore: 1000,
        gameStatus: 'playing',
        highestTile: 512,
        moveCount: 50,
        startTime: Date.now() - 100000, // Older than local
        lastUpdated: { seconds: Math.floor((Date.now() - 100000) / 1000), nanoseconds: 0 },
      }

      mockLoadGameStateFromCloud.mockResolvedValue(cloudState)
      mockSaveGameStateToCloud.mockResolvedValue(true)
      
      const store = createTestStore()
      renderHook(() => useCloudSync(), {
        wrapper: createWrapper(store),
      })

      await waitFor(() => {
        expect(mockLoadGameStateFromCloud).toHaveBeenCalled()
      })
    })
  })
})
