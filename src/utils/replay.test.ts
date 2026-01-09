/**
 * Tests for Replay System
 */

import { describe, it, expect } from 'vitest'
import {
  SeededRandom,
  generateSeed,
  spawnTileSeeded,
  initializeGridSeeded,
  simulateGame,
  validateReplay,
  createReplayTracker,
  addMoveToReplay,
  buildGameReplay,
  type GameReplay,
  type MoveDirection
} from './replay'

describe('SeededRandom', () => {
  it('should produce the same sequence for the same seed', () => {
    const rng1 = new SeededRandom(12345)
    const rng2 = new SeededRandom(12345)
    
    for (let i = 0; i < 100; i++) {
      expect(rng1.next()).toBe(rng2.next())
    }
  })

  it('should produce different sequences for different seeds', () => {
    const rng1 = new SeededRandom(12345)
    const rng2 = new SeededRandom(54321)
    
    // Highly unlikely all 10 values would match
    const matches = Array.from({ length: 10 }, () => rng1.next() === rng2.next())
    expect(matches.every(m => m)).toBe(false)
  })

  it('should produce values between 0 and 1', () => {
    const rng = new SeededRandom(42)
    
    for (let i = 0; i < 100; i++) {
      const value = rng.next()
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
    }
  })

  it('should produce integers in range with nextInt', () => {
    const rng = new SeededRandom(999)
    
    for (let i = 0; i < 100; i++) {
      const value = rng.nextInt(16)
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(16)
      expect(Number.isInteger(value)).toBe(true)
    }
  })

  it('should handle edge case seeds', () => {
    // Seed 0 should be handled
    const rng1 = new SeededRandom(0)
    expect(rng1.next()).toBeGreaterThanOrEqual(0)
    
    // Negative seed should be handled
    const rng2 = new SeededRandom(-100)
    expect(rng2.next()).toBeGreaterThanOrEqual(0)
    
    // Large seed should be handled
    const rng3 = new SeededRandom(999999999999)
    expect(rng3.next()).toBeGreaterThanOrEqual(0)
  })
})

describe('generateSeed', () => {
  it('should generate a positive integer', () => {
    const seed = generateSeed()
    expect(seed).toBeGreaterThan(0)
    expect(Number.isInteger(seed)).toBe(true)
  })

  it('should generate different seeds on different calls (usually)', () => {
    const seeds = new Set<number>()
    for (let i = 0; i < 10; i++) {
      seeds.add(generateSeed())
    }
    // Highly unlikely all 10 seeds would be identical
    expect(seeds.size).toBeGreaterThan(1)
  })
})

describe('spawnTileSeeded', () => {
  it('should spawn a tile in an empty cell', () => {
    const rng = new SeededRandom(12345)
    const grid = [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0]
    ]
    
    const newGrid = spawnTileSeeded(grid, rng)
    
    // Count non-zero cells
    const nonZeroCount = newGrid.flat().filter(x => x !== 0).length
    expect(nonZeroCount).toBe(1)
  })

  it('should spawn 2 or 4', () => {
    const rng = new SeededRandom(42)
    const grid = [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0]
    ]
    
    const newGrid = spawnTileSeeded(grid, rng)
    const tile = newGrid.flat().find(x => x !== 0)
    
    expect([2, 4]).toContain(tile)
  })

  it('should produce reproducible results with same seed', () => {
    const grid = [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0]
    ]
    
    const rng1 = new SeededRandom(99999)
    const newGrid1 = spawnTileSeeded(grid, rng1)
    
    const rng2 = new SeededRandom(99999)
    const newGrid2 = spawnTileSeeded(grid, rng2)
    
    expect(newGrid1).toEqual(newGrid2)
  })

  it('should not spawn on full grid', () => {
    const rng = new SeededRandom(12345)
    const grid = [
      [2, 4, 2, 4],
      [4, 2, 4, 2],
      [2, 4, 2, 4],
      [4, 2, 4, 2]
    ]
    
    const newGrid = spawnTileSeeded(grid, rng)
    expect(newGrid).toEqual(grid)
  })
})

describe('initializeGridSeeded', () => {
  it('should create a 4x4 grid with 2 tiles', () => {
    const rng = new SeededRandom(12345)
    const grid = initializeGridSeeded(rng)
    
    expect(grid).toHaveLength(4)
    expect(grid.every(row => row.length === 4)).toBe(true)
    
    const nonZeroCount = grid.flat().filter(x => x !== 0).length
    expect(nonZeroCount).toBe(2)
  })

  it('should be reproducible with same seed', () => {
    const rng1 = new SeededRandom(54321)
    const grid1 = initializeGridSeeded(rng1)
    
    const rng2 = new SeededRandom(54321)
    const grid2 = initializeGridSeeded(rng2)
    
    expect(grid1).toEqual(grid2)
  })
})

