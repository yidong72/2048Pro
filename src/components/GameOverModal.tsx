import { memo, useMemo, useEffect, useRef } from 'react'
import { useAppSelector, useAppDispatch } from '../hooks'
import { initGame, GameStatus } from '../store/gameSlice'
import { useAccessibility } from '../contexts'
import ShareButton from './ShareButton'

/**
 * Format time elapsed in a human-readable format
 */
const formatTimeElapsed = (milliseconds: number): string => {
  const seconds = Math.floor(milliseconds / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)

  if (hours > 0) {
    const remainingMinutes = minutes % 60
    return `${hours}h ${remainingMinutes}m`
  }
  
  if (minutes > 0) {
    const remainingSeconds = seconds % 60
    return `${minutes}m ${remainingSeconds}s`
  }
  
  return `${seconds}s`
}

/**
 * GameOverModal component - shown when no moves remain
 * Displays game statistics and option to start a new game
 */
const GameOverModal = memo(function GameOverModal() {
  const dispatch = useAppDispatch()
  const gameStatus = useAppSelector((state) => state.game.gameStatus)
  const score = useAppSelector((state) => state.game.score)
  const highScore = useAppSelector((state) => state.game.highScore)
  const highestTile = useAppSelector((state) => state.game.highestTile)
  const moveCount = useAppSelector((state) => state.game.moveCount)
  const startTime = useAppSelector((state) => state.game.startTime)
  const { announce } = useAccessibility()
  const tryAgainButtonRef = useRef<HTMLButtonElement>(null)

  // Calculate time elapsed
  const timeElapsed = useMemo(() => {
    if (!startTime) return 'N/A'
    const elapsed = Date.now() - startTime
    return formatTimeElapsed(elapsed)
  }, [startTime])

  // Determine if this was a new high score
  const isNewHighScore = score === highScore && score > 0

  // Announce game over and focus button when modal opens
  useEffect(() => {
    if (gameStatus === GameStatus.LOST) {
      const message = isNewHighScore
        ? `Game over! New high score: ${score}! Highest tile: ${highestTile}. Total moves: ${moveCount}.`
        : `Game over! Final score: ${score}. Highest tile: ${highestTile}. Total moves: ${moveCount}.`
      announce(message, 'assertive')
      // Focus the try again button for keyboard accessibility
      setTimeout(() => {
        tryAgainButtonRef.current?.focus()
      }, 100)
    }
  }, [gameStatus, score, highestTile, moveCount, isNewHighScore, announce])

  // Only show when game status is LOST
  if (gameStatus !== GameStatus.LOST) {
    return null
  }

  const handleNewGame = () => {
    dispatch(initGame())
  }

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
    >
      {/* Overlay */}
      <div 
        className="absolute inset-0 bg-black bg-opacity-50 backdrop-blur-sm"
        aria-hidden="true"
      />
      
      {/* Modal content */}
      <div className="relative bg-game-bg rounded-xl shadow-2xl p-8 mx-4 max-w-sm w-full text-center animate-pop-in">
        {/* Game Over emoji */}
        <div className="text-6xl mb-4" aria-hidden="true">
          😔
        </div>
        
        {/* Title */}
        <h2 
          id="gameover-title"
          className="text-3xl font-bold text-tile-64 mb-2"
        >
          Game Over
        </h2>
        
        {/* Message */}
        <p className="text-text-dark mb-4">
          No more moves available!
        </p>
        
        {/* Statistics Grid */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          {/* Final Score */}
          <div className="bg-game-board rounded-lg p-3">
            <p className="text-xs text-tile-2 uppercase font-semibold">
              Final Score
            </p>
            <p className="text-xl font-bold text-text-light">
              {score.toLocaleString()}
            </p>
            {isNewHighScore && (
              <span className="text-xs text-tile-2048 font-bold">
                🎉 New Best!
              </span>
            )}
          </div>
          
          {/* Highest Tile */}
          <div className="bg-game-board rounded-lg p-3">
            <p className="text-xs text-tile-2 uppercase font-semibold">
              Highest Tile
            </p>
            <p className="text-xl font-bold text-text-light">
              {highestTile.toLocaleString()}
            </p>
          </div>
          
          {/* Total Moves */}
          <div className="bg-game-board rounded-lg p-3">
            <p className="text-xs text-tile-2 uppercase font-semibold">
              Total Moves
            </p>
            <p className="text-xl font-bold text-text-light">
              {moveCount.toLocaleString()}
            </p>
          </div>
          
          {/* Time Elapsed */}
          <div className="bg-game-board rounded-lg p-3">
            <p className="text-xs text-tile-2 uppercase font-semibold">
              Time Played
            </p>
            <p className="text-xl font-bold text-text-light">
              {timeElapsed}
            </p>
          </div>
        </div>
        
        {/* Action buttons */}
        <div className="flex flex-col gap-3">
          {/* Try Again button */}
          <button
            ref={tryAgainButtonRef}
            onClick={handleNewGame}
            className="
              w-full py-3 px-6 rounded-lg font-bold text-lg
              bg-tile-64 text-text-light
              hover:bg-opacity-90 transition-all duration-150
              active:scale-95 focus:outline-none focus:ring-2 focus:ring-tile-2048
            "
          >
            Try Again
          </button>
          
          {/* Share Button */}
          <ShareButton 
            score={score} 
            highestTile={highestTile} 
            isVictory={false}
            className="w-full"
          />
        </div>
        
        {/* High score reminder */}
        <p className="text-xs text-text-dark opacity-60 mt-4">
          Best Score: {highScore.toLocaleString()}
        </p>
      </div>
    </div>
  )
})

export default GameOverModal
