import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import {
  initializeGrid,
  moveLeft as moveLeftLogic,
  moveRight as moveRightLogic,
  moveUp as moveUpLogic,
  moveDown as moveDownLogic,
  spawnTile,
  hasValidMoves,
  hasWon,
  getHighestTile,
} from '../utils/gameLogic'
import {
  loadGameState,
  loadHighScore,
  loadGameStartTime,
} from '../utils/storage'
import {
  generateSeed,
  initializeGridSeeded,
  spawnTileSeeded,
  SeededRandom,
  type MoveDirection,
  type GameReplay,
} from '../utils/replay'

// Game status enum
export enum GameStatus {
  PLAYING = 'playing',
  WON = 'won',
  LOST = 'lost',
  ENDLESS = 'endless',
}

// Cell value (0 means empty)
export type CellValue = number

// NxN Grid type (supports 3x3, 4x4, 5x5)
export type Grid = CellValue[][]

// Supported grid sizes
export type GridSize = 3 | 4 | 5

// Default grid size
export const DEFAULT_GRID_SIZE: GridSize = 4

// Maximum number of undos allowed per game session
export const MAX_UNDOS = 3

// History entry for undo functionality
export interface HistoryEntry {
  grid: Grid
  score: number
}

// Replay tracking state for anti-cheat
export interface ReplayState {
  seed: number
  moves: string
  rngState: number  // Current RNG state for continued spawns
}

// Game state interface
export interface GameState {
  grid: Grid
  gridSize: GridSize
  score: number
  highScore: number
  gameStatus: GameStatus
  highestTile: number
  moveCount: number
  startTime: number | null
  // Undo system state
  history: HistoryEntry[]
  undosRemaining: number
  // Replay tracking for anti-cheat
  replay: ReplayState
  // Game mode stats
  mergeCount: number  // Total merges this game (for Time Rush bonus)
}

// Helper to create an empty NxN grid
const createEmptyGrid = (size: GridSize = DEFAULT_GRID_SIZE): Grid => {
  return Array.from({ length: size }, () => Array(size).fill(0))
}

// Load grid size from localStorage
const loadGridSize = (): GridSize => {
  try {
    const saved = localStorage.getItem('2048-pro-grid-size')
    if (saved) {
      const size = parseInt(saved, 10)
      if (size === 3 || size === 4 || size === 5) {
        return size
      }
    }
  } catch (error) {
    console.error('Failed to load grid size:', error)
  }
  return DEFAULT_GRID_SIZE
}

// Create initial replay state
const createInitialReplayState = (): ReplayState => {
  const seed = generateSeed()
  return {
    seed,
    moves: '',
    rngState: seed
  }
}

// Load persisted state from localStorage
const loadPersistedState = (): GameState => {
  const savedState = loadGameState()
  const savedHighScore = loadHighScore()
  const savedStartTime = loadGameStartTime()
  const savedGridSize = loadGridSize()

  if (savedState && savedState.grid) {
    // Check if saved grid matches current grid size setting
    const savedGridLength = savedState.grid.length
    const gridSizeMatches = savedGridLength === savedGridSize
    
    // When restoring from localStorage, we start fresh replay tracking
    // because we can't guarantee the saved game has valid replay data
    if (gridSizeMatches) {
      return {
        grid: savedState.grid,
        gridSize: savedGridSize,
        score: savedState.score ?? 0,
        highScore: Math.max(savedHighScore, savedState.score ?? 0),
        gameStatus: (savedState.gameStatus as GameStatus) ?? GameStatus.PLAYING,
        highestTile: savedState.highestTile ?? 0,
        moveCount: savedState.moveCount ?? 0,
        startTime: savedStartTime,
        // Undo system - reset on load (history is session-only)
        history: [],
        undosRemaining: MAX_UNDOS,
        // Replay - cannot be restored from localStorage (start fresh for anti-cheat)
        replay: createInitialReplayState(),
        // Merge count - reset on load
        mergeCount: 0,
      }
    }
    // Grid size mismatch - start fresh with new grid size
  }

  return {
    grid: createEmptyGrid(savedGridSize),
    gridSize: savedGridSize,
    score: 0,
    highScore: savedHighScore,
    gameStatus: GameStatus.PLAYING,
    highestTile: 0,
    moveCount: 0,
    startTime: null,
    // Undo system - fresh start
    history: [],
    undosRemaining: MAX_UNDOS,
    // Replay - fresh start
    replay: createInitialReplayState(),
    // Merge count - fresh start
    mergeCount: 0,
  }
}

// Initial state - loads from localStorage if available
const initialState: GameState = loadPersistedState()