describe('simulateGame', () => {
  it('should simulate a simple game correctly', () => {
    const seed = 12345
    
    // Get the initial grid state
    const rng = new SeededRandom(seed)
    const initialGrid = initializeGridSeeded(rng)
    
    // Create a replay with no moves
    const replay: GameReplay = {
      initialSeed: seed,
      moves: '',
      finalScore: 0,
      highestTile: Math.max(...initialGrid.flat()),
      timestamp: Date.now()
    }
    
    const result = simulateGame(replay)
    expect(result.score).toBe(0)
  })

  it('should produce reproducible results', () => {
    const replay: GameReplay = {
      initialSeed: 99999,
      moves: 'LRUD',
      finalScore: 0,
      highestTile: 0,
      timestamp: Date.now()
    }
    
    const result1 = simulateGame(replay)
    const result2 = simulateGame(replay)
    
    expect(result1.score).toBe(result2.score)
    expect(result1.highestTile).toBe(result2.highestTile)
  })

  it('should handle invalid move characters gracefully', () => {
    const replay: GameReplay = {
      initialSeed: 12345,
      moves: 'LRXYZUD',
      finalScore: 0,
      highestTile: 0,
      timestamp: Date.now()
    }
    
    // Should not throw
    expect(() => simulateGame(replay)).not.toThrow()
  })
})

describe('validateReplay', () => {
  it('should validate a correct replay', () => {
    const seed = 54321
    
    // Simulate a game and get the actual score
    const replay: GameReplay = {
      initialSeed: seed,
      moves: 'LLUURR',
      finalScore: 0,
      highestTile: 0,
      timestamp: Date.now()
    }
    
    const simResult = simulateGame(replay)
    replay.finalScore = simResult.score
    replay.highestTile = simResult.highestTile
    
    const result = validateReplay(replay)
    expect(result.valid).toBe(true)
    expect(result.simulatedScore).toBe(replay.finalScore)
  })

  it('should reject an incorrect replay score', () => {
    const replay: GameReplay = {
      initialSeed: 12345,
      moves: 'LLRR',
      finalScore: 999999, // Clearly wrong
      highestTile: 2048,
      timestamp: Date.now()
    }
    
    const result = validateReplay(replay)
    expect(result.valid).toBe(false)
    expect(result.claimedScore).toBe(999999)
    expect(result.errorMessage).toContain('mismatch')
  })

  it('should reject replay with missing seed', () => {
    const replay = {
      initialSeed: null as unknown as number,
      moves: 'LLRR',
      finalScore: 100,
      highestTile: 8,
      timestamp: Date.now()
    } as GameReplay
    
    const result = validateReplay(replay)
    expect(result.valid).toBe(false)
    expect(result.errorMessage).toContain('seed')
  })

  it('should reject replay with invalid moves type', () => {
    const replay = {
      initialSeed: 12345,
      moves: null as unknown as string,
      finalScore: 100,
      highestTile: 8,
      timestamp: Date.now()
    } as GameReplay
    
    const result = validateReplay(replay)
    expect(result.valid).toBe(false)
    expect(result.errorMessage).toContain('moves')
  })
})

describe('ReplayTracker', () => {
  it('should create a tracker with seed', () => {
    const tracker = createReplayTracker(12345)
    
    expect(tracker.seed).toBe(12345)
    expect(tracker.moves).toBe('')
    expect(tracker.rng).toBeDefined()
  })

  it('should generate seed if not provided', () => {
    const tracker = createReplayTracker()
    
    expect(tracker.seed).toBeGreaterThan(0)
    expect(tracker.moves).toBe('')
  })

  it('should record moves correctly', () => {
    const tracker = createReplayTracker(12345)
    
    addMoveToReplay(tracker, 'L')
    addMoveToReplay(tracker, 'R')
    addMoveToReplay(tracker, 'U')
    addMoveToReplay(tracker, 'D')
    
    expect(tracker.moves).toBe('LRUD')
  })

  it('should build a complete replay', () => {
    const tracker = createReplayTracker(99999)
    
    addMoveToReplay(tracker, 'L')
    addMoveToReplay(tracker, 'L')
    
    const replay = buildGameReplay(tracker, 100, 8)
    
    expect(replay.initialSeed).toBe(99999)
    expect(replay.moves).toBe('LL')
    expect(replay.finalScore).toBe(100)
    expect(replay.highestTile).toBe(8)
    expect(replay.timestamp).toBeGreaterThan(0)
  })
})

describe('Full replay validation flow', () => {
  it('should validate a complete game simulation', () => {
    // Create a new game with tracked replay
    const tracker = createReplayTracker(88888)
    const grid = initializeGridSeeded(tracker.rng)
    
    // The simulation will start from this exact grid state
    // For testing, we just verify the replay system works end-to-end
    const replay = buildGameReplay(tracker, 0, Math.max(...grid.flat()))
    
    // No moves = no score change
    const validationResult = validateReplay(replay)
    expect(validationResult.valid).toBe(true)
  })

  it('should detect tampering with final score', () => {
    const tracker = createReplayTracker(77777)
    
    addMoveToReplay(tracker, 'L')
    addMoveToReplay(tracker, 'U')
    addMoveToReplay(tracker, 'R')
    addMoveToReplay(tracker, 'D')
    
    // Simulate to get actual score
    const simReplay: GameReplay = {
      initialSeed: tracker.seed,
      moves: tracker.moves,
      finalScore: 0,
      highestTile: 0,
      timestamp: Date.now()
    }
    const actualResult = simulateGame(simReplay)
    
    // Try to submit with inflated score
    const tamperedReplay = buildGameReplay(tracker, actualResult.score + 1000, actualResult.highestTile)
    const validationResult = validateReplay(tamperedReplay)
    
    expect(validationResult.valid).toBe(false)
    expect(validationResult.simulatedScore).toBe(actualResult.score)
    expect(validationResult.claimedScore).toBe(actualResult.score + 1000)
  })
})
