/**
 * Hook to track user statistics
 * Updates stats when games end (won or lost)
 */

import { useEffect, useRef } from 'react'
import { useAppSelector } from './index'
import { useAuth } from '../contexts'
import { GameStatus } from '../store/gameSlice'
import { updateUserStats } from '../firebase/userStats'

/**
 * Hook that tracks game statistics when games end
 * Works for both authenticated users (cloud) and guests (local)
 */
export const useStatsTracking = () => {
  const { user } = useAuth()
  const gameStatus = useAppSelector((state) => state.game.gameStatus)
  const score = useAppSelector((state) => state.game.score)
  const highestTile = useAppSelector((state) => state.game.highestTile)
  const moveCount = useAppSelector((state) => state.game.moveCount)
  const startTime = useAppSelector((state) => state.game.startTime)
  const prevStatusRef = useRef<GameStatus>(gameStatus)

  useEffect(() => {
    // Check if game just ended (won or lost)
    const gameJustEnded = 
      (gameStatus === GameStatus.WON || gameStatus === GameStatus.LOST) &&
      prevStatusRef.current !== GameStatus.WON &&
      prevStatusRef.current !== GameStatus.LOST

    // Update previous status
    const prevStatus = prevStatusRef.current
    prevStatusRef.current = gameStatus

    // Update stats if game just ended
    if (gameJustEnded) {
      // Calculate play time
      const playTimeSeconds = startTime 
        ? Math.floor((Date.now() - startTime) / 1000) 
        : 0

      // Determine if this was a win
      // Note: If status was ENDLESS before ending, it's still a loss
      const won = gameStatus === GameStatus.WON || 
        (prevStatus === GameStatus.ENDLESS && gameStatus === GameStatus.LOST && highestTile >= 2048)

      // Update stats
      updateUserStats(user?.uid || null, {
        score,
        won,
        highestTile,
        moveCount,
        playTimeSeconds,
      }).then(() => {
        console.info('User stats updated')
      }).catch((error) => {
        console.error('Failed to update user stats:', error)
      })
    }
  }, [gameStatus, user, score, highestTile, moveCount, startTime])
}

export default useStatsTracking
