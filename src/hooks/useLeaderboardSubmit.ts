/**
 * Hook to automatically submit scores to the leaderboard
 * Includes replay data for anti-cheat validation
 */

import { useEffect, useRef, useState, useCallback } from 'react'
import { useAppSelector } from './index'
import { useAuth } from '../contexts'
import { GameStatus } from '../store/gameSlice'
import { submitScore, type SubmissionResult } from '../firebase/leaderboard'
import { isFirebaseInitialized } from '../firebase'
import { buildGameReplay, type GameReplay } from '../utils/replay'

/**
 * Hook return type with submission status
 */
export interface UseLeaderboardSubmitResult {
  lastSubmission: SubmissionResult | null
  isSubmitting: boolean
  submitManually: () => Promise<SubmissionResult | null>
}

/**
 * Hook that submits scores to the leaderboard when a game ends
 * Includes replay data for anti-cheat validation
 * Only submits if user is authenticated and Firebase is configured
 */
export const useLeaderboardSubmit = (): UseLeaderboardSubmitResult => {
  const { user } = useAuth()
  const gameStatus = useAppSelector((state) => state.game.gameStatus)
  const score = useAppSelector((state) => state.game.score)
  const highestTile = useAppSelector((state) => state.game.highestTile)
  const replay = useAppSelector((state) => state.game.replay)
  const prevStatusRef = useRef<GameStatus>(gameStatus)
  
  const [lastSubmission, setLastSubmission] = useState<SubmissionResult | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  /**
   * Build replay data from current game state
   */
  const buildReplay = useCallback((): GameReplay => {
    return buildGameReplay(
      { seed: replay.seed, moves: replay.moves, rng: null as never },
      score,
      highestTile
    )
  }, [replay.seed, replay.moves, score, highestTile])

  /**
   * Submit score manually (e.g., from a button)
   */
  const submitManually = useCallback(async (): Promise<SubmissionResult | null> => {
    if (!user || !isFirebaseInitialized() || score <= 0) {
      return null
    }

    setIsSubmitting(true)
    try {
      const gameReplay = buildReplay()
      const result = await submitScore({
        userId: user.uid,
        displayName: user.displayName || 'Anonymous',
        photoURL: user.photoURL || undefined,
        score,
        highestTile,
        replay: gameReplay,
      })
      setLastSubmission(result)
      
      if (result.success) {
        console.info('Score submitted to leaderboard with replay validation')
      } else {
        console.warn('Score submission failed:', result.errorMessage)
      }
      
      return result
    } catch (error) {
      console.error('Failed to submit score:', error)
      const errorResult: SubmissionResult = {
        success: false,
        errorCode: 'FIREBASE_ERROR',
        errorMessage: error instanceof Error ? error.message : 'Unknown error'
      }
      setLastSubmission(errorResult)
      return errorResult
    } finally {
      setIsSubmitting(false)
    }
  }, [user, score, highestTile, buildReplay])

  useEffect(() => {
    // Check if game just ended (won or lost)
    const gameJustEnded = 
      (gameStatus === GameStatus.WON || gameStatus === GameStatus.LOST) &&
      prevStatusRef.current !== GameStatus.WON &&
      prevStatusRef.current !== GameStatus.LOST

    // Update previous status
    prevStatusRef.current = gameStatus

    // Submit score if game just ended and user is authenticated
    if (gameJustEnded && user && isFirebaseInitialized() && score > 0) {
      setIsSubmitting(true)
      
      const gameReplay = buildReplay()
      
      submitScore({
        userId: user.uid,
        displayName: user.displayName || 'Anonymous',
        photoURL: user.photoURL || undefined,
        score,
        highestTile,
        replay: gameReplay,
      }).then((result) => {
        setLastSubmission(result)
        setIsSubmitting(false)
        
        if (result.success) {
          console.info('Score submitted to leaderboard with replay validation')
        } else {
          console.warn('Score submission failed:', result.errorMessage)
        }
      }).catch((error) => {
        console.error('Failed to submit score:', error)
        setIsSubmitting(false)
        setLastSubmission({
          success: false,
          errorCode: 'FIREBASE_ERROR',
          errorMessage: error instanceof Error ? error.message : 'Unknown error'
        })
      })
    }
  }, [gameStatus, user, score, highestTile, buildReplay])

  return {
    lastSubmission,
    isSubmitting,
    submitManually,
  }
}

export default useLeaderboardSubmit
