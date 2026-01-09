/**
 * Tests for Firestore Service Module
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock Firestore functions
const mockDoc = vi.fn()
const mockSetDoc = vi.fn()
const mockGetDoc = vi.fn()
const mockOnSnapshot = vi.fn()

vi.mock('firebase/firestore', () => ({
  doc: (...args: unknown[]) => mockDoc(...args),
  setDoc: (...args: unknown[]) => mockSetDoc(...args),
  getDoc: (...args: unknown[]) => mockGetDoc(...args),
  onSnapshot: (...args: unknown[]) => mockOnSnapshot(...args),
  serverTimestamp: () => ({ _serverTimestamp: true }),
}))

describe('Firestore Service', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.clearAllMocks()
  })

  describe('saveGameStateToCloud', () => {
    it('should return false when Firebase is not initialized', async () => {
      vi.doMock('./index', () => ({
        getFirestoreDb: () => null,
        isFirebaseInitialized: () => false,
      }))

      const { saveGameStateToCloud } = await import('./firestore')
      const result = await saveGameStateToCloud('user-123', {
        grid: [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
        score: 100,
        highScore: 500,
        gameStatus: 'playing',
        highestTile: 128,
        moveCount: 10,
        startTime: Date.now(),
      })
      
      expect(result).toBe(false)
    })

    it('should return true on successful save', async () => {
      const mockDocRef = { path: 'users/user-123/gameState/current' }
      mockDoc.mockReturnValue(mockDocRef)
      mockSetDoc.mockResolvedValue(undefined)

      vi.doMock('./index', () => ({
        getFirestoreDb: () => ({ type: 'firestore' }),
        isFirebaseInitialized: () => true,
      }))

      const { saveGameStateToCloud } = await import('./firestore')
      const result = await saveGameStateToCloud('user-123', {
        grid: [[2, 4, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
        score: 100,
        highScore: 500,
        gameStatus: 'playing',
        highestTile: 128,
        moveCount: 10,
        startTime: Date.now(),
      })
      
      expect(result).toBe(true)
      expect(mockSetDoc).toHaveBeenCalled()
    })

    it('should return false on save error', async () => {
      const mockDocRef = { path: 'users/user-123/gameState/current' }
      mockDoc.mockReturnValue(mockDocRef)
      mockSetDoc.mockRejectedValue(new Error('Save error'))

      vi.doMock('./index', () => ({
        getFirestoreDb: () => ({ type: 'firestore' }),
        isFirebaseInitialized: () => true,
      }))

      const { saveGameStateToCloud } = await import('./firestore')
      const result = await saveGameStateToCloud('user-123', {
        grid: [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
        score: 0,
        highScore: 0,
        gameStatus: 'playing',
        highestTile: 0,
        moveCount: 0,
        startTime: null,
      })
      
      expect(result).toBe(false)
    })
  })

  describe('loadGameStateFromCloud', () => {
    it('should return null when Firebase is not initialized', async () => {
      vi.doMock('./index', () => ({
        getFirestoreDb: () => null,
        isFirebaseInitialized: () => false,
      }))

      const { loadGameStateFromCloud } = await import('./firestore')
      const result = await loadGameStateFromCloud('user-123')
      
      expect(result).toBeNull()
    })

    it('should return game state when document exists', async () => {
      const mockGameState = {
        grid: [[2, 4, 8, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
        score: 200,
        highScore: 1000,
        gameStatus: 'playing',
        highestTile: 256,
        moveCount: 25,
        startTime: 1234567890,
        lastUpdated: { seconds: 1234567890, nanoseconds: 0 },
      }

      const mockDocRef = { path: 'users/user-123/gameState/current' }
      mockDoc.mockReturnValue(mockDocRef)
      mockGetDoc.mockResolvedValue({
        exists: () => true,
        data: () => mockGameState,
      })

      vi.doMock('./index', () => ({
        getFirestoreDb: () => ({ type: 'firestore' }),
        isFirebaseInitialized: () => true,
      }))

      const { loadGameStateFromCloud } = await import('./firestore')
      const result = await loadGameStateFromCloud('user-123')
      
      expect(result).toEqual(mockGameState)
    })

    it('should return null when document does not exist', async () => {
      const mockDocRef = { path: 'users/user-123/gameState/current' }
      mockDoc.mockReturnValue(mockDocRef)
      mockGetDoc.mockResolvedValue({
        exists: () => false,
        data: () => null,
      })

      vi.doMock('./index', () => ({
        getFirestoreDb: () => ({ type: 'firestore' }),
        isFirebaseInitialized: () => true,
      }))

      const { loadGameStateFromCloud } = await import('./firestore')
      const result = await loadGameStateFromCloud('user-123')
      
      expect(result).toBeNull()
    })

    it('should return null on load error', async () => {
      const mockDocRef = { path: 'users/user-123/gameState/current' }
      mockDoc.mockReturnValue(mockDocRef)
      mockGetDoc.mockRejectedValue(new Error('Load error'))

      vi.doMock('./index', () => ({
        getFirestoreDb: () => ({ type: 'firestore' }),
        isFirebaseInitialized: () => true,
      }))

      const { loadGameStateFromCloud } = await import('./firestore')
      const result = await loadGameStateFromCloud('user-123')
      
      expect(result).toBeNull()
    })
  })

  describe('subscribeToGameState', () => {
    it('should return null when Firebase is not initialized', async () => {
      vi.doMock('./index', () => ({
        getFirestoreDb: () => null,
        isFirebaseInitialized: () => false,
      }))

      const callback = vi.fn()
      const { subscribeToGameState } = await import('./firestore')
      const result = subscribeToGameState('user-123', callback)
      
      expect(result).toBeNull()
    })

    it('should set up subscription when Firebase is initialized', async () => {
      const mockUnsubscribe = vi.fn()
      mockOnSnapshot.mockReturnValue(mockUnsubscribe)
      
      const mockDocRef = { path: 'users/user-123/gameState/current' }
      mockDoc.mockReturnValue(mockDocRef)

      vi.doMock('./index', () => ({
        getFirestoreDb: () => ({ type: 'firestore' }),
        isFirebaseInitialized: () => true,
      }))

      const callback = vi.fn()
      const { subscribeToGameState } = await import('./firestore')
      const unsubscribe = subscribeToGameState('user-123', callback)
      
      expect(mockOnSnapshot).toHaveBeenCalled()
      expect(unsubscribe).toBe(mockUnsubscribe)
    })
  })
})
