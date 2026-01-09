import { useEffect, useRef, useCallback } from 'react'
import { useAppDispatch, useAppSelector } from './index'
import { moveUp, moveDown, moveLeft, moveRight, GameStatus } from '../store/gameSlice'
import { useInputDebounce } from './useInputDebounce'

// Minimum swipe distance threshold in pixels
const MIN_SWIPE_DISTANCE = 30

interface TouchPosition {
  x: number
  y: number
}

/**
 * Custom hook to handle touch swipe controls for mobile devices
 * Detects swipe gestures and triggers corresponding move actions
 * Includes 50ms debouncing to prevent double-swipe bugs on sensitive touch screens
 */
export const useTouchControls = (containerRef: React.RefObject<HTMLElement | null>) => {
  const dispatch = useAppDispatch()
  const gameStatus = useAppSelector((state) => state.game.gameStatus)
  const touchStartRef = useRef<TouchPosition | null>(null)
  const { shouldProcessInput } = useInputDebounce()

  const handleTouchStart = useCallback((event: TouchEvent) => {
    // Store the starting touch position
    const touch = event.touches[0]
    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
    }
  }, [])

  const handleTouchMove = useCallback((event: TouchEvent) => {
    // Prevent page scrolling while swiping on the game board
    if (touchStartRef.current) {
      event.preventDefault()
    }
  }, [])

  const handleTouchEnd = useCallback(
    (event: TouchEvent) => {
      // Disable controls when game is won or lost
      if (gameStatus === GameStatus.WON || gameStatus === GameStatus.LOST) {
        touchStartRef.current = null
        return
      }

      if (!touchStartRef.current) {
        return
      }

      const touch = event.changedTouches[0]
      const deltaX = touch.clientX - touchStartRef.current.x
      const deltaY = touch.clientY - touchStartRef.current.y

      const absDeltaX = Math.abs(deltaX)
      const absDeltaY = Math.abs(deltaY)

      // Only trigger if swipe distance exceeds threshold
      const maxDelta = Math.max(absDeltaX, absDeltaY)
      if (maxDelta < MIN_SWIPE_DISTANCE) {
        touchStartRef.current = null
        return
      }

      // Apply debouncing - ignore rapid successive swipes within 50ms
      if (!shouldProcessInput()) {
        touchStartRef.current = null
        return
      }

      // Determine swipe direction based on dominant axis
      if (absDeltaX > absDeltaY) {
        // Horizontal swipe
        if (deltaX > 0) {
          dispatch(moveRight())
        } else {
          dispatch(moveLeft())
        }
      } else {
        // Vertical swipe
        if (deltaY > 0) {
          dispatch(moveDown())
        } else {
          dispatch(moveUp())
        }
      }

      // Reset touch start position
      touchStartRef.current = null
    },
    [dispatch, gameStatus, shouldProcessInput]
  )

  useEffect(() => {
    const container = containerRef.current
    if (!container) {
      return
    }

    // Add touch event listeners with passive: false to allow preventDefault
    container.addEventListener('touchstart', handleTouchStart, { passive: true })
    container.addEventListener('touchmove', handleTouchMove, { passive: false })
    container.addEventListener('touchend', handleTouchEnd, { passive: true })

    return () => {
      container.removeEventListener('touchstart', handleTouchStart)
      container.removeEventListener('touchmove', handleTouchMove)
      container.removeEventListener('touchend', handleTouchEnd)
    }
  }, [containerRef, handleTouchStart, handleTouchMove, handleTouchEnd])
}

export default useTouchControls
