import type { Grid } from '../store/gameSlice'
import { cloneGrid, getEmptyCells } from './index'

/**
 * Spawns a new tile at a random empty position
 * 90% chance of 2, 10% chance of 4
 */
export const spawnTile = (grid: Grid): Grid => {
  const newGrid = cloneGrid(grid)
  const emptyCells = getEmptyCells(newGrid)
  
  if (emptyCells.length === 0) {
    return newGrid // No empty cells
  }
  
  // Pick a random empty cell
  const randomIndex = Math.floor(Math.random() * emptyCells.length)
  const [row, col] = emptyCells[randomIndex]
  
  // 90% chance of 2, 10% chance of 4
  const value = Math.random() < 0.9 ? 2 : 4
  newGrid[row][col] = value
  
  return newGrid
}

/**
 * Spawn a tile with a specific value for testing
 */
export const spawnTileWithValue = (grid: Grid, value: number): Grid => {
  const newGrid = cloneGrid(grid)
  const emptyCells = getEmptyCells(newGrid)
  
  if (emptyCells.length === 0) {
    return newGrid
  }
  
  const randomIndex = Math.floor(Math.random() * emptyCells.length)
  const [row, col] = emptyCells[randomIndex]
  newGrid[row][col] = value
  
  return newGrid
}

/**
 * Initialize a game with 2 random tiles
 * @param size - Grid size (3, 4, or 5). Defaults to 4.
 */
export const initializeGrid = (size: number = 4): Grid => {
  let grid: Grid = Array.from({ length: size }, () => Array(size).fill(0))
  grid = spawnTile(grid)
  grid = spawnTile(grid)
  return grid
}

/**
 * Result of a move operation
 */
export interface MoveResult {
  grid: Grid
  score: number
  moved: boolean
}

/**
 * Slide a single row to the left and merge tiles
 * Returns the new row and the score gained from merges
 */
const slideRowLeft = (row: number[]): { row: number[]; score: number } => {
  // Filter out zeros to get non-empty tiles
  const nonZero = row.filter(x => x !== 0)
  const result: number[] = []
  let score = 0
  
  let i = 0
  while (i < nonZero.length) {
    // Check if we can merge with next tile
    if (i + 1 < nonZero.length && nonZero[i] === nonZero[i + 1]) {
      // Merge tiles - only one merge per tile per move
      const merged = nonZero[i] * 2
      result.push(merged)
      score += merged
      i += 2 // Skip both merged tiles
    } else {
      result.push(nonZero[i])
      i++
    }
  }
  
  // Pad with zeros on the right
  while (result.length < row.length) {
    result.push(0)
  }
  
  return { row: result, score }
}

/**
 * Slide a row to the right and merge tiles
 */
const slideRowRight = (row: number[]): { row: number[]; score: number } => {
  // Reverse, slide left, reverse back
  const reversed = [...row].reverse()
  const { row: slid, score } = slideRowLeft(reversed)
  return { row: slid.reverse(), score }
}

/**
 * Rotate grid 90 degrees clockwise
 */
const rotateClockwise = (grid: Grid): Grid => {
  const n = grid.length
  const rotated: Grid = Array.from({ length: n }, () => Array(n).fill(0))
  
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      rotated[j][n - 1 - i] = grid[i][j]
    }
  }
  
  return rotated
}

/**
 * Rotate grid 90 degrees counter-clockwise
 */
const rotateCounterClockwise = (grid: Grid): Grid => {
  const n = grid.length
  const rotated: Grid = Array.from({ length: n }, () => Array(n).fill(0))
  
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      rotated[n - 1 - j][i] = grid[i][j]
    }
  }
  
  return rotated
}

/**
 * Move all tiles left
 */
export const moveLeft = (grid: Grid): MoveResult => {
  const newGrid: Grid = []
  let totalScore = 0
  
  for (let i = 0; i < grid.length; i++) {
    const { row, score } = slideRowLeft(grid[i])
    newGrid.push(row)
    totalScore += score
  }
  
  // Check if anything moved
  const moved = !gridsAreEqual(grid, newGrid)
  
  return { grid: newGrid, score: totalScore, moved }
}

/**
 * Move all tiles right
 */
export const moveRight = (grid: Grid): MoveResult => {
  const newGrid: Grid = []
  let totalScore = 0
  
  for (let i = 0; i < grid.length; i++) {
    const { row, score } = slideRowRight(grid[i])
    newGrid.push(row)
    totalScore += score
  }
  
  const moved = !gridsAreEqual(grid, newGrid)
  
  return { grid: newGrid, score: totalScore, moved }
}

/**
 * Move all tiles up
 */
export const moveUp = (grid: Grid): MoveResult => {
  // Rotate counter-clockwise, move left, rotate clockwise
  let rotated = rotateCounterClockwise(grid)
  const result = moveLeft(rotated)
  const newGrid = rotateClockwise(result.grid)
  
  const moved = !gridsAreEqual(grid, newGrid)
  
  return { grid: newGrid, score: result.score, moved }
}

/**
 * Move all tiles down
 */
export const moveDown = (grid: Grid): MoveResult => {
  // Rotate clockwise, move left, rotate counter-clockwise
  let rotated = rotateClockwise(grid)
  const result = moveLeft(rotated)
  const newGrid = rotateCounterClockwise(result.grid)
  
  const moved = !gridsAreEqual(grid, newGrid)
  
  return { grid: newGrid, score: result.score, moved }
}

/**
 * Check if two grids are equal
 */
const gridsAreEqual = (grid1: Grid, grid2: Grid): boolean => {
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
 * Check if any valid moves exist
 */
export const hasValidMoves = (grid: Grid): boolean => {
  // Check for empty cells
  if (getEmptyCells(grid).length > 0) {
    return true
  }
  
  // Check for adjacent cells with same value (horizontally)
  for (let i = 0; i < grid.length; i++) {
    for (let j = 0; j < grid[i].length - 1; j++) {
      if (grid[i][j] === grid[i][j + 1]) {
        return true
      }
    }
  }
  
  // Check for adjacent cells with same value (vertically)
  for (let i = 0; i < grid.length - 1; i++) {
    for (let j = 0; j < grid[i].length; j++) {
      if (grid[i][j] === grid[i + 1][j]) {
        return true
      }
    }
  }
  
  return false
}

/**
 * Check if the grid contains a 2048 tile
 */
export const hasWon = (grid: Grid): boolean => {
  return grid.some(row => row.some(cell => cell >= 2048))
}

/**
 * Get the highest tile value in the grid
 */
export const getHighestTile = (grid: Grid): number => {
  return Math.max(...grid.flat())
}
