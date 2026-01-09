/**
 * Leaderboard Service Module
 * 
 * Provides leaderboard operations for score submissions and rankings
 * Includes anti-cheat validation and rate limiting
 */

import { 
  collection,
  doc, 
  setDoc, 
  getDoc,
  getDocs,
  query,
  orderBy,
  limit,
  where,
  onSnapshot,
  serverTimestamp,
  Timestamp,
  Unsubscribe
} from 'firebase/firestore'
import { getFirestoreDb, isFirebaseInitialized } from './index'
import { validateReplay, type GameReplay } from '../utils/replay'

/**
 * Leaderboard time periods
 */
export type LeaderboardPeriod = 'daily' | 'weekly' | 'allTime'

/**
 * Leaderboard entry structure
 */
export interface LeaderboardEntry {
  id: string
  rank?: number
  userId: string
  displayName: string
  photoURL?: string
  score: number
  highestTile: number
  achievedAt: Timestamp
}

/**
 * Score submission payload with optional replay for validation
 */
export interface ScoreSubmission {
  userId: string
  displayName: string
  photoURL?: string
  score: number
  highestTile: number
  replay?: GameReplay  // Optional replay data for anti-cheat validation
}

/**
 * Result of score submission
 */
export interface SubmissionResult {
  success: boolean
  errorCode?: 'RATE_LIMITED' | 'VALIDATION_FAILED' | 'FIREBASE_ERROR' | 'NOT_INITIALIZED'
  errorMessage?: string
}

/**
 * Rate limiting configuration
 * Maximum 10 submissions per hour per user
 */
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000  // 1 hour
const MAX_SUBMISSIONS_PER_WINDOW = 10

/**
 * In-memory rate limit tracking
 * Maps userId to array of submission timestamps
 */
const rateLimitTracker = new Map<string, number[]>()

/**
 * Collection paths
 */
const COLLECTIONS = {
  LEADERBOARDS: 'leaderboards',
  DAILY: 'daily',
  WEEKLY: 'weekly',
  ALL_TIME: 'allTime',
  SCORES: 'scores',
} as const

/**
 * Get the start of the current day in UTC
 */
const getDayStart = (): Date => {
  const now = new Date()
  now.setUTCHours(0, 0, 0, 0)
  return now
}

/**
 * Get the start of the current week (Sunday) in UTC
 */
const getWeekStart = (): Date => {
  const now = new Date()
  const day = now.getUTCDay()
  now.setUTCDate(now.getUTCDate() - day)
  now.setUTCHours(0, 0, 0, 0)
  return now
}

/**
 * Get the period key for storing scores
 * Daily: YYYY-MM-DD
 * Weekly: YYYY-WXX (year-week number)
 */
const getPeriodKey = (period: LeaderboardPeriod): string => {
  const now = new Date()
  if (period === 'daily') {
    return now.toISOString().split('T')[0]
  }
  if (period === 'weekly') {
    const startOfYear = new Date(Date.UTC(now.getUTCFullYear(), 0, 1))
    const dayOfYear = Math.floor((now.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000))
    const weekNumber = Math.ceil((dayOfYear + 1) / 7)
    return `${now.getUTCFullYear()}-W${weekNumber.toString().padStart(2, '0')}`
  }
  return 'all'
}

/**
 * Get leaderboard collection reference
 */
const getLeaderboardRef = (period: LeaderboardPeriod) => {
  const db = getFirestoreDb()
  if (!db) return null
  
  const periodKey = getPeriodKey(period)
  const periodCollection = period === 'daily' ? COLLECTIONS.DAILY 
    : period === 'weekly' ? COLLECTIONS.WEEKLY 
    : COLLECTIONS.ALL_TIME
  
  return collection(db, COLLECTIONS.LEADERBOARDS, periodCollection, periodKey)
}

/**
 * Check if user is rate limited
 * @param userId - User ID to check
 * @returns true if user can submit, false if rate limited
 */
