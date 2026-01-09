import { memo, useEffect, useRef, useState, useMemo } from 'react'
import { useAppSelector } from '../hooks'
import { useAccessibility } from '../contexts'
import Tile from './Tile'
import type { Grid, GridSize } from '../store/gameSlice'

interface CellState {
  value: number
  isNew: boolean
  isMerged: boolean
  key: string
}

/**
 * GameBoard component - renders the NxN game grid
 * Supports 3x3, 4x4, and 5x5 grid sizes
 * Handles responsive layout and animations
 */

/**
 * Get row names for accessibility based on grid size
 */
const getRowNames = (gridSize: GridSize): string[] => {
  if (gridSize === 3) {
    return ['top', 'middle', 'bottom']
  } else if (gridSize === 5) {
    return ['top', 'upper', 'middle', 'lower', 'bottom']
  }
  return ['top', 'upper middle', 'lower middle', 'bottom']
}

/**
 * Get column names for accessibility based on grid size
 */
const getColNames = (gridSize: GridSize): string[] => {
  if (gridSize === 3) {
    return ['left', 'center', 'right']
  } else if (gridSize === 5) {
    return ['far left', 'left', 'center', 'right', 'far right']
  }
  return ['left', 'center-left', 'center-right', 'right']
}

/**
 * Get position description for accessibility
 */
const getPositionDescription = (rowIndex: number, colIndex: number, gridSize: GridSize): string => {
  const rowNames = getRowNames(gridSize)
  const colNames = getColNames(gridSize)
  return `${rowNames[rowIndex] || `row ${rowIndex + 1}`} ${colNames[colIndex] || `column ${colIndex + 1}`}`
}

const GameBoard = memo(function GameBoard() {
  const grid = useAppSelector((state) => state.game.grid)
  const gridSize = useAppSelector((state) => state.game.gridSize) as GridSize
  const moveCount = useAppSelector((state) => state.game.moveCount)
  const score = useAppSelector((state) => state.game.score)
  const [cellStates, setCellStates] = useState<CellState[][]>([])
  const prevGridRef = useRef<Grid | null>(null)
  const prevMoveCountRef = useRef<number>(0)
  const prevScoreRef = useRef<number>(score)
  const { announce } = useAccessibility()

  // Compute grid class based on size
  const gridColsClass = useMemo(() => {
    switch (gridSize) {
      case 3: return 'grid-cols-3'
      case 5: return 'grid-cols-5'
      default: return 'grid-cols-4'
    }
  }, [gridSize])

  // Track changes for animations and accessibility announcements
  useEffect(() => {
    const prevGrid = prevGridRef.current
    const prevMoveCount = prevMoveCountRef.current
    const prevScore = prevScoreRef.current

    const mergedTiles: { value: number; position: string }[] = []

    const newCellStates: CellState[][] = grid.map((row, rowIndex) =>
      row.map((value, colIndex) => {
        const prevValue = prevGrid?.[rowIndex]?.[colIndex] ?? 0
        const isNew = moveCount > prevMoveCount && value !== 0 && prevValue === 0
        const isMerged = moveCount > prevMoveCount && value !== 0 && value !== prevValue && prevValue !== 0

        // Track merged tiles for accessibility announcement
        if (isMerged) {
          mergedTiles.push({
            value,
            position: getPositionDescription(rowIndex, colIndex, gridSize),
          })
        }

        return {
          value,
          isNew,
          isMerged,
          key: `${rowIndex}-${colIndex}-${moveCount}-${value}`,
        }
      })
    )

    setCellStates(newCellStates)
    prevGridRef.current = grid.map(row => [...row])
    prevMoveCountRef.current = moveCount
    prevScoreRef.current = score

    // Announce merges to screen readers
    if (mergedTiles.length > 0 && moveCount > 0) {
      const scoreGain = score - prevScore
      if (mergedTiles.length === 1) {
        const tile = mergedTiles[0]
        announce(`Merged to ${tile.value} at ${tile.position}. Score increased by ${scoreGain}.`)
      } else {
        const values = mergedTiles.map(t => t.value).join(' and ')
        announce(`Multiple merges: ${values}. Score increased by ${scoreGain}.`)
      }
    }
  }, [grid, gridSize, moveCount, score, announce])

  // Initialize cell states on first render
  useEffect(() => {
    if (cellStates.length === 0 && grid.length > 0) {
      const initialStates: CellState[][] = grid.map((row, rowIndex) =>
        row.map((value, colIndex) => ({
          value,
          isNew: value !== 0,
          isMerged: false,
          key: `${rowIndex}-${colIndex}-0-${value}`,
        }))
      )
      setCellStates(initialStates)
      prevGridRef.current = grid.map(row => [...row])
    }
  }, [grid, cellStates.length])

  // Generate grid description for screen readers
  const gridDescription = cellStates.flat().filter(c => c.value > 0).length > 0
    ? `Game board with ${cellStates.flat().filter(c => c.value > 0).length} tiles`
    : 'Empty game board'

  return (
    <div 
      className="game-board-container w-full max-w-md mx-auto aspect-square"
      role="grid"
      aria-label={`2048 game board - ${gridSize}x${gridSize} grid`}
      aria-describedby="grid-description"
      tabIndex={0}
    >
      {/* Hidden description for screen readers */}
      <div id="grid-description" className="sr-only">
        {gridDescription}. Use arrow keys or WASD to move tiles.
      </div>
      
      <div className="bg-game-board rounded-lg p-3 md:p-4 w-full h-full">
        <div className={`grid ${gridColsClass} gap-2 md:gap-3 w-full h-full`} role="row">
          {cellStates.flat().map((cell, index) => {
            const rowIndex = Math.floor(index / gridSize)
            const colIndex = index % gridSize
            const position = getPositionDescription(rowIndex, colIndex, gridSize)
            
            return (
              <div 
                key={cell.key}
                className="aspect-square"
                role="gridcell"
                aria-label={cell.value > 0 ? `${cell.value} at ${position}` : `Empty cell at ${position}`}
              >
                <Tile
                  value={cell.value}
                  isNew={cell.isNew}
                  isMerged={cell.isMerged}
                  gridSize={gridSize}
                />
              </div>
            )
          })}
          {/* Fallback empty cells if cellStates not initialized */}
          {cellStates.length === 0 &&
            Array.from({ length: gridSize * gridSize }).map((_, index) => (
              <div
                key={`empty-${index}`}
                className="aspect-square bg-game-cell rounded-md"
                role="gridcell"
                aria-label="Empty cell"
              />
            ))}
        </div>
      </div>
    </div>
  )
})

export default GameBoard