/**
 * Helper to save state to history before a move
 * Only saves if we haven't exceeded the max history size
 */
const saveToHistory = (state: GameState) => {
  // Create a deep copy of the grid for history
  const gridCopy = state.grid.map(row => [...row])
  
  // Add current state to history (before the move)
  state.history.push({
    grid: gridCopy,
    score: state.score,
  })
  
  // Keep only the last MAX_UNDOS entries
  if (state.history.length > MAX_UNDOS) {
    state.history.shift()
  }
}

/**
 * Helper to handle post-move logic
 * @param moveDirection - The direction of the move for replay logging
 */
const handlePostMove = (
  state: GameState,
  moveResult: { grid: Grid; score: number; moved: boolean },
  moveDirection: MoveDirection
) => {
  if (!moveResult.moved) {
    return // No changes if grid didn't move
  }

  // Save current state to history before applying the move
  saveToHistory(state)

  // Log the move to replay tracking
  state.replay.moves += moveDirection

  // Update grid with move result
  state.grid = moveResult.grid

  // Track merges for Time Rush mode (score increase = merges happened)
  if (moveResult.score > 0) {
    // Each merge contributes to score, count approximate merges
    // A simple heuristic: each merge produces score equal to the merged value
    // For Time Rush, we count any successful merge
    state.mergeCount += 1
  }

  // Update score
  state.score += moveResult.score
  if (state.score > state.highScore) {
    state.highScore = state.score
  }

  // Spawn a new tile using seeded random for reproducibility
  const rng = new SeededRandom(state.replay.rngState)
  state.grid = spawnTileSeeded(state.grid, rng)
  state.replay.rngState = rng.getSeed()

  // Update highest tile
  state.highestTile = getHighestTile(state.grid)

  // Increment move count
  state.moveCount += 1

  // Check for win condition (only if not already won or in endless mode)
  if (state.gameStatus === GameStatus.PLAYING && hasWon(state.grid)) {
    state.gameStatus = GameStatus.WON
    return
  }

  // Check for game over (only if playing or endless)
  if (
    (state.gameStatus === GameStatus.PLAYING ||
      state.gameStatus === GameStatus.ENDLESS) &&
    !hasValidMoves(state.grid)
  ) {
    state.gameStatus = GameStatus.LOST
  }
}