export const checkRateLimit = (userId: string): boolean => {
  const now = Date.now()
  const submissions = rateLimitTracker.get(userId) || []
  
  // Filter out timestamps outside the window
  const recentSubmissions = submissions.filter(
    timestamp => now - timestamp < RATE_LIMIT_WINDOW_MS
  )
  
  // Update tracker with only recent submissions
  rateLimitTracker.set(userId, recentSubmissions)
  
  return recentSubmissions.length < MAX_SUBMISSIONS_PER_WINDOW
}

/**
 * Record a submission for rate limiting
 * @param userId - User ID that submitted
 */
const recordSubmission = (userId: string): void => {
  const now = Date.now()
  const submissions = rateLimitTracker.get(userId) || []
  
  // Clean up old timestamps and add new one
  const recentSubmissions = submissions.filter(
    timestamp => now - timestamp < RATE_LIMIT_WINDOW_MS
  )
  recentSubmissions.push(now)
  
  rateLimitTracker.set(userId, recentSubmissions)
}

/**
 * Get remaining submissions allowed for a user
 * @param userId - User ID to check
 * @returns Number of remaining submissions in current window
 */
export const getRemainingSubmissions = (userId: string): number => {
  const now = Date.now()
  const submissions = rateLimitTracker.get(userId) || []
  
  const recentSubmissions = submissions.filter(
    timestamp => now - timestamp < RATE_LIMIT_WINDOW_MS
  )
  
  return Math.max(0, MAX_SUBMISSIONS_PER_WINDOW - recentSubmissions.length)
}

/**
 * Submit a score to all leaderboards with validation and rate limiting
 * @param submission - Score submission data with optional replay
 * @returns Submission result with success status and error details
 */
