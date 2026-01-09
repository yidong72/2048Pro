import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  saveGameState,
  loadGameState,
  saveHighScore,
  loadHighScore,
  saveGameStartTime,
  loadGameStartTime,
  clearGameData,
  STORAGE_KEYS,
  getHighScoreKey,
  loadAllHighScores,
  type GameModeType,
} from './storage'
import { GameStatus, type GameState } from '../store/gameSlice'

describe('storage utilities - TASK-008', () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear()
  })

  describe('saveGameState and loadGameState', () => {
    it('should save and load game state', () => {
      const state: GameState = {
        grid: [
          [2, 4, 0, 0],
          [0, 0, 0, 0],
          [0, 0, 0, 0],
          [0, 0, 0, 0],
        ],
        score: 100,
        highScore: 500,
        gameStatus: GameStatus.PLAYING,
        highestTile: 4,
        moveCount: 10,
      }

      saveGameState(state)
      const loaded = loadGameState()

      expect(loaded).not.toBeNull()
      expect(loaded?.grid).toEqual(state.grid)
      expect(loaded?.score).toBe(100)
      expect(loaded?.gameStatus).toBe(GameStatus.PLAYING)
      expect(loaded?.highestTile).toBe(4)
      expect(loaded?.moveCount).toBe(10)
    })

    it('should return null when no saved state', () => {
      const loaded = loadGameState()
      expect(loaded).toBeNull()
    })

    it('should handle localStorage errors gracefully', () => {
      // Mock localStorage to throw error
      const mockSetItem = vi.spyOn(Storage.prototype, 'setItem')
      mockSetItem.mockImplementation(() => {
        throw new Error('Storage quota exceeded')
      })

      const state: GameState = {
        grid: [[2, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
        score: 100,
        highScore: 500,
        gameStatus: GameStatus.PLAYING,
        highestTile: 2,
        moveCount: 5,
      }

      // Should not throw
      expect(() => saveGameState(state)).not.toThrow()

      mockSetItem.mockRestore()
    })
  })

  describe('saveHighScore and loadHighScore', () => {
    it('should save and load high score', () => {
      saveHighScore(5000)
      const loaded = loadHighScore()
      expect(loaded).toBe(5000)
    })

    it('should return 0 when no high score saved', () => {
      const loaded = loadHighScore()
      expect(loaded).toBe(0)
    })

    it('should persist high score independently', () => {
      saveHighScore(1000)
      clearGameData() // This clears game state but not high score
      expect(loadHighScore()).toBe(1000)
    })
  })

  describe('per-mode high scores - TASK-027', () => {
    it('should save and load high scores per game mode', () => {
      // Save different high scores for each mode
      saveHighScore(1000, 'classic')
      saveHighScore(2000, 'timeRush')
      saveHighScore(3000, 'survival')

      // Verify each mode has its own high score
      expect(loadHighScore('classic')).toBe(1000)
      expect(loadHighScore('timeRush')).toBe(2000)
      expect(loadHighScore('survival')).toBe(3000)
    })

    it('should default to classic mode for backward compatibility', () => {
      // Save using the old API (no mode specified)
      saveHighScore(5000)
      
      // Should be loadable with classic mode explicitly
      expect(loadHighScore('classic')).toBe(5000)
      // And also with no mode (defaults to classic)
      expect(loadHighScore()).toBe(5000)
    })

    it('should not affect other modes when saving to one mode', () => {
      // Set initial values
      saveHighScore(100, 'classic')
      saveHighScore(200, 'timeRush')
      saveHighScore(300, 'survival')

      // Update only timeRush
      saveHighScore(999, 'timeRush')

      // Verify other modes unchanged
      expect(loadHighScore('classic')).toBe(100)
      expect(loadHighScore('timeRush')).toBe(999)
      expect(loadHighScore('survival')).toBe(300)
    })

    it('should return 0 for modes with no saved score', () => {
      saveHighScore(1000, 'classic')
      
      // Other modes should return 0
      expect(loadHighScore('timeRush')).toBe(0)
      expect(loadHighScore('survival')).toBe(0)
    })
  })

  describe('getHighScoreKey', () => {
    it('should return base key for classic mode', () => {
      expect(getHighScoreKey('classic')).toBe(STORAGE_KEYS.HIGH_SCORE)
    })

    it('should return mode-specific key for timeRush', () => {
      expect(getHighScoreKey('timeRush')).toBe(`${STORAGE_KEYS.HIGH_SCORE}-timeRush`)
    })

    it('should return mode-specific key for survival', () => {
      expect(getHighScoreKey('survival')).toBe(`${STORAGE_KEYS.HIGH_SCORE}-survival`)
    })
  })

  describe('loadAllHighScores', () => {
    it('should load high scores for all modes', () => {
      saveHighScore(100, 'classic')
      saveHighScore(200, 'timeRush')
      saveHighScore(300, 'survival')

      const allScores = loadAllHighScores()

      expect(allScores).toEqual({
        classic: 100,
        timeRush: 200,
        survival: 300,
      })
    })

    it('should return 0 for modes without saved scores', () => {
      const allScores = loadAllHighScores()

      expect(allScores).toEqual({
        classic: 0,
        timeRush: 0,
        survival: 0,
      })
    })
  })

  describe('saveGameStartTime and loadGameStartTime', () => {
    it('should save and load game start time', () => {
      const timestamp = Date.now()
      saveGameStartTime(timestamp)
      const loaded = loadGameStartTime()
      expect(loaded).toBe(timestamp)
    })

    it('should return null when no start time saved', () => {
      const loaded = loadGameStartTime()
      expect(loaded).toBeNull()
    })
  })

  describe('clearGameData', () => {
    it('should clear game state but not high score', () => {
      const state: GameState = {
        grid: [[2, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
        score: 100,
        highScore: 500,
        gameStatus: GameStatus.PLAYING,
        highestTile: 2,
        moveCount: 5,
      }

      saveGameState(state)
      saveHighScore(500)
      saveGameStartTime(Date.now())

      clearGameData()

      expect(loadGameState()).toBeNull()
      expect(loadGameStartTime()).toBeNull()
      expect(loadHighScore()).toBe(500) // High score should persist
    })
  })

  describe('STORAGE_KEYS', () => {
    it('should have correct key values', () => {
      expect(STORAGE_KEYS.GAME_STATE).toBe('2048-pro-state')
      expect(STORAGE_KEYS.HIGH_SCORE).toBe('2048-pro-highscore')
      expect(STORAGE_KEYS.GAME_START_TIME).toBe('2048-pro-start-time')
    })
  })
})
