import { memo, useEffect, useRef } from 'react'
import { useAppSelector, useAppDispatch } from '../hooks'
import { initGame, continueEndless, GameStatus } from '../store/gameSlice'
import { useAccessibility } from '../contexts'
import ShareButton from './ShareButton'

/**
 * VictoryModal component - shown when player reaches 2048
 * Provides options to continue playing (endless mode) or start a new game
 */
const VictoryModal = memo(function VictoryModal() {
  const dispatch = useAppDispatch()
  const gameStatus = useAppSelector((state) => state.game.gameStatus)
  const score = useAppSelector((state) => state.game.score)
  const highestTile = useAppSelector((state) => state.game.highestTile)
  const { announce } = useAccessibility()
  const continueButtonRef = useRef<HTMLButtonElement>(null)

  // Announce victory and focus first button when modal opens
  useEffect(() => {
    if (gameStatus === GameStatus.WON) {
      announce(`Congratulations! You won with a score of ${score}! You can continue playing or start a new game.`, 'assertive')
      // Focus the continue button for keyboard accessibility
      setTimeout(() => {
        continueButtonRef.current?.focus()
      }, 100)
    }
  }, [gameStatus, score, announce])

  // Only show when game status is WON
  if (gameStatus !== GameStatus.WON) {
    return null
  }

  const handleContinue = () => {
    dispatch(continueEndless())
  }

  const handleNewGame = () => {
    dispatch(initGame())
  }

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-title"
    >
      {/* Overlay */}
      <div 
        className="absolute inset-0 bg-black bg-opacity-50 backdrop-blur-sm"
        aria-hidden="true"
      />
      
      {/* Modal content */}
      <div className="relative bg-game-bg rounded-xl shadow-2xl p-8 mx-4 max-w-sm w-full text-center animate-pop-in">
        {/* Trophy emoji */}
        <div className="text-6xl mb-4" aria-hidden="true">
          🏆
        </div>
        
        {/* Title */}
        <h2 
          id="victory-title"
          className="text-3xl font-bold text-tile-2048 mb-2"
        >
          You Win!
        </h2>
        
        {/* Congratulatory message */}
        <p className="text-text-dark mb-4">
          Congratulations! You reached 2048!
        </p>
        
        {/* Score display */}
        <div className="bg-game-board rounded-lg p-4 mb-6">
          <p className="text-sm text-tile-2 uppercase font-semibold">
            Final Score
          </p>
          <p className="text-3xl font-bold text-text-light">
            {score.toLocaleString()}
          </p>
        </div>
        
        {/* Action buttons */}
        <div className="flex flex-col gap-3">
          <button
            ref={continueButtonRef}
            onClick={handleContinue}
            className="
              w-full py-3 px-6 rounded-lg font-bold text-lg
              bg-tile-2048 text-text-light
              hover:bg-opacity-90 transition-all duration-150
              active:scale-95 focus:outline-none focus:ring-2 focus:ring-tile-64
            "
          >
            Continue Playing
          </button>
          
          {/* Share Button */}
          <ShareButton 
            score={score} 
            highestTile={highestTile} 
            isVictory={true}
            className="w-full"
          />
          
          <button
            onClick={handleNewGame}
            className="
              w-full py-3 px-6 rounded-lg font-bold text-lg
              bg-game-board text-text-light
              hover:bg-opacity-90 transition-all duration-150
              active:scale-95 focus:outline-none focus:ring-2 focus:ring-tile-64
            "
          >
            New Game
          </button>
        </div>
        
        {/* Hint */}
        <p className="text-xs text-text-dark opacity-60 mt-4">
          Continue to reach higher tiles like 4096!
        </p>
      </div>
    </div>
  )
})

export default VictoryModal