export const gameSlice = createSlice({
  name: 'game',
  initialState,
  reducers: {
    // Initialize a new game with 2 random tiles using seeded random
    initGame: (state, action: PayloadAction<GridSize | undefined>) => {
      // Use provided grid size or keep current
      const gridSize = action.payload ?? state.gridSize
      
      // Create new replay tracking with fresh seed
      const seed = generateSeed()
      const rng = new SeededRandom(seed)
      
      // Initialize grid with seeded random and specified size
      state.grid = initializeGridSeeded(rng, gridSize)
      state.gridSize = gridSize
      state.score = 0
      state.gameStatus = GameStatus.PLAYING
      state.highestTile = getHighestTile(state.grid)
      state.moveCount = 0
      state.startTime = Date.now()
      // Reset undo system for new game
      state.history = []
      state.undosRemaining = MAX_UNDOS
      // Initialize replay tracking
      state.replay = {
        seed,
        moves: '',
        rngState: rng.getSeed()
      }
      // Reset merge count for game modes
      state.mergeCount = 0
    },

    // Change grid size (starts a new game)
    setGridSize: (state, action: PayloadAction<GridSize>) => {
      const newSize = action.payload
      if (newSize !== state.gridSize) {
        // Create new replay tracking with fresh seed
        const seed = generateSeed()
        const rng = new SeededRandom(seed)
        
        // Initialize grid with new size
        state.grid = initializeGridSeeded(rng, newSize)
        state.gridSize = newSize
        state.score = 0
        state.gameStatus = GameStatus.PLAYING
        state.highestTile = getHighestTile(state.grid)
        state.moveCount = 0
        state.startTime = Date.now()
        // Reset undo system for new game
        state.history = []
        state.undosRemaining = MAX_UNDOS
        // Initialize replay tracking
        state.replay = {
          seed,
          moves: '',
          rngState: rng.getSeed()
        }
        // Reset merge count for game modes
        state.mergeCount = 0
      }
    },

    // Set the entire grid (for testing/initialization)
    setGrid: (state, action: PayloadAction<Grid>) => {
      state.grid = action.payload
      state.highestTile = getHighestTile(state.grid)
    },

    // Move tiles up
    moveUp: (state) => {
      if (
        state.gameStatus !== GameStatus.PLAYING &&
        state.gameStatus !== GameStatus.ENDLESS
      ) {
        return
      }
      const result = moveUpLogic(state.grid)
      handlePostMove(state, result, 'U')
    },

    // Move tiles down
    moveDown: (state) => {
      if (
        state.gameStatus !== GameStatus.PLAYING &&
        state.gameStatus !== GameStatus.ENDLESS
      ) {
        return
      }
      const result = moveDownLogic(state.grid)
      handlePostMove(state, result, 'D')
    },

    // Move tiles left
    moveLeft: (state) => {
      if (
        state.gameStatus !== GameStatus.PLAYING &&
        state.gameStatus !== GameStatus.ENDLESS
      ) {
        return
      }
      const result = moveLeftLogic(state.grid)
      handlePostMove(state, result, 'L')
    },

    // Move tiles right
    moveRight: (state) => {
      if (
        state.gameStatus !== GameStatus.PLAYING &&
        state.gameStatus !== GameStatus.ENDLESS
      ) {
        return
      }
      const result = moveRightLogic(state.grid)
      handlePostMove(state, result, 'R')
    },

    // Update score
    updateScore: (state, action: PayloadAction<number>) => {
      state.score += action.payload
      if (state.score > state.highScore) {
        state.highScore = state.score
      }
    },

    // Update game status
    setGameStatus: (state, action: PayloadAction<GameStatus>) => {
      state.gameStatus = action.payload
    },

    // Update highest tile
    updateHighestTile: (state, action: PayloadAction<number>) => {
      if (action.payload > state.highestTile) {
        state.highestTile = action.payload
      }
    },

    // Continue game in endless mode after winning
    continueEndless: (state) => {
      if (state.gameStatus === GameStatus.WON) {
        state.gameStatus = GameStatus.ENDLESS
      }
    },

    // Restore game state from localStorage
    restoreState: (state) => {
      const restoredState = loadPersistedState()
      state.grid = restoredState.grid
      state.gridSize = restoredState.gridSize
      state.score = restoredState.score
      state.highScore = restoredState.highScore
      state.gameStatus = restoredState.gameStatus
      state.highestTile = restoredState.highestTile
      state.moveCount = restoredState.moveCount
      state.startTime = restoredState.startTime
      // Reset undo on restore (history is session-only)
      state.history = []
      state.undosRemaining = MAX_UNDOS
      // Reset replay on restore (cannot restore replay from localStorage)
      state.replay = createInitialReplayState()
    },

    // Update high score
    setHighScore: (state, action: PayloadAction<number>) => {
      state.highScore = action.payload
    },

    // Undo the last move (if undos remaining and history available)
    undo: (state) => {
      // Can't undo if no undos remaining
      if (state.undosRemaining <= 0) {
        return
      }

      // Can't undo if no history
      if (state.history.length === 0) {
        return
      }

      // Can't undo if game is over (won or lost) - but allow in endless mode
      if (state.gameStatus === GameStatus.WON || state.gameStatus === GameStatus.LOST) {
        return
      }

      // Pop the last history entry
      const previousState = state.history.pop()
      if (!previousState) {
        return
      }

      // Restore the previous state
      state.grid = previousState.grid
      state.score = previousState.score
      state.highestTile = getHighestTile(state.grid)
      state.moveCount = Math.max(0, state.moveCount - 1)

      // Decrement undos remaining
      state.undosRemaining -= 1
    },

    // Auto-spawn a tile (for Survival mode)
    survivalAutoSpawn: (state) => {
      // Only spawn if game is active
      if (
        state.gameStatus !== GameStatus.PLAYING &&
        state.gameStatus !== GameStatus.ENDLESS
      ) {
        return
      }

      // Spawn a new tile using seeded random
      const rng = new SeededRandom(state.replay.rngState)
      state.grid = spawnTileSeeded(state.grid, rng)
      state.replay.rngState = rng.getSeed()

      // Update highest tile
      state.highestTile = getHighestTile(state.grid)

      // Check for game over after auto-spawn
      if (!hasValidMoves(state.grid)) {
        state.gameStatus = GameStatus.LOST
      }
    },
  },
})

export const {
  initGame,
  setGrid,
  setGridSize,
  moveUp,
  moveDown,
  moveLeft,
  moveRight,
  updateScore,
  setGameStatus,
  updateHighestTile,
  continueEndless,
  restoreState,
  setHighScore,
  undo,
  survivalAutoSpawn,
} = gameSlice.actions

// Re-export GameReplay type for use elsewhere
export type { GameReplay, MoveDirection } from '../utils/replay'

export default gameSlice.reducer
