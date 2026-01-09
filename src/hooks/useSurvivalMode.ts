/**
 * Hook for Survival Mode Auto-Spawn
 * 
 * Handles auto-spawning tiles in Survival mode
 */

import { useEffect, useCallback } from 'react'
import { useAppDispatch, useAppSelector } from './index'
import { GameStatus, survivalAutoSpawn } from '../store/gameSlice'
import { useGameMode } from '../contexts/GameModeContext'

/**
 * Hook that handles auto-spawning in Survival mode
 * Listens for the survival-auto-spawn event and dispatches tile spawn
 */
export const useSurvivalMode = () => {
  const dispatch = useAppDispatch()
  const { mode } = useGameMode()
  const gameStatus = useAppSelector((state) => state.game.gameStatus)

  const handleAutoSpawn = useCallback(() => {
    if (mode !== 'survival') return
    if (gameStatus !== GameStatus.PLAYING && gameStatus !== GameStatus.ENDLESS) return

    // Dispatch the survivalAutoSpawn action to spawn a tile
    dispatch(survivalAutoSpawn())
  }, [mode, gameStatus, dispatch])

  useEffect(() => {
    const listener = () => handleAutoSpawn()
    window.addEventListener('survival-auto-spawn', listener)
    
    return () => {
      window.removeEventListener('survival-auto-spawn', listener)
    }
  }, [handleAutoSpawn])

  return {
    isActive: mode === 'survival',
  }
}

export default useSurvivalMode
