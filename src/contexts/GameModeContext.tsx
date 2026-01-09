/**
 * Game Mode Context
 * 
 * Manages game mode state for Classic, Time Rush, and Survival modes
 */

import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react'
import { useAppDispatch, useAppSelector } from '../hooks'
import { GameStatus, initGame, setGameStatus } from '../store/gameSlice'
import { spawnTileSeeded, SeededRandom } from '../utils/replay'

/**
 * Available game modes
 */
export type GameMode = 'classic' | 'timeRush' | 'survival'

/**
 * Time Rush configuration
 */
const TIME_RUSH_CONFIG = {
  initialTime: 60,         // 60 seconds starting time
  timePerMerge: 1,         // 1 second added per merge
  warningThreshold: 10,    // Show warning at 10 seconds
}

/**
 * Survival configuration
 */
const SURVIVAL_CONFIG = {
  spawnInterval: 5000,     // 5 seconds between auto-spawns
}

/**
 * Game mode context state
 */
export interface GameModeState {
  mode: GameMode
  // Time Rush state
  timer: number | null
  isTimerRunning: boolean
  // Survival state
  autoSpawnProgress: number  // 0-100 percent until next spawn
  lastMergeCount: number
}

/**
 * Game mode context interface
 */
export interface GameModeContextType extends GameModeState {
  setMode: (mode: GameMode) => void
  startGame: () => void
  pauseTimer: () => void
  resumeTimer: () => void
  addMergeTime: (mergeCount: number) => void
  resetMode: () => void
}

const GameModeContext = createContext<GameModeContextType | undefined>(undefined)

/**
 * Game Mode Provider component
 */
export const GameModeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const dispatch = useAppDispatch()
  const gameStatus = useAppSelector((state) => state.game.gameStatus)
  const grid = useAppSelector((state) => state.game.grid)
  const replay = useAppSelector((state) => state.game.replay)
  
  // Game mode state
  const [mode, setModeState] = useState<GameMode>('classic')
  const [timer, setTimer] = useState<number | null>(null)
  const [isTimerRunning, setIsTimerRunning] = useState(false)
  const [autoSpawnProgress, setAutoSpawnProgress] = useState(0)
  const [lastMergeCount, setLastMergeCount] = useState(0)
  
  // Refs for intervals
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const autoSpawnIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const lastSpawnTimeRef = useRef<number>(Date.now())

  /**
   * Set game mode
   */
  const setMode = useCallback((newMode: GameMode) => {
    setModeState(newMode)
    // Reset mode-specific state
    setTimer(newMode === 'timeRush' ? TIME_RUSH_CONFIG.initialTime : null)
    setIsTimerRunning(false)
    setAutoSpawnProgress(0)
    setLastMergeCount(0)
    lastSpawnTimeRef.current = Date.now()
  }, [])

  /**
   * Start a new game with the current mode
   */
  const startGame = useCallback(() => {
    dispatch(initGame())
    
    if (mode === 'timeRush') {
      setTimer(TIME_RUSH_CONFIG.initialTime)
      setIsTimerRunning(true)
    } else if (mode === 'survival') {
      setAutoSpawnProgress(0)
      lastSpawnTimeRef.current = Date.now()
    }
    
    setLastMergeCount(0)
  }, [dispatch, mode])

  /**
   * Pause the timer (Time Rush)
   */
  const pauseTimer = useCallback(() => {
    setIsTimerRunning(false)
  }, [])

  /**
   * Resume the timer (Time Rush)
   */
  const resumeTimer = useCallback(() => {
    if (mode === 'timeRush' && timer !== null && timer > 0) {
      setIsTimerRunning(true)
    }
  }, [mode, timer])

  /**
   * Add time for merges (Time Rush)
   */
  const addMergeTime = useCallback((mergeCount: number) => {
    if (mode === 'timeRush' && mergeCount > lastMergeCount) {
      const newMerges = mergeCount - lastMergeCount
      setTimer((prev) => {
        if (prev === null) return null
        return prev + (newMerges * TIME_RUSH_CONFIG.timePerMerge)
      })
      setLastMergeCount(mergeCount)
    }
  }, [mode, lastMergeCount])

  /**
   * Reset mode to default
   */
  const resetMode = useCallback(() => {
    setMode('classic')
  }, [setMode])

  /**
   * Time Rush timer logic
   */
  useEffect(() => {
    if (mode !== 'timeRush' || !isTimerRunning || timer === null) {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current)
        timerIntervalRef.current = null
      }
      return
    }

    // Don't run timer if game is over or won
    if (gameStatus === GameStatus.LOST || gameStatus === GameStatus.WON) {
      setIsTimerRunning(false)
      return
    }

    timerIntervalRef.current = setInterval(() => {
      setTimer((prev) => {
        if (prev === null || prev <= 0) {
          // Timer reached 0 - game over
          if (prev !== null && prev <= 0) {
            dispatch(setGameStatus(GameStatus.LOST))
          }
          setIsTimerRunning(false)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current)
        timerIntervalRef.current = null
      }
    }
  }, [mode, isTimerRunning, timer, gameStatus, dispatch])

  /**
   * Survival auto-spawn logic
   */
  useEffect(() => {
    if (mode !== 'survival') {
      if (autoSpawnIntervalRef.current) {
        clearInterval(autoSpawnIntervalRef.current)
        autoSpawnIntervalRef.current = null
      }
      return
    }

    // Don't auto-spawn if game is over or won
    if (gameStatus === GameStatus.LOST || gameStatus === GameStatus.WON) {
      return
    }

    // Only run when playing or in endless mode
    if (gameStatus !== GameStatus.PLAYING && gameStatus !== GameStatus.ENDLESS) {
      return
    }

    lastSpawnTimeRef.current = Date.now()

    autoSpawnIntervalRef.current = setInterval(() => {
      const elapsed = Date.now() - lastSpawnTimeRef.current
      const progress = Math.min(100, (elapsed / SURVIVAL_CONFIG.spawnInterval) * 100)
      setAutoSpawnProgress(progress)

      if (elapsed >= SURVIVAL_CONFIG.spawnInterval) {
        // Time to spawn a new tile!
        lastSpawnTimeRef.current = Date.now()
        setAutoSpawnProgress(0)
        
        // Dispatch auto-spawn event (handled by the game board)
        window.dispatchEvent(new CustomEvent('survival-auto-spawn'))
      }
    }, 100) // Update progress every 100ms

    return () => {
      if (autoSpawnIntervalRef.current) {
        clearInterval(autoSpawnIntervalRef.current)
        autoSpawnIntervalRef.current = null
      }
    }
  }, [mode, gameStatus])

  const value: GameModeContextType = {
    mode,
    timer,
    isTimerRunning,
    autoSpawnProgress,
    lastMergeCount,
    setMode,
    startGame,
    pauseTimer,
    resumeTimer,
    addMergeTime,
    resetMode,
  }

  return (
    <GameModeContext.Provider value={value}>
      {children}
    </GameModeContext.Provider>
  )
}

/**
 * Hook to access game mode context
 */
export const useGameMode = (): GameModeContextType => {
  const context = useContext(GameModeContext)
  if (context === undefined) {
    throw new Error('useGameMode must be used within a GameModeProvider')
  }
  return context
}

export { TIME_RUSH_CONFIG, SURVIVAL_CONFIG }
