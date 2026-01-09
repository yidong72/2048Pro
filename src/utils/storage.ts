import type { GameState } from '../store/gameSlice'

// Game mode type for storage
export type GameModeType = 'classic' | 'timeRush' | 'survival'

// Storage keys for localStorage
export const STORAGE_KEYS = {
  GAME_STATE: '2048-pro-state',
  HIGH_SCORE: '2048-pro-highscore',
  GAME_START_TIME: '2048-pro-start-time',
} as const

/**
 * Get the storage key for a mode-specific high score
 */
export const getHighScoreKey = (mode: GameModeType): string => {
  // For backward compatibility, classic mode uses the base key
  if (mode === 'classic') {
    return STORAGE_KEYS.HIGH_SCORE
  }
  return `${STORAGE_KEYS.HIGH_SCORE}-${mode}`
}

/**
 * Save game state to localStorage
 */
export const saveGameState = (state: GameState): void => {
  try {
    const serializedState = JSON.stringify({
      grid: state.grid,
      gridSize: state.gridSize,
      score: state.score,
      gameStatus: state.gameStatus,
      highestTile: state.highestTile,
      moveCount: state.moveCount,
    })
    localStorage.setItem(STORAGE_KEYS.GAME_STATE, serializedState)
  } catch (error) {
    console.error('Failed to save game state:', error)
  }
}

/**
 * Load game state from localStorage
 */
export const loadGameState = (): Partial<GameState> | null => {
  try {
    const serializedState = localStorage.getItem(STORAGE_KEYS.GAME_STATE)
    if (!serializedState) {
      return null
    }
    return JSON.parse(serializedState)
  } catch (error) {
    console.error('Failed to load game state:', error)
    return null
  }
}

/**
 * Save high score to localStorage
 * @param highScore - The high score value to save
 * @param mode - The game mode (defaults to 'classic' for backward compatibility)
 */
export const saveHighScore = (highScore: number, mode: GameModeType = 'classic'): void => {
  try {
    const key = getHighScoreKey(mode)
    localStorage.setItem(key, String(highScore))
  } catch (error) {
    console.error('Failed to save high score:', error)
  }
}

/**
 * Load high score from localStorage
 * @param mode - The game mode (defaults to 'classic' for backward compatibility)
 */
export const loadHighScore = (mode: GameModeType = 'classic'): number => {
  try {
    const key = getHighScoreKey(mode)
    const highScore = localStorage.getItem(key)
    return highScore ? parseInt(highScore, 10) : 0
  } catch (error) {
    console.error('Failed to load high score:', error)
    return 0
  }
}

/**
 * Load all high scores for all modes
 */
export const loadAllHighScores = (): Record<GameModeType, number> => {
  return {
    classic: loadHighScore('classic'),
    timeRush: loadHighScore('timeRush'),
    survival: loadHighScore('survival'),
  }
}

/**
 * Save game start time to localStorage
 */
export const saveGameStartTime = (timestamp: number): void => {
  try {
    localStorage.setItem(STORAGE_KEYS.GAME_START_TIME, String(timestamp))
  } catch (error) {
    console.error('Failed to save game start time:', error)
  }
}

/**
 * Load game start time from localStorage
 */
export const loadGameStartTime = (): number | null => {
  try {
    const timestamp = localStorage.getItem(STORAGE_KEYS.GAME_START_TIME)
    return timestamp ? parseInt(timestamp, 10) : null
  } catch (error) {
    console.error('Failed to load game start time:', error)
    return null
  }
}

/**
 * Clear all game data from localStorage
 */
export const clearGameData = (): void => {
  try {
    localStorage.removeItem(STORAGE_KEYS.GAME_STATE)
    localStorage.removeItem(STORAGE_KEYS.GAME_START_TIME)
    // Note: We don't clear HIGH_SCORE as it should persist
  } catch (error) {
    console.error('Failed to clear game data:', error)
  }
}
