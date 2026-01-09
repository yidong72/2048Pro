import { useEffect, useCallback } from 'react'
import { useAppDispatch, useAppSelector } from './index'
import { moveUp, moveDown, moveLeft, moveRight, GameStatus } from '../store/gameSlice'
import { useInputDebounce } from './useInputDebounce'

/**
 * Custom hook to handle keyboard controls for the game
 * Supports Arrow keys and WASD
 * Includes 50ms debouncing to prevent double-input bugs
 */
export const useKeyboardControls = () => {
  const dispatch = useAppDispatch()
  const gameStatus = useAppSelector((state) => state.game.gameStatus)
  const { shouldProcessInput } = useInputDebounce()

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // Disable controls when game is won or lost (but allow in endless mode)
      if (gameStatus === GameStatus.WON || gameStatus === GameStatus.LOST) {
        return
      }

      // Map keys to actions
      const keyActions: Record<string, () => void> = {
        // Arrow keys
        ArrowUp: () => dispatch(moveUp()),
        ArrowDown: () => dispatch(moveDown()),
        ArrowLeft: () => dispatch(moveLeft()),
        ArrowRight: () => dispatch(moveRight()),
        // WASD keys
        w: () => dispatch(moveUp()),
        W: () => dispatch(moveUp()),
        s: () => dispatch(moveDown()),
        S: () => dispatch(moveDown()),
        a: () => dispatch(moveLeft()),
        A: () => dispatch(moveLeft()),
        d: () => dispatch(moveRight()),
        D: () => dispatch(moveRight()),
      }

      const action = keyActions[event.key]
      if (action) {
        // Prevent default scroll behavior for arrow keys
        event.preventDefault()
        
        // Apply debouncing - ignore rapid successive inputs within 50ms
        if (shouldProcessInput()) {
          action()
        }
      }
    },
    [dispatch, gameStatus, shouldProcessInput]
  )

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [handleKeyDown])
}

export default useKeyboardControls
