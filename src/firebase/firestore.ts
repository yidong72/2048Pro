/**
 * Firestore Service Module
 * 
 * Provides Firestore database operations for game state persistence
 */

import { 
  doc, 
  setDoc, 
  getDoc, 
  onSnapshot,
  serverTimestamp,
  Timestamp,
  Unsubscribe
} from 'firebase/firestore'
import { getFirestoreDb, isFirebaseInitialized } from './index'
import type { Grid } from '../store/gameSlice'

/**
 * Game state document structure in Firestore
 */
export interface GameStateDocument {
  grid: Grid
  score: number
  highScore: number
  gameStatus: string
  highestTile: number
  moveCount: number
  startTime: number | null
  lastUpdated: Timestamp
}

/**
 * Collection and document paths
 */
const COLLECTIONS = {
  USERS: 'users',
  GAME_STATE: 'gameState',
} as const

/**
 * Get the game state document reference for a user
 */
const getGameStateRef = (userId: string) => {
  const db = getFirestoreDb()
  if (!db) return null
  return doc(db, COLLECTIONS.USERS, userId, COLLECTIONS.GAME_STATE, 'current')
}

/**
 * Save game state to Firestore
 * @param userId - The authenticated user's ID
 * @param gameState - The game state to save
 */
export const saveGameStateToCloud = async (
  userId: string,
  gameState: Omit<GameStateDocument, 'lastUpdated'>
): Promise<boolean> => {
  if (!isFirebaseInitialized()) {
    console.warn('Firebase not initialized. Cannot save to cloud.')
    return false
  }

  const docRef = getGameStateRef(userId)
  if (!docRef) return false

  try {
    await setDoc(docRef, {
      ...gameState,
      lastUpdated: serverTimestamp(),
    })
    return true
  } catch (error) {
    console.error('Failed to save game state to cloud:', error)
    return false
  }
}

/**
 * Load game state from Firestore
 * @param userId - The authenticated user's ID
 * @returns The game state or null if not found
 */
export const loadGameStateFromCloud = async (
  userId: string
): Promise<GameStateDocument | null> => {
  if (!isFirebaseInitialized()) {
    console.warn('Firebase not initialized. Cannot load from cloud.')
    return null
  }

  const docRef = getGameStateRef(userId)
  if (!docRef) return null

  try {
    const docSnap = await getDoc(docRef)
    if (docSnap.exists()) {
      return docSnap.data() as GameStateDocument
    }
    return null
  } catch (error) {
    console.error('Failed to load game state from cloud:', error)
    return null
  }
}

/**
 * Subscribe to real-time game state updates
 * @param userId - The authenticated user's ID
 * @param onUpdate - Callback when game state updates
 * @returns Unsubscribe function
 */
export const subscribeToGameState = (
  userId: string,
  onUpdate: (gameState: GameStateDocument | null) => void
): Unsubscribe | null => {
  if (!isFirebaseInitialized()) {
    console.warn('Firebase not initialized. Cannot subscribe to updates.')
    return null
  }

  const docRef = getGameStateRef(userId)
  if (!docRef) return null

  return onSnapshot(
    docRef,
    (docSnap) => {
      if (docSnap.exists()) {
        onUpdate(docSnap.data() as GameStateDocument)
      } else {
        onUpdate(null)
      }
    },
    (error) => {
      console.error('Error subscribing to game state:', error)
      onUpdate(null)
    }
  )
}
