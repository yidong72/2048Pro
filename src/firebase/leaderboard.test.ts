import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// Mock Firebase modules
vi.mock('firebase/firestore', () => ({
  collection: vi.fn(),
  doc: vi.fn(),
  setDoc: vi.fn(),
  getDoc: vi.fn(),
  getDocs: vi.fn(),
  query: vi.fn(),
  orderBy: vi.fn(),
  limit: vi.fn(),
  where: vi.fn(),
  onSnapshot: vi.fn(),
  serverTimestamp: vi.fn(() => ({ seconds: 1704672000 })),
}))

vi.mock('./index', () => ({
  getFirestoreDb: vi.fn(() => ({})),
  isFirebaseInitialized: vi.fn(() => true),
}))

// Mock the replay validation
vi.mock('../utils/replay', () => ({
  validateReplay: vi.fn(() => ({ valid: true, simulatedScore: 1000, claimedScore: 1000 })),
}))

import {
  fetchLeaderboard,
  submitScore,
  getUserRank,
  checkRateLimit,
  getRemainingSubmissions,
  LeaderboardEntry,
  LeaderboardPeriod,
} from './leaderboard'
import { getFirestoreDb, isFirebaseInitialized } from './index'
import { collection, doc, setDoc, getDoc, getDocs, query, orderBy, limit, where } from 'firebase/firestore'
import { validateReplay } from '../utils/replay'