export const submitScore = async (submission: ScoreSubmission): Promise<SubmissionResult> => {
  if (!isFirebaseInitialized()) {
    console.warn('Firebase not initialized. Cannot submit score.')
    return {
      success: false,
      errorCode: 'NOT_INITIALIZED',
      errorMessage: 'Firebase is not initialized'
    }
  }

  const { userId, displayName, photoURL, score, highestTile, replay } = submission

  // Check rate limiting first
  if (!checkRateLimit(userId)) {
    const remaining = getRemainingSubmissions(userId)
    return {
      success: false,
      errorCode: 'RATE_LIMITED',
      errorMessage: `Rate limit exceeded. ${remaining} submissions remaining. Try again in an hour.`
    }
  }

  // Validate replay if provided (anti-cheat)
  if (replay) {
    const validationResult = validateReplay(replay)
    if (!validationResult.valid) {
      console.warn('Score validation failed:', validationResult.errorMessage)
      return {
        success: false,
        errorCode: 'VALIDATION_FAILED',
        errorMessage: validationResult.errorMessage || 'Score validation failed'
      }
    }
  }

  const now = serverTimestamp()

  try {
    // Record submission for rate limiting
    recordSubmission(userId)

    // Submit to all three leaderboards
    const periods: LeaderboardPeriod[] = ['daily', 'weekly', 'allTime']
    
    for (const period of periods) {
      const leaderboardRef = getLeaderboardRef(period)
      if (!leaderboardRef) continue

      // Use userId as document ID for easy lookup/update
      const scoreDocRef = doc(leaderboardRef, userId)
      
      // Check if user already has a higher score for this period
      const existingDoc = await getDoc(scoreDocRef)
      if (existingDoc.exists()) {
        const existingScore = existingDoc.data()?.score || 0
        if (existingScore >= score) {
          // Don't update if existing score is higher
          continue
        }
      }

      // Submit/update score (store replay for audit purposes)
      await setDoc(scoreDocRef, {
        userId,
        displayName,
        photoURL: photoURL || null,
        score,
        highestTile,
        achievedAt: now,
        // Store replay hash for verification (not full replay for storage efficiency)
        replayVerified: !!replay,
        replaySeed: replay?.initialSeed || null,
        replayMoveCount: replay?.moves?.length || 0,
      })
    }

    return { success: true }
  } catch (error) {
    console.error('Failed to submit score to leaderboard:', error)
    return {
      success: false,
      errorCode: 'FIREBASE_ERROR',
      errorMessage: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

/**
 * Legacy wrapper for backward compatibility
 * @deprecated Use submitScore with SubmissionResult return type
 */
export const submitScoreLegacy = async (submission: ScoreSubmission): Promise<boolean> => {
  const result = await submitScore(submission)
  return result.success
}

/**
 * Fetch top scores from a leaderboard
 * @param period - Time period for leaderboard
 * @param maxResults - Maximum number of results (default 100)
 * @returns Array of leaderboard entries with ranks
 */
export const fetchLeaderboard = async (
  period: LeaderboardPeriod,
  maxResults: number = 100
): Promise<LeaderboardEntry[]> => {
  if (!isFirebaseInitialized()) {
    console.warn('Firebase not initialized. Cannot fetch leaderboard.')
    return []
  }

  const leaderboardRef = getLeaderboardRef(period)
  if (!leaderboardRef) return []

  try {
    const q = query(
      leaderboardRef,
      orderBy('score', 'desc'),
      limit(maxResults)
    )

    const snapshot = await getDocs(q)
    const entries: LeaderboardEntry[] = []

    snapshot.docs.forEach((doc, index) => {
      const data = doc.data()
      entries.push({
        id: doc.id,
        rank: index + 1,
        userId: data.userId,
        displayName: data.displayName,
        photoURL: data.photoURL,
        score: data.score,
        highestTile: data.highestTile,
        achievedAt: data.achievedAt,
      })
    })

    return entries
  } catch (error) {
    console.error('Failed to fetch leaderboard:', error)
    return []
  }
}

/**
 * Subscribe to real-time leaderboard updates
 * @param period - Time period for leaderboard
 * @param maxResults - Maximum number of results
 * @param onUpdate - Callback when leaderboard updates
 * @returns Unsubscribe function
 */
export const subscribeToLeaderboard = (
  period: LeaderboardPeriod,
  maxResults: number,
  onUpdate: (entries: LeaderboardEntry[]) => void
): Unsubscribe | null => {
  if (!isFirebaseInitialized()) {
    console.warn('Firebase not initialized. Cannot subscribe to leaderboard.')
    return null
  }

  const leaderboardRef = getLeaderboardRef(period)
  if (!leaderboardRef) return null

  const q = query(
    leaderboardRef,
    orderBy('score', 'desc'),
    limit(maxResults)
  )

  return onSnapshot(
    q,
    (snapshot) => {
      const entries: LeaderboardEntry[] = []
      snapshot.docs.forEach((doc, index) => {
        const data = doc.data()
        entries.push({
          id: doc.id,
          rank: index + 1,
          userId: data.userId,
          displayName: data.displayName,
          photoURL: data.photoURL,
          score: data.score,
          highestTile: data.highestTile,
          achievedAt: data.achievedAt,
        })
      })
      onUpdate(entries)
    },
    (error) => {
      console.error('Error subscribing to leaderboard:', error)
      onUpdate([])
    }
  )
}

/**
 * Get a user's rank in a specific leaderboard period
 * @param userId - User ID to look up
 * @param period - Time period for leaderboard
 * @returns User's rank or null if not found
 */
export const getUserRank = async (
  userId: string,
  period: LeaderboardPeriod
): Promise<number | null> => {
  if (!isFirebaseInitialized()) {
    return null
  }

  const leaderboardRef = getLeaderboardRef(period)
  if (!leaderboardRef) return null

  try {
    // Get user's score
    const userDocRef = doc(leaderboardRef, userId)
    const userDoc = await getDoc(userDocRef)
    
    if (!userDoc.exists()) {
      return null
    }

    const userScore = userDoc.data()?.score || 0

    // Count how many scores are higher
    const q = query(
      leaderboardRef,
      where('score', '>', userScore)
    )
    
    const snapshot = await getDocs(q)
    return snapshot.size + 1
  } catch (error) {
    console.error('Failed to get user rank:', error)
    return null
  }
}
