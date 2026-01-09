import { useEffect, useRef } from 'react'
import { useAppSelector, useAppDispatch } from './index'
import {
  saveGameState,
  saveHighScore,
  saveGameStartTime,
  loadHighScore,
  type GameModeType,
} from '../utils/storage'
import { GameStatus, setHighScore } from '../store/gameSlice'
import { useGameMode } from '../contexts/GameModeContext'

/**
 * Custom hook to persist game state to localStorage
 * Saves state after each move and updates high score when it changes
 * High scores are tracked separately per game mode
 */
export const useGamePersistence = () => {
  const dispatch = useAppDispatch()
  const gameState = useAppSelector((state) => state.game)
  const { mode } = useGameMode()
  const isFirstRender = useRef(true)
  const previousModeRef = useRef<GameModeType | null>(null)

  // Load high score for current mode on mount and when mode changes
  useEffect(() => {
    // Load on initial mount or when mode changes
    if (previousModeRef.current === null || previousModeRef.current !== mode) {
      const modeHighScore = loadHighScore(mode)
      dispatch(setHighScore(modeHighScore))
      previousModeRef.current = mode
    }
  }, [mode, dispatch])

  // Save game state whenever it changes (but not on initial render)
  useEffect(() => {
    // Skip initial render to avoid overwriting loaded state
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }

    // Save current game state
    saveGameState(gameState)

    // Save high score separately for persistence (per mode)
    saveHighScore(gameState.highScore, mode)

    // Save start time if it exists
    if (gameState.startTime) {
      saveGameStartTime(gameState.startTime)
    }
  }, [
    gameState.grid,
    gameState.score,
    gameState.highScore,
    gameState.gameStatus,
    gameState.moveCount,
    gameState.startTime,
    mode,
  ])

  // Return current state for convenience
  return {
    isSaved: !isFirstRender.current,
    currentMode: mode,
  }
}

export default useGamePersistence
