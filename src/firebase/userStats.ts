/**
 * User Statistics Service Module
 * 
 * Provides operations for tracking and retrieving user game statistics
 */

import { 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc,
  serverTimestamp,
  Timestamp,
  increment
} from 'firebase/firestore'
import { getFirestoreDb, isFirebaseInitialized } from './index'

/**
 * User statistics structure
 */
export interface UserStats {
  gamesPlayed: number
  gamesWon: number
  totalScore: number
  bestScore: number
  bestScoreDate: Timestamp | null
  highestTile: number
  totalMoves: number
  totalPlayTime: number // in seconds
  lastPlayed: Timestamp | null
}

/**
 * Computed statistics for display
 */
export interface ComputedUserStats extends UserStats {
  winRate: number
  averageScore: number
}

/**
 * Default stats for new users
 */
const DEFAULT_STATS: UserStats = {
  gamesPlayed: 0,
  gamesWon: 0,
  totalScore: 0,
  bestScore: 0,
  bestScoreDate: null,
  highestTile: 0,
  totalMoves: 0,
  totalPlayTime: 0,
  lastPlayed: null,
}

/**
 * Local storage key for guest mode stats
 */
const LOCAL_STATS_KEY = '2048-pro-user-stats'

/**
 * Collection path
 */
const USERS_COLLECTION = 'users'
const STATS_DOC = 'stats'

/**
 * Get user stats document reference
 */
const getStatsRef = (userId: string) => {
  const db = getFirestoreDb()
  if (!db) return null
  return doc(db, USERS_COLLECTION, userId, 'data', STATS_DOC)
}

/**
 * Load stats from localStorage (guest mode)
 */
export const loadLocalStats = (): UserStats => {
  try {
    const saved = localStorage.getItem(LOCAL_STATS_KEY)
    if (saved) {
      return JSON.parse(saved)
    }
  } catch (error) {
    console.error('Failed to load local stats:', error)
  }
  return { ...DEFAULT_STATS }
}

/**
 * Save stats to localStorage (guest mode)
 */
export const saveLocalStats = (stats: UserStats): void => {
  try {
    localStorage.setItem(LOCAL_STATS_KEY, JSON.stringify(stats))
  } catch (error) {
    console.error('Failed to save local stats:', error)
  }
}

/**
 * Load user stats from Firestore
 * @param userId - User ID
 * @returns User statistics or default stats if not found
 */
export const loadUserStats = async (userId: string): Promise<UserStats> => {
  if (!isFirebaseInitialized()) {
    return loadLocalStats()
  }

  const statsRef = getStatsRef(userId)
  if (!statsRef) return loadLocalStats()

  try {
    const docSnap = await getDoc(statsRef)
    if (docSnap.exists()) {
      return docSnap.data() as UserStats
    }
    // Initialize stats for new user
    await setDoc(statsRef, DEFAULT_STATS)
    return { ...DEFAULT_STATS }
  } catch (error) {
    console.error('Failed to load user stats:', error)
    return loadLocalStats()
  }
}

/**
 * Update user stats after a game ends
 * @param userId - User ID (null for guest mode)
 * @param gameResult - Game result data
 */
export const updateUserStats = async (
  userId: string | null,
  gameResult: {
    score: number
    won: boolean
    highestTile: number
    moveCount: number
    playTimeSeconds: number
  }
): Promise<UserStats> => {
  const { score, won, highestTile, moveCount, playTimeSeconds } = gameResult

  // Load current stats
  const currentStats = userId 
    ? await loadUserStats(userId)
    : loadLocalStats()

  // Calculate new stats
  const newStats: UserStats = {
    gamesPlayed: currentStats.gamesPlayed + 1,
    gamesWon: currentStats.gamesWon + (won ? 1 : 0),
    totalScore: currentStats.totalScore + score,
    bestScore: score > currentStats.bestScore ? score : currentStats.bestScore,
    bestScoreDate: score > currentStats.bestScore 
      ? Timestamp.now() 
      : currentStats.bestScoreDate,
    highestTile: highestTile > currentStats.highestTile 
      ? highestTile 
      : currentStats.highestTile,
    totalMoves: currentStats.totalMoves + moveCount,
    totalPlayTime: currentStats.totalPlayTime + playTimeSeconds,
    lastPlayed: Timestamp.now(),
  }

  // Save stats
  if (userId && isFirebaseInitialized()) {
    const statsRef = getStatsRef(userId)
    if (statsRef) {
      try {
        await setDoc(statsRef, newStats)
      } catch (error) {
        console.error('Failed to save user stats:', error)
      }
    }
  } else {
    // Guest mode - save to localStorage
    saveLocalStats(newStats)
  }

  return newStats
}

/**
 * Compute derived statistics
 * @param stats - Raw user stats
 * @returns Stats with computed values (win rate, average score)
 */
export const computeStats = (stats: UserStats): ComputedUserStats => {
  const winRate = stats.gamesPlayed > 0 
    ? (stats.gamesWon / stats.gamesPlayed) * 100 
    : 0

  const averageScore = stats.gamesPlayed > 0 
    ? Math.round(stats.totalScore / stats.gamesPlayed) 
    : 0

  return {
    ...stats,
    winRate: Math.round(winRate * 10) / 10, // Round to 1 decimal
    averageScore,
  }
}

/**
 * Reset local stats (for guest mode)
 */
export const resetLocalStats = (): void => {
  try {
    localStorage.removeItem(LOCAL_STATS_KEY)
  } catch (error) {
    console.error('Failed to reset local stats:', error)
  }
}