describe('Leaderboard Service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('fetchLeaderboard', () => {
    it('returns empty array when Firebase is not initialized', async () => {
      vi.mocked(isFirebaseInitialized).mockReturnValue(false)

      const result = await fetchLeaderboard('daily')
      
      expect(result).toEqual([])
    })

    it('returns empty array when no scores exist', async () => {
      vi.mocked(isFirebaseInitialized).mockReturnValue(true)
      vi.mocked(getFirestoreDb).mockReturnValue({} as any)
      vi.mocked(collection).mockReturnValue({} as any)
      vi.mocked(query).mockReturnValue({} as any)
      vi.mocked(getDocs).mockResolvedValue({
        docs: [],
      } as any)

      const result = await fetchLeaderboard('daily')
      
      expect(result).toEqual([])
    })

    it('returns entries with ranks', async () => {
      vi.mocked(isFirebaseInitialized).mockReturnValue(true)
      vi.mocked(getFirestoreDb).mockReturnValue({} as any)
      vi.mocked(collection).mockReturnValue({} as any)
      vi.mocked(query).mockReturnValue({} as any)
      vi.mocked(getDocs).mockResolvedValue({
        docs: [
          {
            id: 'user1',
            data: () => ({
              userId: 'user1',
              displayName: 'Player 1',
              score: 5000,
              highestTile: 2048,
              achievedAt: { seconds: 1704672000 },
            }),
          },
          {
            id: 'user2',
            data: () => ({
              userId: 'user2',
              displayName: 'Player 2',
              score: 3000,
              highestTile: 1024,
              achievedAt: { seconds: 1704672000 },
            }),
          },
        ],
      } as any)

      const result = await fetchLeaderboard('allTime', 100)
      
      expect(result).toHaveLength(2)
      expect(result[0].rank).toBe(1)
      expect(result[0].displayName).toBe('Player 1')
      expect(result[0].score).toBe(5000)
      expect(result[1].rank).toBe(2)
      expect(result[1].displayName).toBe('Player 2')
    })
  })

  describe('submitScore', () => {
    it('returns error when Firebase is not initialized', async () => {
      vi.mocked(isFirebaseInitialized).mockReturnValue(false)

      const result = await submitScore({
        userId: 'test',
        displayName: 'Test',
        score: 1000,
        highestTile: 512,
      })
      
      expect(result.success).toBe(false)
      expect(result.errorCode).toBe('NOT_INITIALIZED')
    })

    it('submits score to all periods', async () => {
      vi.mocked(isFirebaseInitialized).mockReturnValue(true)
      vi.mocked(getFirestoreDb).mockReturnValue({} as any)
      vi.mocked(collection).mockReturnValue({} as any)
      vi.mocked(doc).mockReturnValue({} as any)
      vi.mocked(getDoc).mockResolvedValue({
        exists: () => false,
      } as any)
      vi.mocked(setDoc).mockResolvedValue(undefined)

      const result = await submitScore({
        userId: 'test-user-unique-1',
        displayName: 'Test Player',
        score: 5000,
        highestTile: 2048,
      })
      
      expect(result.success).toBe(true)
      // Should call setDoc for daily, weekly, and allTime
      expect(setDoc).toHaveBeenCalledTimes(3)
    })

    it('does not update if existing score is higher', async () => {
      vi.mocked(isFirebaseInitialized).mockReturnValue(true)
      vi.mocked(getFirestoreDb).mockReturnValue({} as any)
      vi.mocked(collection).mockReturnValue({} as any)
      vi.mocked(doc).mockReturnValue({} as any)
      vi.mocked(getDoc).mockResolvedValue({
        exists: () => true,
        data: () => ({ score: 10000 }), // Higher existing score
      } as any)
      vi.mocked(setDoc).mockResolvedValue(undefined)

      const result = await submitScore({
        userId: 'test-user-unique-2',
        displayName: 'Test Player',
        score: 5000,
        highestTile: 1024,
      })
      
      expect(result.success).toBe(true)
      // Should not call setDoc since existing scores are higher
      expect(setDoc).not.toHaveBeenCalled()
    })

    it('validates replay when provided', async () => {
      vi.mocked(isFirebaseInitialized).mockReturnValue(true)
      vi.mocked(getFirestoreDb).mockReturnValue({} as any)
      vi.mocked(collection).mockReturnValue({} as any)
      vi.mocked(doc).mockReturnValue({} as any)
      vi.mocked(getDoc).mockResolvedValue({
        exists: () => false,
      } as any)
      vi.mocked(setDoc).mockResolvedValue(undefined)
      vi.mocked(validateReplay).mockReturnValue({ valid: true, simulatedScore: 5000, claimedScore: 5000 })

      const result = await submitScore({
        userId: 'test-user-unique-3',
        displayName: 'Test Player',
        score: 5000,
        highestTile: 2048,
        replay: {
          initialSeed: 12345,
          moves: 'LLUURR',
          finalScore: 5000,
          highestTile: 2048,
          timestamp: Date.now(),
        },
      })
      
      expect(result.success).toBe(true)
      expect(validateReplay).toHaveBeenCalled()
    })

    it('rejects invalid replay', async () => {
      vi.mocked(isFirebaseInitialized).mockReturnValue(true)
      vi.mocked(validateReplay).mockReturnValue({
        valid: false,
        simulatedScore: 100,
        claimedScore: 99999,
        errorMessage: 'Score mismatch',
      })

      const result = await submitScore({
        userId: 'test-user-unique-4',
        displayName: 'Test Player',
        score: 99999,
        highestTile: 2048,
        replay: {
          initialSeed: 12345,
          moves: 'L',
          finalScore: 99999,
          highestTile: 2048,
          timestamp: Date.now(),
        },
      })
      
      expect(result.success).toBe(false)
      expect(result.errorCode).toBe('VALIDATION_FAILED')
    })
  })

  describe('getUserRank', () => {
    it('returns null when Firebase is not initialized', async () => {
      vi.mocked(isFirebaseInitialized).mockReturnValue(false)

      const result = await getUserRank('test-user', 'allTime')
      
      expect(result).toBe(null)
    })

    it('returns null when user has no score', async () => {
      vi.mocked(isFirebaseInitialized).mockReturnValue(true)
      vi.mocked(getFirestoreDb).mockReturnValue({} as any)
      vi.mocked(collection).mockReturnValue({} as any)
      vi.mocked(doc).mockReturnValue({} as any)
      vi.mocked(getDoc).mockResolvedValue({
        exists: () => false,
      } as any)

      const result = await getUserRank('test-user', 'allTime')
      
      expect(result).toBe(null)
    })

    it('returns correct rank for user', async () => {
      vi.mocked(isFirebaseInitialized).mockReturnValue(true)
      vi.mocked(getFirestoreDb).mockReturnValue({} as any)
      vi.mocked(collection).mockReturnValue({} as any)
      vi.mocked(doc).mockReturnValue({} as any)
      vi.mocked(getDoc).mockResolvedValue({
        exists: () => true,
        data: () => ({ score: 5000 }),
      } as any)
      vi.mocked(query).mockReturnValue({} as any)
      vi.mocked(getDocs).mockResolvedValue({
        size: 4, // 4 users have higher scores
      } as any)

      const result = await getUserRank('test-user', 'allTime')
      
      expect(result).toBe(5) // 4 + 1
    })
  })

  describe('Rate Limiting', () => {
    it('allows submissions under the limit', () => {
      const userId = 'rate-test-user-1'
      
      // First submission should be allowed
      expect(checkRateLimit(userId)).toBe(true)
      expect(getRemainingSubmissions(userId)).toBe(10)
    })

    it('tracks remaining submissions correctly', async () => {
      vi.mocked(isFirebaseInitialized).mockReturnValue(true)
      vi.mocked(getFirestoreDb).mockReturnValue({} as any)
      vi.mocked(collection).mockReturnValue({} as any)
      vi.mocked(doc).mockReturnValue({} as any)
      vi.mocked(getDoc).mockResolvedValue({
        exists: () => false,
      } as any)
      vi.mocked(setDoc).mockResolvedValue(undefined)
      vi.mocked(validateReplay).mockReturnValue({ valid: true, simulatedScore: 100, claimedScore: 100 })

      const userId = 'rate-test-user-2'
      
      // Submit once
      await submitScore({
        userId,
        displayName: 'Test',
        score: 100,
        highestTile: 8,
      })

      // Should have 9 remaining
      expect(getRemainingSubmissions(userId)).toBe(9)
    })

    it('blocks submissions after limit exceeded', async () => {
      vi.mocked(isFirebaseInitialized).mockReturnValue(true)
      vi.mocked(getFirestoreDb).mockReturnValue({} as any)
      vi.mocked(collection).mockReturnValue({} as any)
      vi.mocked(doc).mockReturnValue({} as any)
      vi.mocked(getDoc).mockResolvedValue({
        exists: () => false,
      } as any)
      vi.mocked(setDoc).mockResolvedValue(undefined)

      const userId = 'rate-test-user-3'
      
      // Submit 10 times (the limit)
      for (let i = 0; i < 10; i++) {
        await submitScore({
          userId,
          displayName: 'Test',
          score: 100 + i,
          highestTile: 8,
        })
      }

      // 11th submission should be rate limited
      const result = await submitScore({
        userId,
        displayName: 'Test',
        score: 200,
        highestTile: 16,
      })

      expect(result.success).toBe(false)
      expect(result.errorCode).toBe('RATE_LIMITED')
    })
  })
})
