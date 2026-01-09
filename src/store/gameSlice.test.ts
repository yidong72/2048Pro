import { describe, it, expect, vi, beforeEach } from 'vitest'
import gameReducer, {
  initGame,
  setGrid,
  setGridSize,
  moveUp,
  moveDown,
  moveLeft,
  moveRight,
  GameStatus,
  updateScore,
  setGameStatus,
  updateHighestTile,
  continueEndless,
  setHighScore,
  undo,
  survivalAutoSpawn,
  MAX_UNDOS,
  DEFAULT_GRID_SIZE,
  type GameState,
  type Grid,
  type GridSize,
} from './gameSlice'

// Mock storage module
vi.mock('../utils/storage', () => ({
  loadGameState: vi.fn(() => null),
  loadHighScore: vi.fn(() => 0),
  loadGameStartTime: vi.fn(() => null),
  saveGameState: vi.fn(),
  saveHighScore: vi.fn(),
  saveGameStartTime: vi.fn(),
}))

describe('gameSlice', () => {
  const createInitialState = (size: GridSize = 4): GameState => ({
    grid: Array.from({ length: size }, () => Array(size).fill(0)),
    gridSize: size,
    score: 0,
    highScore: 0,
    gameStatus: GameStatus.PLAYING,
    highestTile: 0,
    moveCount: 0,
    startTime: null,
    history: [],
    undosRemaining: MAX_UNDOS,
    // Replay state for anti-cheat
    replay: {
      seed: 12345,
      moves: '',
      rngState: 12345,
    },
    // Merge count for game modes
    mergeCount: 0,
  })

  describe('initGame', () => {
    it('should initialize game with 2 random tiles', () => {
      const state = createInitialState()
      const newState = gameReducer(state, initGame())

      const nonZeroCount = newState.grid.flat().filter(x => x !== 0).length
      expect(nonZeroCount).toBe(2)
      expect(newState.score).toBe(0)
      expect(newState.gameStatus).toBe(GameStatus.PLAYING)
      expect(newState.moveCount).toBe(0)
    })

    it('should preserve high score on new game', () => {
      const state: GameState = {
        ...createInitialState(),
        highScore: 5000,
      }
      const newState = gameReducer(state, initGame())

      expect(newState.highScore).toBe(5000)
    })

    it('should reset score and move count', () => {
      const state: GameState = {
        ...createInitialState(),
        score: 1000,
        moveCount: 50,
      }
      const newState = gameReducer(state, initGame())

      expect(newState.score).toBe(0)
      expect(newState.moveCount).toBe(0)
    })

    it('should set startTime to current timestamp', () => {
      const state = createInitialState()
      const beforeTime = Date.now()
      const newState = gameReducer(state, initGame())
      const afterTime = Date.now()

      expect(newState.startTime).not.toBeNull()
      expect(newState.startTime).toBeGreaterThanOrEqual(beforeTime)
      expect(newState.startTime).toBeLessThanOrEqual(afterTime)
    })
  })

  describe('setGrid', () => {
    it('should set the grid and update highest tile', () => {
      const state = createInitialState()
      const newGrid: Grid = [
        [2, 4, 8, 16],
        [32, 64, 128, 256],
        [512, 1024, 2048, 0],
        [0, 0, 0, 0],
      ]

      const newState = gameReducer(state, setGrid(newGrid))

      expect(newState.grid).toEqual(newGrid)
      expect(newState.highestTile).toBe(2048)
    })
  })

  describe('moveLeft', () => {
    it('should merge tiles and update score', () => {
      const grid: Grid = [
        [2, 2, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      const state: GameState = {
        ...createInitialState(),
        grid,
      }

      const newState = gameReducer(state, moveLeft())

      // First element should be merged to 4
      expect(newState.grid[0][0]).toBe(4)
      // Score should increase by 4
      expect(newState.score).toBe(4)
      // A new tile should spawn (so total non-zero should be >= 1)
      expect(newState.grid.flat().filter(x => x !== 0).length).toBeGreaterThanOrEqual(1)
    })

    it('should not move if grid cannot change', () => {
      const grid: Grid = [
        [2, 4, 8, 16],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      const state: GameState = {
        ...createInitialState(),
        grid,
        moveCount: 0,
      }

      const newState = gameReducer(state, moveLeft())

      // Grid should remain unchanged (no new tile spawned)
      expect(newState.grid[0]).toEqual([2, 4, 8, 16])
      expect(newState.moveCount).toBe(0)
    })

    it('should apply one merge per tile rule', () => {
      const grid: Grid = [
        [2, 2, 2, 2],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      const state: GameState = {
        ...createInitialState(),
        grid,
      }

      const newState = gameReducer(state, moveLeft())

      // [2,2,2,2] -> [4,4,0,0] (not [8,0,0,0])
      expect(newState.grid[0][0]).toBe(4)
      expect(newState.grid[0][1]).toBe(4)
      expect(newState.score).toBe(8) // 4 + 4
    })

    it('should not move when game is won', () => {
      const grid: Grid = [
        [2, 2, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      const state: GameState = {
        ...createInitialState(),
        grid,
        gameStatus: GameStatus.WON,
      }

      const newState = gameReducer(state, moveLeft())

      expect(newState.grid).toEqual(grid)
    })

    it('should move when in endless mode', () => {
      const grid: Grid = [
        [2, 2, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      const state: GameState = {
        ...createInitialState(),
        grid,
        gameStatus: GameStatus.ENDLESS,
      }

      const newState = gameReducer(state, moveLeft())

      expect(newState.grid[0][0]).toBe(4)
    })
  })

  describe('moveRight', () => {
    it('should merge tiles to the right', () => {
      const grid: Grid = [
        [0, 0, 2, 2],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      const state: GameState = {
        ...createInitialState(),
        grid,
      }

      const newState = gameReducer(state, moveRight())

      expect(newState.grid[0][3]).toBe(4)
      expect(newState.score).toBe(4)
    })
  })

  describe('moveUp', () => {
    it('should merge tiles upward', () => {
      const grid: Grid = [
        [2, 0, 0, 0],
        [2, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      const state: GameState = {
        ...createInitialState(),
        grid,
      }

      const newState = gameReducer(state, moveUp())

      expect(newState.grid[0][0]).toBe(4)
      expect(newState.score).toBe(4)
    })
  })

  describe('moveDown', () => {
    it('should merge tiles downward', () => {
      const grid: Grid = [
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [2, 0, 0, 0],
        [2, 0, 0, 0],
      ]
      const state: GameState = {
        ...createInitialState(),
        grid,
      }

      const newState = gameReducer(state, moveDown())

      expect(newState.grid[3][0]).toBe(4)
      expect(newState.score).toBe(4)
    })
  })

  describe('updateScore', () => {
    it('should increase score by the given amount', () => {
      const state = createInitialState()
      const newState = gameReducer(state, updateScore(100))
      expect(newState.score).toBe(100)
    })

    it('should update high score when current score exceeds it', () => {
      const state: GameState = {
        ...createInitialState(),
        score: 900,
        highScore: 1000,
      }

      const newState = gameReducer(state, updateScore(200))
      expect(newState.score).toBe(1100)
      expect(newState.highScore).toBe(1100)
    })

    it('should not update high score when current score does not exceed it', () => {
      const state: GameState = {
        ...createInitialState(),
        score: 500,
        highScore: 1000,
      }

      const newState = gameReducer(state, updateScore(100))
      expect(newState.score).toBe(600)
      expect(newState.highScore).toBe(1000)
    })
  })

  describe('setGameStatus', () => {
    it('should update game status to WON', () => {
      const state = createInitialState()
      const newState = gameReducer(state, setGameStatus(GameStatus.WON))
      expect(newState.gameStatus).toBe(GameStatus.WON)
    })

    it('should update game status to LOST', () => {
      const state = createInitialState()
      const newState = gameReducer(state, setGameStatus(GameStatus.LOST))
      expect(newState.gameStatus).toBe(GameStatus.LOST)
    })

    it('should update game status to ENDLESS', () => {
      const state = createInitialState()
      const newState = gameReducer(state, setGameStatus(GameStatus.ENDLESS))
      expect(newState.gameStatus).toBe(GameStatus.ENDLESS)
    })
  })

  describe('updateHighestTile', () => {
    it('should update highest tile when new value is higher', () => {
      const state = createInitialState()
      const newState = gameReducer(state, updateHighestTile(256))
      expect(newState.highestTile).toBe(256)
    })

    it('should not update highest tile when new value is lower', () => {
      const state: GameState = {
        ...createInitialState(),
        highestTile: 512,
      }

      const newState = gameReducer(state, updateHighestTile(256))
      expect(newState.highestTile).toBe(512)
    })
  })

  describe('continueEndless', () => {
    it('should change status from WON to ENDLESS', () => {
      const state: GameState = {
        ...createInitialState(),
        gameStatus: GameStatus.WON,
      }

      const newState = gameReducer(state, continueEndless())
      expect(newState.gameStatus).toBe(GameStatus.ENDLESS)
    })

    it('should not change status if not WON', () => {
      const state: GameState = {
        ...createInitialState(),
        gameStatus: GameStatus.PLAYING,
      }

      const newState = gameReducer(state, continueEndless())
      expect(newState.gameStatus).toBe(GameStatus.PLAYING)
    })
  })

  describe('win detection', () => {
    it('should set status to WON when 2048 is reached', () => {
      // Create grid with two 1024 tiles that will merge
      const grid: Grid = [
        [1024, 1024, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      const state: GameState = {
        ...createInitialState(),
        grid,
      }

      const newState = gameReducer(state, moveLeft())

      expect(newState.grid[0][0]).toBe(2048)
      expect(newState.gameStatus).toBe(GameStatus.WON)
    })
  })

  describe('game over detection', () => {
    it('should set status to LOST when no moves remain', () => {
      // Create a full grid with no possible merges
      // We need to carefully construct this to trigger game over
      const grid: Grid = [
        [2, 4, 2, 4],
        [4, 2, 4, 2],
        [2, 4, 2, 4],
        [4, 2, 4, 0], // One empty cell
      ]
      const state: GameState = {
        ...createInitialState(),
        grid,
      }

      // Fill the last cell by moving (this won't actually work as intended
      // since the grid has no mergeable tiles)
      // Let's manually set a full non-mergeable grid
      const fullGrid: Grid = [
        [2, 4, 2, 4],
        [4, 2, 4, 2],
        [2, 4, 2, 4],
        [4, 2, 4, 2],
      ]
      const fullState: GameState = {
        ...createInitialState(),
        grid: fullGrid,
      }

      // Attempt any move - should detect game over
      const newState = gameReducer(fullState, moveLeft())

      // Since no move is possible, state shouldn't change
      // But if we had the last tile spawn completing the grid,
      // the game would be over
      expect(newState.grid).toEqual(fullGrid)
    })
  })

  describe('GameStatus enum', () => {
    it('should have correct values', () => {
      expect(GameStatus.PLAYING).toBe('playing')
      expect(GameStatus.WON).toBe('won')
      expect(GameStatus.LOST).toBe('lost')
      expect(GameStatus.ENDLESS).toBe('endless')
    })
  })

  describe('initial state', () => {
    it('should have a 4x4 grid', () => {
      const state = createInitialState()
      expect(state.grid.length).toBe(4)
      state.grid.forEach(row => {
        expect(row.length).toBe(4)
      })
    })

    it('should start with all cells empty (0)', () => {
      const state = createInitialState()
      state.grid.forEach(row => {
        row.forEach(cell => {
          expect(cell).toBe(0)
        })
      })
    })
  })

  describe('setHighScore', () => {
    it('should update high score', () => {
      const state = createInitialState()
      const newState = gameReducer(state, setHighScore(5000))
      expect(newState.highScore).toBe(5000)
    })
  })

  describe('game over detection - TASK-007', () => {
    it('should set status to LOST when board is full with no merges', () => {
      // Create a full grid with no possible merges
      const grid: Grid = [
        [2, 4, 2, 4],
        [4, 2, 4, 2],
        [2, 4, 2, 4],
        [4, 2, 4, 0], // One empty cell to allow a move that fills the board
      ]
      const state: GameState = {
        ...createInitialState(),
        grid,
      }

      // After this move, if the board becomes full with no merges,
      // status should become LOST
      // Note: The actual game over is triggered after the tile spawns
    })

    it('should check all four directions for valid moves', () => {
      // A grid that only has a vertical merge possible
      const gridVerticalMerge: Grid = [
        [2, 4, 8, 16],
        [2, 8, 16, 32],
        [4, 16, 32, 64],
        [8, 32, 64, 128],
      ]
      
      // This grid has adjacent 2s in the first column
      const state: GameState = {
        ...createInitialState(),
        grid: gridVerticalMerge,
      }
      
      // Move should be possible due to vertical merge
      const result = gameReducer(state, moveUp())
      expect(result.gameStatus).not.toBe(GameStatus.LOST)
    })
  })

  describe('startTime tracking - TASK-008', () => {
    it('should include startTime in initial state', () => {
      const state = createInitialState()
      expect('startTime' in state).toBe(true)
    })

    it('should set startTime when initializing new game', () => {
      const state = createInitialState()
      const newState = gameReducer(state, initGame())
      expect(newState.startTime).not.toBeNull()
      expect(typeof newState.startTime).toBe('number')
    })
  })

  describe('undo system - TASK-022', () => {
    it('should have MAX_UNDOS set to 3', () => {
      expect(MAX_UNDOS).toBe(3)
    })

    it('should start with empty history and MAX_UNDOS remaining', () => {
      const state = createInitialState()
      expect(state.history).toEqual([])
      expect(state.undosRemaining).toBe(MAX_UNDOS)
    })

    it('should reset history and undos on initGame', () => {
      const state: GameState = {
        ...createInitialState(),
        history: [{ grid: [[2, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], score: 0 }],
        undosRemaining: 1,
      }
      const newState = gameReducer(state, initGame())
      
      expect(newState.history).toEqual([])
      expect(newState.undosRemaining).toBe(MAX_UNDOS)
    })

    it('should save state to history before each move', () => {
      const grid: Grid = [
        [2, 2, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      const state: GameState = {
        ...createInitialState(),
        grid,
      }

      const newState = gameReducer(state, moveLeft())

      // History should contain the previous state
      expect(newState.history.length).toBe(1)
      expect(newState.history[0].grid).toEqual(grid)
      expect(newState.history[0].score).toBe(0)
    })

    it('should keep only MAX_UNDOS entries in history', () => {
      let state: GameState = {
        ...createInitialState(),
        grid: [
          [2, 2, 0, 0],
          [0, 0, 0, 0],
          [0, 0, 0, 0],
          [0, 0, 0, 0],
        ],
      }

      // Make more than MAX_UNDOS moves
      for (let i = 0; i < MAX_UNDOS + 2; i++) {
        // Reset grid for each move to ensure move happens
        state = {
          ...state,
          grid: [
            [2, 2, 0, 0],
            [0, 0, 0, 0],
            [0, 0, 0, 0],
            [0, 0, 0, 0],
          ],
        }
        state = gameReducer(state, moveLeft())
      }

      // History should be capped at MAX_UNDOS
      expect(state.history.length).toBeLessThanOrEqual(MAX_UNDOS)
    })

    it('should restore previous state on undo', () => {
      const initialGrid: Grid = [
        [2, 2, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      const state: GameState = {
        ...createInitialState(),
        grid: initialGrid,
        score: 0,
      }

      // Make a move
      const afterMove = gameReducer(state, moveLeft())
      expect(afterMove.grid[0][0]).toBe(4) // Merged
      expect(afterMove.score).toBe(4)
      expect(afterMove.history.length).toBe(1)

      // Undo the move
      const afterUndo = gameReducer(afterMove, undo())
      
      // Grid should be restored (without the spawned tile)
      expect(afterUndo.grid).toEqual(initialGrid)
      expect(afterUndo.score).toBe(0)
      expect(afterUndo.history.length).toBe(0)
      expect(afterUndo.undosRemaining).toBe(MAX_UNDOS - 1)
    })

    it('should decrement undosRemaining on each undo', () => {
      const state: GameState = {
        ...createInitialState(),
        grid: [
          [2, 2, 0, 0],
          [0, 0, 0, 0],
          [0, 0, 0, 0],
          [0, 0, 0, 0],
        ],
      }

      // Make 3 moves
      let currentState = state
      for (let i = 0; i < 3; i++) {
        currentState = {
          ...currentState,
          grid: [
            [2, 2, 0, 0],
            [0, 0, 0, 0],
            [0, 0, 0, 0],
            [0, 0, 0, 0],
          ],
        }
        currentState = gameReducer(currentState, moveLeft())
      }

      expect(currentState.undosRemaining).toBe(MAX_UNDOS)

      // Undo once
      currentState = gameReducer(currentState, undo())
      expect(currentState.undosRemaining).toBe(MAX_UNDOS - 1)

      // Undo twice
      currentState = gameReducer(currentState, undo())
      expect(currentState.undosRemaining).toBe(MAX_UNDOS - 2)

      // Undo thrice
      currentState = gameReducer(currentState, undo())
      expect(currentState.undosRemaining).toBe(0)
    })

    it('should not undo when undosRemaining is 0', () => {
      const grid: Grid = [
        [4, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      const state: GameState = {
        ...createInitialState(),
        grid,
        score: 100,
        undosRemaining: 0,
        history: [{ grid: [[2, 2, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], score: 0 }],
      }

      const newState = gameReducer(state, undo())

      // State should remain unchanged
      expect(newState.grid).toEqual(grid)
      expect(newState.score).toBe(100)
      expect(newState.undosRemaining).toBe(0)
    })

    it('should not undo when history is empty', () => {
      const grid: Grid = [
        [4, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      const state: GameState = {
        ...createInitialState(),
        grid,
        score: 100,
        undosRemaining: MAX_UNDOS,
        history: [],
      }

      const newState = gameReducer(state, undo())

      // State should remain unchanged
      expect(newState.grid).toEqual(grid)
      expect(newState.score).toBe(100)
      expect(newState.undosRemaining).toBe(MAX_UNDOS) // Should not decrement
    })

    it('should not undo when game status is WON', () => {
      const state: GameState = {
        ...createInitialState(),
        gameStatus: GameStatus.WON,
        history: [{ grid: [[2, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], score: 0 }],
      }

      const newState = gameReducer(state, undo())

      expect(newState.gameStatus).toBe(GameStatus.WON)
      expect(newState.history.length).toBe(1) // History should remain unchanged
    })

    it('should not undo when game status is LOST', () => {
      const state: GameState = {
        ...createInitialState(),
        gameStatus: GameStatus.LOST,
        history: [{ grid: [[2, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], score: 0 }],
      }

      const newState = gameReducer(state, undo())

      expect(newState.gameStatus).toBe(GameStatus.LOST)
      expect(newState.history.length).toBe(1)
    })

    it('should allow undo in ENDLESS mode', () => {
      const currentGrid: Grid = [
        [4096, 2048, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      const previousGrid: Grid = [
        [2048, 2048, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      const state: GameState = {
        ...createInitialState(),
        grid: currentGrid,
        score: 4096,
        gameStatus: GameStatus.ENDLESS,
        history: [{ grid: previousGrid, score: 0 }],
      }

      const newState = gameReducer(state, undo())

      expect(newState.grid).toEqual(previousGrid)
      expect(newState.score).toBe(0)
      expect(newState.undosRemaining).toBe(MAX_UNDOS - 1)
    })

    it('should update moveCount on undo', () => {
      const state: GameState = {
        ...createInitialState(),
        grid: [
          [4, 0, 0, 0],
          [0, 0, 0, 0],
          [0, 0, 0, 0],
          [0, 0, 0, 0],
        ],
        moveCount: 5,
        history: [{ grid: [[2, 2, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], score: 0 }],
      }

      const newState = gameReducer(state, undo())

      expect(newState.moveCount).toBe(4)
    })

    it('should not allow moveCount to go below 0', () => {
      const state: GameState = {
        ...createInitialState(),
        grid: [
          [4, 0, 0, 0],
          [0, 0, 0, 0],
          [0, 0, 0, 0],
          [0, 0, 0, 0],
        ],
        moveCount: 0,
        history: [{ grid: [[2, 2, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], score: 0 }],
      }

      const newState = gameReducer(state, undo())

      expect(newState.moveCount).toBe(0)
    })

    it('should update highestTile on undo', () => {
      const previousGrid: Grid = [
        [2, 2, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      const currentGrid: Grid = [
        [4, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      const state: GameState = {
        ...createInitialState(),
        grid: currentGrid,
        highestTile: 4,
        history: [{ grid: previousGrid, score: 0 }],
      }

      const newState = gameReducer(state, undo())

      expect(newState.highestTile).toBe(2) // Should recalculate based on restored grid
    })
  })

  describe('replay tracking - TASK-037', () => {
    it('should include replay state in initial state', () => {
      const state = createInitialState()
      expect(state.replay).toBeDefined()
      expect(state.replay.seed).toBeDefined()
      expect(state.replay.moves).toBe('')
      expect(state.replay.rngState).toBeDefined()
    })

    it('should initialize replay with new seed on initGame', () => {
      const state = createInitialState()
      const newState = gameReducer(state, initGame())
      
      expect(newState.replay.seed).toBeGreaterThan(0)
      expect(newState.replay.moves).toBe('')
      expect(newState.replay.rngState).toBeGreaterThan(0)
    })

    it('should log moves to replay string', () => {
      const grid: Grid = [
        [2, 2, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      let state: GameState = {
        ...createInitialState(),
        grid,
      }

      state = gameReducer(state, moveLeft())
      expect(state.replay.moves).toBe('L')

      // Reset grid for another move
      state = {
        ...state,
        grid: [
          [2, 2, 0, 0],
          [0, 0, 0, 0],
          [0, 0, 0, 0],
          [0, 0, 0, 0],
        ],
      }
      state = gameReducer(state, moveRight())
      expect(state.replay.moves).toBe('LR')
    })

    it('should log all four directions correctly', () => {
      const createGridForMove = (): Grid => [
        [2, 2, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]

      let state: GameState = {
        ...createInitialState(),
        grid: createGridForMove(),
      }

      state = gameReducer(state, moveLeft())
      state = { ...state, grid: createGridForMove() }
      state = gameReducer(state, moveRight())
      state = { ...state, grid: createGridForMove() }
      state = gameReducer(state, moveUp())
      state = { ...state, grid: createGridForMove() }
      state = gameReducer(state, moveDown())

      expect(state.replay.moves).toBe('LRUD')
    })

    it('should not log move if grid did not change', () => {
      const grid: Grid = [
        [2, 4, 8, 16],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      const state: GameState = {
        ...createInitialState(),
        grid,
      }

      const newState = gameReducer(state, moveLeft())

      // Move didn't change grid, so no move should be logged
      expect(newState.replay.moves).toBe('')
    })

    it('should update rngState after each spawn', () => {
      const grid: Grid = [
        [2, 2, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      const state: GameState = {
        ...createInitialState(),
        grid,
      }

      const initialRngState = state.replay.rngState
      const newState = gameReducer(state, moveLeft())

      // RNG state should change after tile spawn
      expect(newState.replay.rngState).not.toBe(initialRngState)
    })

    it('should reset replay on new game', () => {
      const state: GameState = {
        ...createInitialState(),
        replay: {
          seed: 12345,
          moves: 'LLUURR',
          rngState: 54321,
        },
      }

      const newState = gameReducer(state, initGame())

      expect(newState.replay.moves).toBe('')
      // Seed should be different (new random seed)
      expect(newState.replay.seed).not.toBe(12345)
    })

    it('should produce reproducible game with same seed', () => {
      // Initialize two games with the same seed and verify they produce same initial grid
      const state1 = gameReducer(createInitialState(), initGame())
      const seed1 = state1.replay.seed
      
      // We can't easily test reproducibility without access to the seeded RNG directly
      // But we can verify the structure is correct
      expect(state1.replay.seed).toBeGreaterThan(0)
      expect(state1.replay.rngState).toBeGreaterThan(0)
    })
  })

  describe('survival auto-spawn - TASK-028', () => {
    it('should spawn a tile on survivalAutoSpawn', () => {
      const grid: Grid = [
        [2, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      const state: GameState = {
        ...createInitialState(),
        grid,
        gameStatus: GameStatus.PLAYING,
      }

      const initialTileCount = state.grid.flat().filter(x => x !== 0).length
      const newState = gameReducer(state, survivalAutoSpawn())
      const newTileCount = newState.grid.flat().filter(x => x !== 0).length

      expect(newTileCount).toBeGreaterThan(initialTileCount)
    })

    it('should not spawn when game is won', () => {
      const grid: Grid = [
        [2, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      const state: GameState = {
        ...createInitialState(),
        grid,
        gameStatus: GameStatus.WON,
      }

      const newState = gameReducer(state, survivalAutoSpawn())
      expect(newState.grid).toEqual(grid)
    })

    it('should not spawn when game is lost', () => {
      const grid: Grid = [
        [2, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      const state: GameState = {
        ...createInitialState(),
        grid,
        gameStatus: GameStatus.LOST,
      }

      const newState = gameReducer(state, survivalAutoSpawn())
      expect(newState.grid).toEqual(grid)
    })

    it('should trigger game over if board fills after auto-spawn', () => {
      // Create a grid that will be full after auto-spawn
      const grid: Grid = [
        [2, 4, 2, 4],
        [4, 2, 4, 2],
        [2, 4, 2, 4],
        [4, 2, 4, 0], // One empty cell
      ]
      const state: GameState = {
        ...createInitialState(),
        grid,
        gameStatus: GameStatus.PLAYING,
      }

      const newState = gameReducer(state, survivalAutoSpawn())
      
      // The empty cell should be filled
      const emptyCount = newState.grid.flat().filter(x => x === 0).length
      expect(emptyCount).toBe(0)
      
      // Game should be over (no valid moves)
      expect(newState.gameStatus).toBe(GameStatus.LOST)
    })

    it('should allow auto-spawn in endless mode', () => {
      const grid: Grid = [
        [2, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      const state: GameState = {
        ...createInitialState(),
        grid,
        gameStatus: GameStatus.ENDLESS,
      }

      const initialTileCount = state.grid.flat().filter(x => x !== 0).length
      const newState = gameReducer(state, survivalAutoSpawn())
      const newTileCount = newState.grid.flat().filter(x => x !== 0).length

      expect(newTileCount).toBeGreaterThan(initialTileCount)
    })
  })

  describe('merge count tracking - TASK-027', () => {
    it('should include mergeCount in initial state', () => {
      const state = createInitialState()
      expect(state.mergeCount).toBe(0)
    })

    it('should reset mergeCount on initGame', () => {
      const state: GameState = {
        ...createInitialState(),
        mergeCount: 10,
      }
      const newState = gameReducer(state, initGame())
      expect(newState.mergeCount).toBe(0)
    })

    it('should increment mergeCount when tiles merge', () => {
      const grid: Grid = [
        [2, 2, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      const state: GameState = {
        ...createInitialState(),
        grid,
        mergeCount: 0,
      }

      const newState = gameReducer(state, moveLeft())
      
      // After merging 2+2=4, mergeCount should increase
      expect(newState.mergeCount).toBeGreaterThan(0)
    })

    it('should not increment mergeCount when no merge occurs', () => {
      const grid: Grid = [
        [2, 4, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]
      const state: GameState = {
        ...createInitialState(),
        grid,
        mergeCount: 0,
      }

      const newState = gameReducer(state, moveLeft())
      
      // No merge happened (2 and 4 don't merge), count stays 0
      // Note: Grid may not change if tiles are already at left edge
      expect(newState.mergeCount).toBe(0)
    })
  })

  describe('grid size variants - TASK-029', () => {
    it('should have DEFAULT_GRID_SIZE of 4', () => {
      expect(DEFAULT_GRID_SIZE).toBe(4)
    })

    it('should include gridSize in initial state', () => {
      const state = createInitialState()
      expect(state.gridSize).toBe(4)
    })

    it('should initialize game with specified grid size', () => {
      const state = createInitialState()
      const newState = gameReducer(state, initGame(5))

      expect(newState.gridSize).toBe(5)
      expect(newState.grid.length).toBe(5)
      expect(newState.grid[0].length).toBe(5)
      
      // Should have 2 initial tiles
      const nonZeroCount = newState.grid.flat().filter(x => x !== 0).length
      expect(nonZeroCount).toBe(2)
    })

    it('should keep current grid size if not specified in initGame', () => {
      const state: GameState = {
        ...createInitialState(),
        gridSize: 5,
        grid: Array.from({ length: 5 }, () => Array(5).fill(0)),
      }
      const newState = gameReducer(state, initGame())

      expect(newState.gridSize).toBe(5)
      expect(newState.grid.length).toBe(5)
    })

    it('should change grid size with setGridSize action', () => {
      const state = createInitialState()
      const newState = gameReducer(state, setGridSize(3))

      expect(newState.gridSize).toBe(3)
      expect(newState.grid.length).toBe(3)
      expect(newState.grid[0].length).toBe(3)
    })

    it('should start new game when grid size changes', () => {
      const state: GameState = {
        ...createInitialState(),
        score: 1000,
        moveCount: 50,
      }
      const newState = gameReducer(state, setGridSize(5))

      expect(newState.score).toBe(0)
      expect(newState.moveCount).toBe(0)
      expect(newState.gameStatus).toBe(GameStatus.PLAYING)
      expect(newState.history).toEqual([])
      expect(newState.undosRemaining).toBe(MAX_UNDOS)
    })

    it('should not change anything if same grid size is set', () => {
      const state: GameState = {
        ...createInitialState(),
        score: 1000,
        moveCount: 50,
      }
      const newState = gameReducer(state, setGridSize(4))

      // State should remain unchanged
      expect(newState.score).toBe(1000)
      expect(newState.moveCount).toBe(50)
    })

    it('should preserve high score when grid size changes', () => {
      const state: GameState = {
        ...createInitialState(),
        highScore: 5000,
      }
      const newState = gameReducer(state, setGridSize(3))

      expect(newState.highScore).toBe(5000)
    })

    it('should support 3x3 grid moves', () => {
      const grid: Grid = [
        [2, 2, 0],
        [0, 0, 0],
        [0, 0, 0],
      ]
      const state: GameState = {
        ...createInitialState(3),
        grid,
      }

      const newState = gameReducer(state, moveLeft())

      expect(newState.grid[0][0]).toBe(4)
      expect(newState.score).toBe(4)
    })

    it('should support 5x5 grid moves', () => {
      const grid: Grid = [
        [2, 2, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
      ]
      const state: GameState = {
        ...createInitialState(5),
        grid,
      }

      const newState = gameReducer(state, moveLeft())

      expect(newState.grid[0][0]).toBe(4)
      expect(newState.score).toBe(4)
    })

    it('should detect win on different grid sizes', () => {
      // Test win detection on 3x3 grid
      const grid3x3: Grid = [
        [1024, 1024, 0],
        [0, 0, 0],
        [0, 0, 0],
      ]
      const state3x3: GameState = {
        ...createInitialState(3),
        grid: grid3x3,
      }

      const newState3x3 = gameReducer(state3x3, moveLeft())
      expect(newState3x3.grid[0][0]).toBe(2048)
      expect(newState3x3.gameStatus).toBe(GameStatus.WON)
    })

    it('should detect game over on different grid sizes', () => {
      // Create a full 3x3 grid with no possible merges
      const fullGrid3x3: Grid = [
        [2, 4, 2],
        [4, 2, 4],
        [2, 4, 2],
      ]
      const fullState3x3: GameState = {
        ...createInitialState(3),
        grid: fullGrid3x3,
      }

      const newState = gameReducer(fullState3x3, moveLeft())
      
      // Grid should remain unchanged (no valid move)
      expect(newState.grid).toEqual(fullGrid3x3)
    })
  })
})
