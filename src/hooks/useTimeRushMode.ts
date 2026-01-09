/**
 * Hook for Time Rush Mode
 * 
 * Tracks merges and updates timer with time bonuses
 */

import { useEffect, useRef } from 'react'
import { useAppSelector } from './index'
import { useGameMode } from '../contexts/GameModeContext'
import { GameStatus } from '../store/gameSlice'

/**
 * Hook that tracks merges and adds time bonuses in Time Rush mode
 */
export const useTimeRushMode = () => {
  const { mode, addMergeTime, pauseTimer, resumeTimer } = useGameMode()
  const gameStatus = useAppSelector((state) => state.game.gameStatus)
  const mergeCount = useAppSelector((state) => state.game.mergeCount)
  const prevMergeCountRef = useRef(mergeCount)

  // Track merge count changes and add time
  useEffect(() => {
    if (mode !== 'timeRush') return
    
    if (mergeCount > prevMergeCountRef.current) {
      addMergeTime(mergeCount)
    }
    prevMergeCountRef.current = mergeCount
  }, [mode, mergeCount, addMergeTime])

  // Pause/resume timer based on game status
  useEffect(() => {
    if (mode !== 'timeRush') return

    if (gameStatus === GameStatus.WON || gameStatus === GameStatus.LOST) {
      pauseTimer()
    } else if (gameStatus === GameStatus.PLAYING || gameStatus === GameStatus.ENDLESS) {
      resumeTimer()
    }
  }, [mode, gameStatus, pauseTimer, resumeTimer])

  return {
    isActive: mode === 'timeRush',
    mergeCount,
  }
}

export default useTimeRushMode
