import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock Firebase
vi.mock('firebase/firestore', () => ({
  doc: vi.fn(),
  setDoc: vi.fn(),
  getDoc: vi.fn(),
  updateDoc: vi.fn(),
  serverTimestamp: vi.fn(() => ({ seconds: 1704672000 })),
  increment: vi.fn((n) => ({ increment: n })),
  Timestamp: {
    now: vi.fn(() => ({ seconds: 1704672000, toDate: () => new Date() })),
  },
}))

vi.mock('./index', () => ({
  getFirestoreDb: vi.fn(() => null),
  isFirebaseInitialized: vi.fn(() => false),
}))

import {
  loadLocalStats,
  saveLocalStats,
  computeStats,
  resetLocalStats,
  UserStats,
} from './userStats'

describe('UserStats Service', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  describe('loadLocalStats', () => {
    it('returns default stats when localStorage is empty', () => {
      const stats = loadLocalStats()
      
      expect(stats).toEqual({
        gamesPlayed: 0,
        gamesWon: 0,
        totalScore: 0,
        bestScore: 0,
        bestScoreDate: null,
        highestTile: 0,
        totalMoves: 0,
        totalPlayTime: 0,
        lastPlayed: null,
      })
    })

    it('returns saved stats from localStorage', () => {
      const savedStats: UserStats = {
        gamesPlayed: 10,
        gamesWon: 3,
        totalScore: 50000,
        bestScore: 10000,
        bestScoreDate: null,
        highestTile: 2048,
        totalMoves: 500,
        totalPlayTime: 3600,
        lastPlayed: null,
      }
      
      localStorage.setItem('2048-pro-user-stats', JSON.stringify(savedStats))
      
      const stats = loadLocalStats()
      
      expect(stats).toEqual(savedStats)
    })

    it('returns default stats on parse error', () => {
      localStorage.setItem('2048-pro-user-stats', 'invalid json')
      
      const stats = loadLocalStats()
      
      expect(stats.gamesPlayed).toBe(0)
    })
  })

  describe('saveLocalStats', () => {
    it('saves stats to localStorage', () => {
      const stats: UserStats = {
        gamesPlayed: 5,
        gamesWon: 2,
        totalScore: 25000,
        bestScore: 8000,
        bestScoreDate: null,
        highestTile: 1024,
        totalMoves: 250,
        totalPlayTime: 1800,
        lastPlayed: null,
      }

      saveLocalStats(stats)

      const saved = localStorage.getItem('2048-pro-user-stats')
      expect(saved).toBeTruthy()
      expect(JSON.parse(saved!)).toEqual(stats)
    })
  })

  describe('computeStats', () => {
    it('computes win rate correctly', () => {
      const stats: UserStats = {
        gamesPlayed: 10,
        gamesWon: 3,
        totalScore: 50000,
        bestScore: 10000,
        bestScoreDate: null,
        highestTile: 2048,
        totalMoves: 500,
        totalPlayTime: 3600,
        lastPlayed: null,
      }

      const computed = computeStats(stats)

      expect(computed.winRate).toBe(30)
    })

    it('computes average score correctly', () => {
      const stats: UserStats = {
        gamesPlayed: 4,
        gamesWon: 1,
        totalScore: 20000,
        bestScore: 8000,
        bestScoreDate: null,
        highestTile: 1024,
        totalMoves: 200,
        totalPlayTime: 1200,
        lastPlayed: null,
      }

      const computed = computeStats(stats)

      expect(computed.averageScore).toBe(5000)
    })

    it('handles zero games played', () => {
      const stats: UserStats = {
        gamesPlayed: 0,
        gamesWon: 0,
        totalScore: 0,
        bestScore: 0,
        bestScoreDate: null,
        highestTile: 0,
        totalMoves: 0,
        totalPlayTime: 0,
        lastPlayed: null,
      }

      const computed = computeStats(stats)

      expect(computed.winRate).toBe(0)
      expect(computed.averageScore).toBe(0)
    })

    it('rounds win rate to 1 decimal', () => {
      const stats: UserStats = {
        gamesPlayed: 3,
        gamesWon: 1, // 33.333...%
        totalScore: 15000,
        bestScore: 6000,
        bestScoreDate: null,
        highestTile: 512,
        totalMoves: 150,
        totalPlayTime: 900,
        lastPlayed: null,
      }

      const computed = computeStats(stats)

      expect(computed.winRate).toBe(33.3)
    })
  })

  describe('resetLocalStats', () => {
    it('removes stats from localStorage', () => {
      const stats: UserStats = {
        gamesPlayed: 5,
        gamesWon: 2,
        totalScore: 25000,
        bestScore: 8000,
        bestScoreDate: null,
        highestTile: 1024,
        totalMoves: 250,
        totalPlayTime: 1800,
        lastPlayed: null,
      }

      saveLocalStats(stats)
      expect(localStorage.getItem('2048-pro-user-stats')).toBeTruthy()

      resetLocalStats()

      expect(localStorage.getItem('2048-pro-user-stats')).toBeNull()
    })
  })
})
