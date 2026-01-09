// Utility functions for the 2048 game

// Re-export game logic functions
export * from './gameLogic'

// Re-export replay/anti-cheat functions
export * from './replay'

/**
 * Deep clone a 2D array (grid)
 */
export const cloneGrid = <T>(grid: T[][]): T[][] => {
  return grid.map(row => [...row])
}

/**
 * Check if two grids are equal
 */
export const gridsEqual = (grid1: number[][], grid2: number[][]): boolean => {
  for (let i = 0; i < grid1.length; i++) {
    for (let j = 0; j < grid1[i].length; j++) {
      if (grid1[i][j] !== grid2[i][j]) {
        return false
      }
    }
  }
  return true
}

/**
 * Get all empty cell positions in the grid
 */
export const getEmptyCells = (grid: number[][]): Array<[number, number]> => {
  const emptyCells: Array<[number, number]> = []
  for (let row = 0; row < grid.length; row++) {
    for (let col = 0; col < grid[row].length; col++) {
      if (grid[row][col] === 0) {
        emptyCells.push([row, col])
      }
    }
  }
  return emptyCells
}

/**
 * Get the maximum value in the grid
 */
export const getMaxTile = (grid: number[][]): number => {
  return Math.max(...grid.flat())
}
