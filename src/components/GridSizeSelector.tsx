/**
 * GridSizeSelector component
 * 
 * Allows users to select between 3x3, 4x4, and 5x5 grid sizes
 */

import { memo, useCallback } from 'react'
import { useAppDispatch, useAppSelector } from '../hooks'
import { setGridSize as setGridSizeAction, GameStatus, GridSize } from '../store/gameSlice'

/**
 * Grid size labels for UI
 */
const GRID_SIZE_OPTIONS: { size: GridSize; label: string; description: string }[] = [
  { size: 3, label: '3×3', description: 'Easy' },
  { size: 4, label: '4×4', description: 'Classic' },
  { size: 5, label: '5×5', description: 'Hard' },
]

/**
 * GridSizeSelector component
 * Shows grid size options and allows changing (starts new game)
 */
const GridSizeSelector = memo(function GridSizeSelector() {
  const dispatch = useAppDispatch()
  const currentGridSize = useAppSelector((state) => state.game.gridSize)
  const gameStatus = useAppSelector((state) => state.game.gameStatus)
  const moveCount = useAppSelector((state) => state.game.moveCount)

  const handleSizeChange = useCallback((size: GridSize) => {
    if (size === currentGridSize) return
    
    // If game is in progress, confirm before changing
    const isGameInProgress = moveCount > 0 && 
      (gameStatus === GameStatus.PLAYING || gameStatus === GameStatus.ENDLESS)
    
    if (isGameInProgress) {
      const confirmed = window.confirm(
        `Changing grid size will start a new game. Your current progress will be lost.\n\nSwitch to ${size}×${size}?`
      )
      if (!confirmed) return
    }
    
    // Update grid size (this will also start a new game)
    dispatch(setGridSizeAction(size))
    
    // Also save to localStorage for persistence
    try {
      localStorage.setItem('2048-pro-grid-size', String(size))
    } catch (error) {
      console.error('Failed to save grid size:', error)
    }
  }, [currentGridSize, gameStatus, moveCount, dispatch])

  return (
    <div className="grid-size-selector">
      <div className="flex gap-2 justify-center">
        {GRID_SIZE_OPTIONS.map(({ size, label, description }) => (
          <button
            key={size}
            onClick={() => handleSizeChange(size)}
            className={`
              px-3 py-2 rounded-lg font-semibold text-sm
              transition-all duration-150
              ${currentGridSize === size
                ? 'bg-tile-2048 text-text-light'
                : 'bg-game-board text-text-light hover:bg-opacity-80'
              }
              active:scale-95 focus:outline-none focus:ring-2 focus:ring-tile-64
            `}
            aria-pressed={currentGridSize === size}
            aria-label={`${label} grid - ${description}`}
          >
            <span className="block text-lg">{label}</span>
            <span className="block text-xs opacity-75">{description}</span>
          </button>
        ))}
      </div>
    </div>
  )
})

export default GridSizeSelector
