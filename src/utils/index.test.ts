import { describe, it, expect } from 'vitest'
import { cloneGrid, gridsEqual, getEmptyCells, getMaxTile } from './index'

describe('utils', () => {
  describe('cloneGrid', () => {
    it('should create a deep copy of the grid', () => {
      const original = [
        [2, 4, 8, 16],
        [32, 64, 128, 256],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]

      const cloned = cloneGrid(original)

      // Should be equal
      expect(cloned).toEqual(original)

      // Should not be the same reference
      expect(cloned).not.toBe(original)
      expect(cloned[0]).not.toBe(original[0])

      // Modifying clone should not affect original
      cloned[0][0] = 999
      expect(original[0][0]).toBe(2)
    })
  })

  describe('gridsEqual', () => {
    it('should return true for identical grids', () => {
      const grid1 = [
        [2, 4, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      const grid2 = [
        [2, 4, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]

      expect(gridsEqual(grid1, grid2)).toBe(true)
    })

    it('should return false for different grids', () => {
      const grid1 = [
        [2, 4, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      const grid2 = [
        [4, 2, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]

      expect(gridsEqual(grid1, grid2)).toBe(false)
    })
  })

  describe('getEmptyCells', () => {
    it('should return all empty cell positions', () => {
      const grid = [
        [2, 4, 0, 0],
        [0, 8, 0, 0],
        [0, 0, 16, 0],
        [0, 0, 0, 32],
      ]

      const emptyCells = getEmptyCells(grid)

      expect(emptyCells).toHaveLength(12)
      expect(emptyCells).toContainEqual([0, 2])
      expect(emptyCells).toContainEqual([0, 3])
      expect(emptyCells).toContainEqual([1, 0])
      expect(emptyCells).not.toContainEqual([0, 0]) // has value 2
      expect(emptyCells).not.toContainEqual([0, 1]) // has value 4
    })

    it('should return empty array for full grid', () => {
      const grid = [
        [2, 4, 8, 16],
        [32, 64, 128, 256],
        [512, 1024, 2048, 4096],
        [2, 4, 8, 16],
      ]

      const emptyCells = getEmptyCells(grid)

      expect(emptyCells).toHaveLength(0)
    })

    it('should return all 16 positions for empty grid', () => {
      const grid = [
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]

      const emptyCells = getEmptyCells(grid)

      expect(emptyCells).toHaveLength(16)
    })
  })

  describe('getMaxTile', () => {
    it('should return the maximum tile value', () => {
      const grid = [
        [2, 4, 8, 16],
        [32, 64, 128, 256],
        [512, 1024, 2048, 0],
        [0, 0, 0, 0],
      ]

      expect(getMaxTile(grid)).toBe(2048)
    })

    it('should return 0 for empty grid', () => {
      const grid = [
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]

      expect(getMaxTile(grid)).toBe(0)
    })
  })
})
