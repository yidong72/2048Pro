/**
 * Replay System for Score Validation and Anti-Cheat
 * 
 * This module provides:
 * - Seeded random number generator for reproducible game simulations
 * - Move logging for replay strings
 * - Game simulation for score validation
 */

import type { Grid } from '../store/gameSlice'
import { cloneGrid, getEmptyCells } from './index'

/**
 * Move direction types for replay
 */
export type MoveDirection = 'L' | 'R' | 'U' | 'D'

/**
 * Replay data structure sent with score submission
 */
export interface GameReplay {
  initialSeed: number
  moves: string
  finalScore: number
  highestTile: number
  timestamp: number
}

/**
 * Result of replay validation
 */
export interface ValidationResult {
  valid: boolean
  simulatedScore: number
  claimedScore: number
  errorMessage?: string
}

/**
 * Seeded Pseudo-Random Number Generator
 * Uses a Linear Congruential Generator (LCG) for reproducibility
 * Same seed will always produce the same sequence of random numbers
 */
export class SeededRandom {
  private seed: number

  constructor(seed: number) {
    this.seed = seed % 2147483647
    if (this.seed <= 0) {
      this.seed += 2147483646
    }
  }

  /**
   * Generate next random number between 0 and 1
   */
  next(): number {
    // LCG parameters (same as MINSTD)
    this.seed = (this.seed * 16807) % 2147483647
    return (this.seed - 1) / 2147483646
  }

  /**
   * Generate a random integer in range [0, max)
   */
  nextInt(max: number): number {
    return Math.floor(this.next() * max)
  }

  /**
   * Get the current seed (for saving game state)
   */
  getSeed(): number {
    return this.seed
  }
}

/**
 * Generate a random seed based on current time and Math.random
 */
export const generateSeed = (): number => {
  return Math.floor(Math.random() * 2147483646) + 1
}

/**
 * Spawn a tile using seeded random for reproducibility
 * 90% chance of 2, 10% chance of 4
 */
export const spawnTileSeeded = (grid: Grid, rng: SeededRandom): Grid => {
  const newGrid = cloneGrid(grid)
  const emptyCells = getEmptyCells(newGrid)
  
  if (emptyCells.length === 0) {
    return newGrid
  }
  
  // Pick random empty cell using seeded RNG
  const randomIndex = rng.nextInt(emptyCells.length)
  const [row, col] = emptyCells[randomIndex]
  
  // 90% chance of 2, 10% chance of 4 using seeded RNG
  const value = rng.next() < 0.9 ? 2 : 4
  newGrid[row][col] = value
  
  return newGrid
}

/**
 * Initialize a grid with seeded random for reproducibility
 * @param rng - The seeded random number generator
 * @param size - Grid size (3, 4, or 5). Defaults to 4.
 */
export const initializeGridSeeded = (rng: SeededRandom, size: number = 4): Grid => {
  let grid: Grid = Array.from({ length: size }, () => Array(size).fill(0))
  grid = spawnTileSeeded(grid, rng)
  grid = spawnTileSeeded(grid, rng)
  return grid
}

/**
 * Slide a single row to the left and merge tiles
 * Returns the new row and the score gained from merges
 */
