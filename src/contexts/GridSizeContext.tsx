/**
 * Grid Size Context
 * 
 * Manages the grid size setting (3x3, 4x4, 5x5) for different difficulty levels
 */

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react'

/**
 * Available grid sizes
 */
export type GridSize = 3 | 4 | 5

/**
 * Grid size labels for UI
 */
export const GRID_SIZE_LABELS: Record<GridSize, string> = {
  3: '3×3 (Easy)',
  4: '4×4 (Classic)',
  5: '5×5 (Hard)',
}

/**
 * Storage key for grid size
 */
const GRID_SIZE_STORAGE_KEY = '2048-pro-grid-size'

/**
 * Grid size context interface
 */
interface GridSizeContextType {
  gridSize: GridSize
  setGridSize: (size: GridSize) => void
}

const GridSizeContext = createContext<GridSizeContextType | undefined>(undefined)

/**
 * Load grid size from localStorage
 */
const loadGridSize = (): GridSize => {
  try {
    const saved = localStorage.getItem(GRID_SIZE_STORAGE_KEY)
    if (saved) {
      const size = parseInt(saved, 10)
      if (size === 3 || size === 4 || size === 5) {
        return size
      }
    }
  } catch (error) {
    console.error('Failed to load grid size:', error)
  }
  return 4 // Default to classic 4x4
}

/**
 * Save grid size to localStorage
 */
const saveGridSize = (size: GridSize): void => {
  try {
    localStorage.setItem(GRID_SIZE_STORAGE_KEY, String(size))
  } catch (error) {
    console.error('Failed to save grid size:', error)
  }
}

/**
 * Provider component for grid size management
 */
export const GridSizeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [gridSize, setGridSizeState] = useState<GridSize>(() => loadGridSize())

  const setGridSize = useCallback((size: GridSize) => {
    setGridSizeState(size)
    saveGridSize(size)
  }, [])

  return (
    <GridSizeContext.Provider value={{ gridSize, setGridSize }}>
      {children}
    </GridSizeContext.Provider>
  )
}

/**
 * Hook to access grid size context
 */
export const useGridSize = (): GridSizeContextType => {
  const context = useContext(GridSizeContext)
  if (context === undefined) {
    throw new Error('useGridSize must be used within a GridSizeProvider')
  }
  return context
}

export default GridSizeContext
