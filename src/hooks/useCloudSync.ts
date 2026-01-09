/**
 * useCloudSync Hook
 * 
 * Manages synchronization of game state with Firestore for authenticated users.
 * Handles:
 * - Syncing game state to cloud after each move
 * - Loading state from cloud on sign-in
 * - Conflict resolution using timestamps
 */

import { useEffect, useRef, useCallback, useState } from 'react'
import { useAppSelector, useAppDispatch } from './index'
import { useAuth } from '../contexts'
import { setGrid, setGameStatus, setHighScore, GameStatus, type Grid } from '../store/gameSlice'
import {
  saveGameStateToCloud,
  loadGameStateFromCloud,
  subscribeToGameState,
  type GameStateDocument,
} from '../firebase/firestore'

/**
 * Cloud sync status
 */
export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error' | 'offline'

/**
 * Cloud sync hook return type
 */
export interface UseCloudSyncResult {
  /** Current sync status */
  syncStatus: SyncStatus
  /** Whether cloud sync is enabled (user is authenticated) */
  isEnabled: boolean
  /** Last sync timestamp */
  lastSyncTime: number | null
  /** Force sync now */
  syncNow: () => Promise<void>
  /** Load state from cloud */
  loadFromCloud: () => Promise<boolean>
}

/**
 * Compare two game states and return the more recent one
 * Uses timestamp for conflict resolution
 */
const resolveConflict = (
  localState: { lastUpdated: number },
  cloudState: { lastUpdated: number }
): 'local' | 'cloud' => {
  // Most recent timestamp wins
  return localState.lastUpdated >= cloudState.lastUpdated ? 'local' : 'cloud'
}

/**
 * Debounce delay for syncing (ms)
 */
const SYNC_DEBOUNCE_MS = 2000

/**
 * Hook to sync game state with cloud for authenticated users
 */
export const useCloudSync = (): UseCloudSyncResult => {
  const dispatch = useAppDispatch()
  const { user, mode } = useAuth()
  const gameState = useAppSelector((state) => state.game)
  
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle')
  const [lastSyncTime, setLastSyncTime] = useState<number | null>(null)
  
  // Track if we're in the initial load phase
  const isInitialLoad = useRef(true)
  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastSyncedState = useRef<string>('')
  
  // Check if cloud sync is enabled
  const isEnabled = mode === 'authenticated' && user !== null

  /**
   * Save current state to cloud
   */
  const saveToCloud = useCallback(async (): Promise<boolean> => {
    if (!user) return false

    const stateToSave = {
      grid: gameState.grid,
      score: gameState.score,
      highScore: gameState.highScore,
      gameStatus: gameState.gameStatus,
      highestTile: gameState.highestTile,
      moveCount: gameState.moveCount,
      startTime: gameState.startTime,
    }

    setSyncStatus('syncing')
    
    try {
      const success = await saveGameStateToCloud(user.uid, stateToSave)
      if (success) {
        setSyncStatus('synced')
        setLastSyncTime(Date.now())
        lastSyncedState.current = JSON.stringify(stateToSave)
        return true
      } else {
        setSyncStatus('error')
        return false
      }
    } catch (error) {
      console.error('Failed to save to cloud:', error)
      setSyncStatus('error')
      return false
    }
  }, [user, gameState])

  /**
   * Load state from cloud
   */
  const loadFromCloud = useCallback(async (): Promise<boolean> => {
    if (!user) return false

    try {
      const cloudState = await loadGameStateFromCloud(user.uid)
      
      if (!cloudState) {
        // No cloud state exists, save current local state
        await saveToCloud()
        return true
      }

      // Get local state timestamp
      const localLastUpdated = gameState.startTime || 0
      const cloudLastUpdated = cloudState.lastUpdated?.seconds 
        ? cloudState.lastUpdated.seconds * 1000 
        : 0

      // Resolve conflict
      const winner = resolveConflict(
        { lastUpdated: localLastUpdated },
        { lastUpdated: cloudLastUpdated }
      )

      if (winner === 'cloud') {
        // Apply cloud state to Redux
        dispatch(setGrid(cloudState.grid))
        dispatch(setGameStatus(cloudState.gameStatus as GameStatus))
        dispatch(setHighScore(cloudState.highScore))
        setLastSyncTime(cloudLastUpdated)
        return true
      } else {
        // Local is newer, sync to cloud
        await saveToCloud()
        return true
      }
    } catch (error) {
      console.error('Failed to load from cloud:', error)
      return false
    }
  }, [user, gameState, dispatch, saveToCloud])

  /**
   * Force sync now
   */
  const syncNow = useCallback(async (): Promise<void> => {
    if (!isEnabled) return
    await saveToCloud()
  }, [isEnabled, saveToCloud])

  // Load state from cloud when user signs in
  useEffect(() => {
    if (isEnabled && isInitialLoad.current) {
      isInitialLoad.current = false
      loadFromCloud()
    }
  }, [isEnabled, loadFromCloud])

  // Debounced sync on state changes
  useEffect(() => {
    if (!isEnabled) {
      setSyncStatus('offline')
      return
    }

    // Skip if state hasn't actually changed
    const currentStateStr = JSON.stringify({
      grid: gameState.grid,
      score: gameState.score,
      gameStatus: gameState.gameStatus,
    })
    
    if (currentStateStr === lastSyncedState.current) {
      return
    }

    // Clear existing timeout
    if (syncTimeoutRef.current) {
      clearTimeout(syncTimeoutRef.current)
    }

    // Schedule sync
    syncTimeoutRef.current = setTimeout(() => {
      saveToCloud()
    }, SYNC_DEBOUNCE_MS)

    return () => {
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current)
      }
    }
  }, [isEnabled, gameState.grid, gameState.score, gameState.gameStatus, saveToCloud])

  // Reset when user changes
  useEffect(() => {
    if (!isEnabled) {
      isInitialLoad.current = true
      lastSyncedState.current = ''
      setSyncStatus('idle')
      setLastSyncTime(null)
    }
  }, [isEnabled])

  // Subscribe to real-time updates from other devices
  useEffect(() => {
    if (!isEnabled || !user) return

    const unsubscribe = subscribeToGameState(user.uid, (cloudState) => {
      if (!cloudState) return

      // Check if this update is from another device (different from what we last synced)
      const cloudStateStr = JSON.stringify({
        grid: cloudState.grid,
        score: cloudState.score,
        gameStatus: cloudState.gameStatus,
      })

      if (cloudStateStr !== lastSyncedState.current) {
        // Another device made changes, apply them
        const cloudLastUpdated = cloudState.lastUpdated?.seconds 
          ? cloudState.lastUpdated.seconds * 1000 
          : 0
        
        const localLastUpdated = lastSyncTime || 0

        // Only apply if cloud is newer
        if (cloudLastUpdated > localLastUpdated) {
          dispatch(setGrid(cloudState.grid))
          dispatch(setGameStatus(cloudState.gameStatus as GameStatus))
          dispatch(setHighScore(cloudState.highScore))
          lastSyncedState.current = cloudStateStr
          setLastSyncTime(cloudLastUpdated)
        }
      }
    })

    return () => {
      if (unsubscribe) {
        unsubscribe()
      }
    }
  }, [isEnabled, user, dispatch, lastSyncTime])

  return {
    syncStatus,
    isEnabled,
    lastSyncTime,
    syncNow,
    loadFromCloud,
  }
}

export default useCloudSync