const slideRowLeft = (row: number[]): { row: number[]; score: number; merged: boolean } => {
  const nonZero = row.filter(x => x !== 0)
  const result: number[] = []
  let score = 0
  let merged = false
  
  let i = 0
  while (i < nonZero.length) {
    if (i + 1 < nonZero.length && nonZero[i] === nonZero[i + 1]) {
      const mergedValue = nonZero[i] * 2
      result.push(mergedValue)
      score += mergedValue
      merged = true
      i += 2
    } else {
      result.push(nonZero[i])
      i++
    }
  }
  
  while (result.length < row.length) {
    result.push(0)
  }
  
  return { row: result, score, merged }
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
 * Move result for simulation
 */
interface SimMoveResult {
  grid: Grid
  score: number
  moved: boolean
  merged: boolean
}

/**
 * Simulate move left
 */
const simulateMoveLeft = (grid: Grid): SimMoveResult => {
  const newGrid: Grid = []
  let totalScore = 0
  let anyMerged = false
  
  for (let i = 0; i < grid.length; i++) {
    const { row, score, merged } = slideRowLeft(grid[i])
    newGrid.push(row)
    totalScore += score
    if (merged) anyMerged = true
  }
  
  return { grid: newGrid, score: totalScore, moved: !gridsAreEqual(grid, newGrid), merged: anyMerged }
}

/**
 * Simulate move right
 */
const simulateMoveRight = (grid: Grid): SimMoveResult => {
  const newGrid: Grid = []
  let totalScore = 0
  let anyMerged = false
  
  for (let i = 0; i < grid.length; i++) {
    const reversed = [...grid[i]].reverse()
    const { row, score, merged } = slideRowLeft(reversed)
    newGrid.push(row.reverse())
    totalScore += score
    if (merged) anyMerged = true
  }
  
  return { grid: newGrid, score: totalScore, moved: !gridsAreEqual(grid, newGrid), merged: anyMerged }
}

/**
 * Simulate move up
 */
const simulateMoveUp = (grid: Grid): SimMoveResult => {
  const rotated = rotateCounterClockwise(grid)
  const result = simulateMoveLeft(rotated)
  const newGrid = rotateClockwise(result.grid)
  return { ...result, grid: newGrid, moved: !gridsAreEqual(grid, newGrid) }
}

/**
 * Simulate move down
 */
const simulateMoveDown = (grid: Grid): SimMoveResult => {
  const rotated = rotateClockwise(grid)
  const result = simulateMoveLeft(rotated)
  const newGrid = rotateCounterClockwise(result.grid)
  return { ...result, grid: newGrid, moved: !gridsAreEqual(grid, newGrid) }
}

/**
 * Apply a single move direction to the grid
 */
const applyMove = (grid: Grid, direction: MoveDirection): SimMoveResult => {
  switch (direction) {
    case 'L': return simulateMoveLeft(grid)
    case 'R': return simulateMoveRight(grid)
    case 'U': return simulateMoveUp(grid)
    case 'D': return simulateMoveDown(grid)
    default: throw new Error(`Invalid move direction: ${direction}`)
  }
}

/**
 * Get the highest tile value in the grid
 */
const getHighestTile = (grid: Grid): number => {
  return Math.max(...grid.flat())
}

/**
 * Simulate a full game from a replay
 * @param replay - The replay data containing seed and moves
 * @returns The simulated final score and highest tile
 */
export const simulateGame = (replay: GameReplay): { score: number; highestTile: number } => {
  const rng = new SeededRandom(replay.initialSeed)
  let grid = initializeGridSeeded(rng)
  let score = 0
  
  // Apply each move from the replay string
  for (const moveChar of replay.moves) {
    const direction = moveChar as MoveDirection
    if (!['L', 'R', 'U', 'D'].includes(direction)) {
      continue // Skip invalid characters
    }
    
    const result = applyMove(grid, direction)
    
    if (result.moved) {
      grid = result.grid
      score += result.score
      // Spawn new tile after valid move
      grid = spawnTileSeeded(grid, rng)
    }
  }
  
  return { score, highestTile: getHighestTile(grid) }
}

/**
 * Validate a game replay against claimed score
 * @param replay - The replay data to validate
 * @returns Validation result with details
 */
export const validateReplay = (replay: GameReplay): ValidationResult => {
  try {
    // Validate replay data structure
    if (!replay.initialSeed || typeof replay.initialSeed !== 'number') {
      return {
        valid: false,
        simulatedScore: 0,
        claimedScore: replay.finalScore,
        errorMessage: 'Invalid or missing seed'
      }
    }
    
    if (typeof replay.moves !== 'string') {
      return {
        valid: false,
        simulatedScore: 0,
        claimedScore: replay.finalScore,
        errorMessage: 'Invalid or missing moves'
      }
    }
    
    // Simulate the game
    const simulated = simulateGame(replay)
    
    // Check if scores match exactly
    const valid = simulated.score === replay.finalScore
    
    return {
      valid,
      simulatedScore: simulated.score,
      claimedScore: replay.finalScore,
      errorMessage: valid ? undefined : `Score mismatch: simulated ${simulated.score}, claimed ${replay.finalScore}`
    }
  } catch (error) {
    return {
      valid: false,
      simulatedScore: 0,
      claimedScore: replay.finalScore,
      errorMessage: `Validation error: ${error instanceof Error ? error.message : 'Unknown error'}`
    }
  }
}

/**
 * Create a new game replay tracker
 */
export interface ReplayTracker {
  seed: number
  moves: string
  rng: SeededRandom
}

/**
 * Initialize a new replay tracker for a game session
 */
export const createReplayTracker = (seed?: number): ReplayTracker => {
  const actualSeed = seed ?? generateSeed()
  return {
    seed: actualSeed,
    moves: '',
    rng: new SeededRandom(actualSeed)
  }
}

/**
 * Add a move to the replay tracker
 */
export const addMoveToReplay = (tracker: ReplayTracker, direction: MoveDirection): void => {
  tracker.moves += direction
}

/**
 * Build a GameReplay from the tracker and final game state
 */
export const buildGameReplay = (
  tracker: ReplayTracker,
  finalScore: number,
  highestTile: number
): GameReplay => {
  return {
    initialSeed: tracker.seed,
    moves: tracker.moves,
    finalScore,
    highestTile,
    timestamp: Date.now()
  }
}
