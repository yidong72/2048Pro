/**
 * useSoundEffects Hook
 * 
 * Monitors game state changes and plays appropriate sound effects
 */

import { useEffect, useRef } from 'react'
import { useAppSelector } from './index'
import { useSound } from '../contexts/SoundContext'
import { GameStatus } from '../store/gameSlice'

/**
 * Hook that plays sound effects based on game state changes
 */
export const useSoundEffects = (): void => {
  const { playSound, soundEnabled } = useSound()
  
  // Game state
  const score = useAppSelector((state) => state.game.score)
  const moveCount = useAppSelector((state) => state.game.moveCount)
  const gameStatus = useAppSelector((state) => state.game.gameStatus)
  
  // Previous values to detect changes
  const prevScoreRef = useRef(score)
  const prevMoveCountRef = useRef(moveCount)
  const prevGameStatusRef = useRef(gameStatus)

  // Detect score changes (merges happened)
  useEffect(() => {
    if (!soundEnabled) return

    const scoreIncreased = score > prevScoreRef.current
    const moveHappened = moveCount > prevMoveCountRef.current

    // If move happened and score increased, tiles merged
    if (moveHappened && scoreIncreased) {
      playSound('merge')
    } 
    // If move happened but score didn't change, just slide
    else if (moveHappened && !scoreIncreased) {
      playSound('slide')
    }

    prevScoreRef.current = score
    prevMoveCountRef.current = moveCount
  }, [score, moveCount, soundEnabled, playSound])

  // Detect game status changes
  useEffect(() => {
    if (!soundEnabled) return

    const statusChanged = gameStatus !== prevGameStatusRef.current

    if (statusChanged) {
      if (gameStatus === GameStatus.WON) {
        playSound('victory')
      } else if (gameStatus === GameStatus.LOST) {
        playSound('gameOver')
      }
    }

    prevGameStatusRef.current = gameStatus
  }, [gameStatus, soundEnabled, playSound])
}

export default useSoundEffects
