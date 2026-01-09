import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  spawnTile,
  spawnTileWithValue,
  initializeGrid,
  moveLeft,
  moveRight,
  moveUp,
  moveDown,
  hasValidMoves,
  hasWon,
  getHighestTile,
} from './gameLogic'
import type { Grid } from '../store/gameSlice'

describe('gameLogic', () => {
  describe('spawnTile', () => {
    it('should spawn a tile in an empty cell', () => {
      const grid: Grid = [
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      
      const newGrid = spawnTile(grid)
      const nonZeroCount = newGrid.flat().filter(x => x !== 0).length
      
      expect(nonZeroCount).toBe(1)
    })

    it('should spawn either 2 or 4', () => {
      const grid: Grid = [
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      
      const newGrid = spawnTile(grid)
      const spawnedValue = newGrid.flat().find(x => x !== 0)
      
      expect([2, 4]).toContain(spawnedValue)
    })

    it('should not modify grid if no empty cells', () => {
      const grid: Grid = [
        [2, 4, 8, 16],
        [32, 64, 128, 256],
        [512, 1024, 2048, 4096],
        [2, 4, 8, 16],
      ]
      
      const newGrid = spawnTile(grid)
      
      expect(newGrid).toEqual(grid)
    })

    it('should follow 90/10 probability distribution approximately', () => {
      // Run 100 spawns and check distribution
      let twos = 0
      let fours = 0
      
      for (let i = 0; i < 100; i++) {
        const grid: Grid = [
          [0, 0, 0, 0],
          [0, 0, 0, 0],
          [0, 0, 0, 0],
          [0, 0, 0, 0],
        ]
        const newGrid = spawnTile(grid)
        const value = newGrid.flat().find(x => x !== 0)
        if (value === 2) twos++
        else if (value === 4) fours++
      }
      
      // Allow for ±15 variance (should be ~90 2s and ~10 4s)
      expect(twos).toBeGreaterThan(70)
      expect(twos).toBeLessThan(100)
      expect(fours).toBeGreaterThan(0)
      expect(fours).toBeLessThan(30)
    })
  })

  describe('initializeGrid', () => {
    it('should create a 4x4 grid with 2 tiles', () => {
      const grid = initializeGrid()
      
      expect(grid.length).toBe(4)
      grid.forEach(row => expect(row.length).toBe(4))
      
      const nonZeroCount = grid.flat().filter(x => x !== 0).length
      expect(nonZeroCount).toBe(2)
    })
  })

  describe('moveLeft', () => {
    it('should slide tiles to the left', () => {
      const grid: Grid = [
        [0, 0, 0, 2],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      
      const result = moveLeft(grid)
      
      expect(result.grid[0]).toEqual([2, 0, 0, 0])
      expect(result.moved).toBe(true)
      expect(result.score).toBe(0)
    })

    it('should merge adjacent equal tiles', () => {
      const grid: Grid = [
        [2, 2, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      
      const result = moveLeft(grid)
      
      expect(result.grid[0]).toEqual([4, 0, 0, 0])
      expect(result.score).toBe(4)
      expect(result.moved).toBe(true)
    })

    it('should merge only once per tile per move (2+2+2+2 -> 4+4)', () => {
      const grid: Grid = [
        [2, 2, 2, 2],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      
      const result = moveLeft(grid)
      
      expect(result.grid[0]).toEqual([4, 4, 0, 0])
      expect(result.score).toBe(8) // 4 + 4
    })

    it('should return moved=false when grid unchanged', () => {
      const grid: Grid = [
        [2, 4, 8, 16],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      
      const result = moveLeft(grid)
      
      expect(result.grid[0]).toEqual([2, 4, 8, 16])
      expect(result.moved).toBe(false)
    })

    it('should handle multiple rows correctly', () => {
      const grid: Grid = [
        [2, 2, 0, 0],
        [4, 0, 4, 0],
        [8, 8, 8, 8],
        [2, 4, 8, 16],
      ]
      
      const result = moveLeft(grid)
      
      expect(result.grid[0]).toEqual([4, 0, 0, 0])
      expect(result.grid[1]).toEqual([8, 0, 0, 0])
      expect(result.grid[2]).toEqual([16, 16, 0, 0])
      expect(result.grid[3]).toEqual([2, 4, 8, 16])
      expect(result.score).toBe(4 + 8 + 16 + 16)
    })
  })

  describe('moveRight', () => {
    it('should slide tiles to the right', () => {
      const grid: Grid = [
        [2, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      
      const result = moveRight(grid)
      
      expect(result.grid[0]).toEqual([0, 0, 0, 2])
      expect(result.moved).toBe(true)
    })

    it('should merge tiles to the right', () => {
      const grid: Grid = [
        [0, 0, 2, 2],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      
      const result = moveRight(grid)
      
      expect(result.grid[0]).toEqual([0, 0, 0, 4])
      expect(result.score).toBe(4)
    })

    it('should merge only once per tile per move to the right', () => {
      const grid: Grid = [
        [2, 2, 2, 2],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      
      const result = moveRight(grid)
      
      expect(result.grid[0]).toEqual([0, 0, 4, 4])
      expect(result.score).toBe(8)
    })
  })

  describe('moveUp', () => {
    it('should slide tiles up', () => {
      const grid: Grid = [
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [2, 0, 0, 0],
      ]
      
      const result = moveUp(grid)
      
      expect(result.grid[0][0]).toBe(2)
      expect(result.grid[3][0]).toBe(0)
      expect(result.moved).toBe(true)
    })

    it('should merge tiles vertically upward', () => {
      const grid: Grid = [
        [2, 0, 0, 0],
        [2, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      
      const result = moveUp(grid)
      
      expect(result.grid[0][0]).toBe(4)
      expect(result.grid[1][0]).toBe(0)
      expect(result.score).toBe(4)
    })

    it('should merge only once per tile per move vertically', () => {
      const grid: Grid = [
        [2, 0, 0, 0],
        [2, 0, 0, 0],
        [2, 0, 0, 0],
        [2, 0, 0, 0],
      ]
      
      const result = moveUp(grid)
      
      expect(result.grid[0][0]).toBe(4)
      expect(result.grid[1][0]).toBe(4)
      expect(result.grid[2][0]).toBe(0)
      expect(result.grid[3][0]).toBe(0)
      expect(result.score).toBe(8)
    })
  })

  describe('moveDown', () => {
    it('should slide tiles down', () => {
      const grid: Grid = [
        [2, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      
      const result = moveDown(grid)
      
      expect(result.grid[3][0]).toBe(2)
      expect(result.grid[0][0]).toBe(0)
      expect(result.moved).toBe(true)
    })

    it('should merge tiles vertically downward', () => {
      const grid: Grid = [
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [2, 0, 0, 0],
        [2, 0, 0, 0],
      ]
      
      const result = moveDown(grid)
      
      expect(result.grid[3][0]).toBe(4)
      expect(result.grid[2][0]).toBe(0)
      expect(result.score).toBe(4)
    })

    it('should merge only once per tile per move vertically down', () => {
      const grid: Grid = [
        [2, 0, 0, 0],
        [2, 0, 0, 0],
        [2, 0, 0, 0],
        [2, 0, 0, 0],
      ]
      
      const result = moveDown(grid)
      
      expect(result.grid[3][0]).toBe(4)
      expect(result.grid[2][0]).toBe(4)
      expect(result.grid[1][0]).toBe(0)
      expect(result.grid[0][0]).toBe(0)
      expect(result.score).toBe(8)
    })
  })

  describe('hasValidMoves', () => {
    it('should return true when empty cells exist', () => {
      const grid: Grid = [
        [2, 4, 8, 16],
        [32, 64, 128, 256],
        [512, 1024, 0, 4096],
        [2, 4, 8, 16],
      ]
      
      expect(hasValidMoves(grid)).toBe(true)
    })

    it('should return true when adjacent horizontal cells can merge', () => {
      const grid: Grid = [
        [2, 2, 8, 16],
        [32, 64, 128, 256],
        [512, 1024, 2048, 4096],
        [4, 8, 16, 32],
      ]
      
      expect(hasValidMoves(grid)).toBe(true)
    })

    it('should return true when adjacent vertical cells can merge', () => {
      const grid: Grid = [
        [2, 4, 8, 16],
        [2, 64, 128, 256],
        [512, 1024, 2048, 4096],
        [4, 8, 16, 32],
      ]
      
      expect(hasValidMoves(grid)).toBe(true)
    })

    it('should return false when no moves possible', () => {
      const grid: Grid = [
        [2, 4, 2, 4],
        [4, 2, 4, 2],
        [2, 4, 2, 4],
        [4, 2, 4, 2],
      ]
      
      expect(hasValidMoves(grid)).toBe(false)
    })
  })

  describe('hasWon', () => {
    it('should return false when no 2048 tile', () => {
      const grid: Grid = [
        [2, 4, 8, 16],
        [32, 64, 128, 256],
        [512, 1024, 0, 0],
        [0, 0, 0, 0],
      ]
      
      expect(hasWon(grid)).toBe(false)
    })

    it('should return true when 2048 tile exists', () => {
      const grid: Grid = [
        [2, 4, 8, 16],
        [32, 64, 128, 256],
        [512, 1024, 2048, 0],
        [0, 0, 0, 0],
      ]
      
      expect(hasWon(grid)).toBe(true)
    })

    it('should return true for tiles greater than 2048', () => {
      const grid: Grid = [
        [2, 4, 8, 16],
        [32, 64, 128, 256],
        [512, 1024, 4096, 0],
        [0, 0, 0, 0],
      ]
      
      expect(hasWon(grid)).toBe(true)
    })
  })

  describe('getHighestTile', () => {
    it('should return the highest tile value', () => {
      const grid: Grid = [
        [2, 4, 8, 16],
        [32, 64, 128, 256],
        [512, 1024, 2048, 0],
        [0, 0, 0, 0],
      ]
      
      expect(getHighestTile(grid)).toBe(2048)
    })

    it('should return 0 for empty grid', () => {
      const grid: Grid = [
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      
      expect(getHighestTile(grid)).toBe(0)
    })
  })

  describe('game over detection - TASK-007', () => {
    it('should detect game over with alternating 2,4 pattern (no merges possible)', () => {
      const grid: Grid = [
        [2, 4, 2, 4],
        [4, 2, 4, 2],
        [2, 4, 2, 4],
        [4, 2, 4, 2],
      ]
      
      expect(hasValidMoves(grid)).toBe(false)
    })

    it('should not be game over when horizontal merge possible', () => {
      const grid: Grid = [
        [2, 2, 4, 8],
        [4, 8, 16, 32],
        [2, 4, 8, 16],
        [4, 8, 16, 32],
      ]
      
      expect(hasValidMoves(grid)).toBe(true)
    })

    it('should not be game over when vertical merge possible', () => {
      const grid: Grid = [
        [2, 4, 8, 16],
        [2, 8, 16, 32],
        [4, 16, 32, 64],
        [8, 32, 64, 128],
      ]
      
      expect(hasValidMoves(grid)).toBe(true)
    })

    it('should not be game over when empty cell exists', () => {
      const grid: Grid = [
        [2, 4, 8, 16],
        [32, 64, 128, 256],
        [512, 1024, 0, 4096],
        [2, 4, 8, 16],
      ]
      
      expect(hasValidMoves(grid)).toBe(true)
    })

    it('should detect game over with various non-mergeable patterns', () => {
      // Different pattern that still has no merges
      const grid: Grid = [
        [2, 4, 8, 16],
        [32, 64, 128, 256],
        [2, 4, 8, 16],
        [32, 64, 128, 256],
      ]
      
      expect(hasValidMoves(grid)).toBe(false)
    })
  })

  describe('complex move scenarios', () => {
    it('should handle [2,2,0,0] + moveLeft = [4,0,0,0]', () => {
      const grid: Grid = [
        [2, 2, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      
      const result = moveLeft(grid)
      expect(result.grid[0]).toEqual([4, 0, 0, 0])
    })

    it('should handle [2,2,2,2] + moveLeft = [4,4,0,0]', () => {
      const grid: Grid = [
        [2, 2, 2, 2],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      
      const result = moveLeft(grid)
      expect(result.grid[0]).toEqual([4, 4, 0, 0])
    })

    it('should handle [4,2,2,0] + moveLeft = [4,4,0,0]', () => {
      const grid: Grid = [
        [4, 2, 2, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      
      const result = moveLeft(grid)
      expect(result.grid[0]).toEqual([4, 4, 0, 0])
    })

    it('should handle [0,2,2,4] + moveRight = [0,0,4,4]', () => {
      const grid: Grid = [
        [0, 2, 2, 4],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      
      const result = moveRight(grid)
      expect(result.grid[0]).toEqual([0, 0, 4, 4])
    })
  })

  describe('3x3 grid size', () => {
    it('should initialize a 3x3 grid with 2 tiles', () => {
      const grid = initializeGrid(3)
      
      expect(grid.length).toBe(3)
      grid.forEach(row => expect(row.length).toBe(3))
      
      const nonZeroCount = grid.flat().filter(x => x !== 0).length
      expect(nonZeroCount).toBe(2)
    })

    it('should slide tiles left correctly in 3x3', () => {
      const grid: Grid = [
        [0, 0, 2],
        [0, 0, 0],
        [0, 0, 0],
      ]
      
      const result = moveLeft(grid)
      
      expect(result.grid[0]).toEqual([2, 0, 0])
      expect(result.moved).toBe(true)
      expect(result.score).toBe(0)
    })

    it('should merge tiles correctly in 3x3', () => {
      const grid: Grid = [
        [2, 2, 0],
        [0, 0, 0],
        [0, 0, 0],
      ]
      
      const result = moveLeft(grid)
      
      expect(result.grid[0]).toEqual([4, 0, 0])
      expect(result.score).toBe(4)
      expect(result.moved).toBe(true)
    })

    it('should handle multiple merges in 3x3', () => {
      const grid: Grid = [
        [2, 2, 2],
        [0, 0, 0],
        [0, 0, 0],
      ]
      
      const result = moveLeft(grid)
      
      expect(result.grid[0]).toEqual([4, 2, 0])
      expect(result.score).toBe(4)
    })

    it('should slide tiles right correctly in 3x3', () => {
      const grid: Grid = [
        [2, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
      ]
      
      const result = moveRight(grid)
      
      expect(result.grid[0]).toEqual([0, 0, 2])
      expect(result.moved).toBe(true)
    })

    it('should merge tiles to the right in 3x3', () => {
      const grid: Grid = [
        [0, 2, 2],
        [0, 0, 0],
        [0, 0, 0],
      ]
      
      const result = moveRight(grid)
      
      expect(result.grid[0]).toEqual([0, 0, 4])
      expect(result.score).toBe(4)
    })

    it('should slide tiles up correctly in 3x3', () => {
      const grid: Grid = [
        [0, 0, 0],
        [0, 0, 0],
        [2, 0, 0],
      ]
      
      const result = moveUp(grid)
      
      expect(result.grid[0][0]).toBe(2)
      expect(result.grid[2][0]).toBe(0)
      expect(result.moved).toBe(true)
    })

    it('should merge tiles vertically upward in 3x3', () => {
      const grid: Grid = [
        [2, 0, 0],
        [2, 0, 0],
        [0, 0, 0],
      ]
      
      const result = moveUp(grid)
      
      expect(result.grid[0][0]).toBe(4)
      expect(result.grid[1][0]).toBe(0)
      expect(result.score).toBe(4)
    })

    it('should slide tiles down correctly in 3x3', () => {
      const grid: Grid = [
        [2, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
      ]
      
      const result = moveDown(grid)
      
      expect(result.grid[2][0]).toBe(2)
      expect(result.grid[0][0]).toBe(0)
      expect(result.moved).toBe(true)
    })

    it('should merge tiles vertically downward in 3x3', () => {
      const grid: Grid = [
        [0, 0, 0],
        [2, 0, 0],
        [2, 0, 0],
      ]
      
      const result = moveDown(grid)
      
      expect(result.grid[2][0]).toBe(4)
      expect(result.grid[1][0]).toBe(0)
      expect(result.score).toBe(4)
    })

    it('should detect valid moves in 3x3', () => {
      const grid: Grid = [
        [2, 4, 8],
        [16, 0, 32],
        [64, 128, 256],
      ]
      
      expect(hasValidMoves(grid)).toBe(true)
    })

    it('should detect game over in 3x3 when no moves possible', () => {
      const grid: Grid = [
        [2, 4, 2],
        [4, 2, 4],
        [2, 4, 2],
      ]
      
      expect(hasValidMoves(grid)).toBe(false)
    })

    it('should handle complex 3x3 move scenario', () => {
      const grid: Grid = [
        [2, 2, 2],
        [4, 0, 4],
        [8, 8, 0],
      ]
      
      const result = moveLeft(grid)
      
      expect(result.grid[0]).toEqual([4, 2, 0])
      expect(result.grid[1]).toEqual([8, 0, 0])
      expect(result.grid[2]).toEqual([16, 0, 0])
      expect(result.score).toBe(4 + 8 + 16)
    })
  })

  describe('5x5 grid size', () => {
    it('should initialize a 5x5 grid with 2 tiles', () => {
      const grid = initializeGrid(5)
      
      expect(grid.length).toBe(5)
      grid.forEach(row => expect(row.length).toBe(5))
      
      const nonZeroCount = grid.flat().filter(x => x !== 0).length
      expect(nonZeroCount).toBe(2)
    })

    it('should slide tiles left correctly in 5x5', () => {
      const grid: Grid = [
        [0, 0, 0, 0, 2],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
      ]
      
      const result = moveLeft(grid)
      
      expect(result.grid[0]).toEqual([2, 0, 0, 0, 0])
      expect(result.moved).toBe(true)
      expect(result.score).toBe(0)
    })

    it('should merge tiles correctly in 5x5', () => {
      const grid: Grid = [
        [2, 2, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
      ]
      
      const result = moveLeft(grid)
      
      expect(result.grid[0]).toEqual([4, 0, 0, 0, 0])
      expect(result.score).toBe(4)
      expect(result.moved).toBe(true)
    })

    it('should handle multiple merges in 5x5', () => {
      const grid: Grid = [
        [2, 2, 2, 2, 2],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
      ]
      
      const result = moveLeft(grid)
      
      expect(result.grid[0]).toEqual([4, 4, 2, 0, 0])
      expect(result.score).toBe(8)
    })

    it('should slide tiles right correctly in 5x5', () => {
      const grid: Grid = [
        [2, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
      ]
      
      const result = moveRight(grid)
      
      expect(result.grid[0]).toEqual([0, 0, 0, 0, 2])
      expect(result.moved).toBe(true)
    })

    it('should merge tiles to the right in 5x5', () => {
      const grid: Grid = [
        [0, 0, 0, 2, 2],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
      ]
      
      const result = moveRight(grid)
      
      expect(result.grid[0]).toEqual([0, 0, 0, 0, 4])
      expect(result.score).toBe(4)
    })

    it('should slide tiles up correctly in 5x5', () => {
      const grid: Grid = [
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [2, 0, 0, 0, 0],
      ]
      
      const result = moveUp(grid)
      
      expect(result.grid[0][0]).toBe(2)
      expect(result.grid[4][0]).toBe(0)
      expect(result.moved).toBe(true)
    })

    it('should merge tiles vertically upward in 5x5', () => {
      const grid: Grid = [
        [2, 0, 0, 0, 0],
        [2, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
      ]
      
      const result = moveUp(grid)
      
      expect(result.grid[0][0]).toBe(4)
      expect(result.grid[1][0]).toBe(0)
      expect(result.score).toBe(4)
    })

    it('should slide tiles down correctly in 5x5', () => {
      const grid: Grid = [
        [2, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
      ]
      
      const result = moveDown(grid)
      
      expect(result.grid[4][0]).toBe(2)
      expect(result.grid[0][0]).toBe(0)
      expect(result.moved).toBe(true)
    })

    it('should merge tiles vertically downward in 5x5', () => {
      const grid: Grid = [
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [2, 0, 0, 0, 0],
        [2, 0, 0, 0, 0],
      ]
      
      const result = moveDown(grid)
      
      expect(result.grid[4][0]).toBe(4)
      expect(result.grid[3][0]).toBe(0)
      expect(result.score).toBe(4)
    })

    it('should detect valid moves in 5x5', () => {
      const grid: Grid = [
        [2, 4, 8, 16, 32],
        [64, 128, 0, 256, 512],
        [1024, 2048, 4096, 8192, 16384],
        [2, 4, 8, 16, 32],
        [64, 128, 256, 512, 1024],
      ]
      
      expect(hasValidMoves(grid)).toBe(true)
    })

    it('should detect game over in 5x5 when no moves possible', () => {
      const grid: Grid = [
        [2, 4, 2, 4, 2],
        [4, 2, 4, 2, 4],
        [2, 4, 2, 4, 2],
        [4, 2, 4, 2, 4],
        [2, 4, 2, 4, 2],
      ]
      
      expect(hasValidMoves(grid)).toBe(false)
    })

    it('should handle complex 5x5 move scenario', () => {
      const grid: Grid = [
        [2, 2, 2, 2, 2],
        [4, 0, 4, 0, 4],
        [8, 8, 0, 8, 0],
        [16, 0, 16, 16, 0],
        [32, 32, 32, 0, 32],
      ]
      
      const result = moveLeft(grid)
      
      expect(result.grid[0]).toEqual([4, 4, 2, 0, 0])
      expect(result.grid[1]).toEqual([8, 4, 0, 0, 0])
      expect(result.grid[2]).toEqual([16, 8, 0, 0, 0])
      expect(result.grid[3]).toEqual([32, 16, 0, 0, 0])
      expect(result.grid[4]).toEqual([64, 32, 32, 0, 0])
      expect(result.score).toBeGreaterThan(0)
    })

    it('should handle multiple rows with merges in 5x5', () => {
      const grid: Grid = [
        [2, 2, 0, 0, 0],
        [4, 0, 4, 0, 0],
        [8, 8, 8, 8, 8],
        [16, 16, 0, 16, 0],
        [32, 0, 32, 0, 32],
      ]
      
      const result = moveLeft(grid)
      
      expect(result.grid[0]).toEqual([4, 0, 0, 0, 0])
      expect(result.grid[1]).toEqual([8, 0, 0, 0, 0])
      expect(result.grid[2]).toEqual([16, 16, 8, 0, 0])
      expect(result.grid[3]).toEqual([32, 16, 0, 0, 0])
      expect(result.grid[4]).toEqual([64, 32, 0, 0, 0])
      expect(result.score).toBeGreaterThan(0)
    })
  })
})
