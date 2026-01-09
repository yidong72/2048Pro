/**
 * Firebase Initialization Module
 * 
 * Initializes Firebase app, Firestore, and Auth services
 * Only initializes if Firebase is properly configured
 */

import { initializeApp, FirebaseApp } from 'firebase/app'
import { getFirestore, Firestore } from 'firebase/firestore'
import { getAuth, Auth } from 'firebase/auth'
import { firebaseConfig, isFirebaseConfigured } from './config'

// Firebase app instance
let app: FirebaseApp | null = null

// Firestore instance
let db: Firestore | null = null

// Auth instance
let auth: Auth | null = null

/**
 * Initialize Firebase services
 * Should be called once at app startup
 */
export const initializeFirebase = (): boolean => {
  if (!isFirebaseConfigured() || !firebaseConfig) {
    console.info('Firebase not configured. Running in guest mode only.')
    return false
  }

  try {
    // Initialize Firebase app
    app = initializeApp(firebaseConfig)
    
    // Initialize Firestore
    db = getFirestore(app)
    
    // Initialize Auth
    auth = getAuth(app)
    
    console.info('Firebase initialized successfully')
    return true
  } catch (error) {
    console.error('Failed to initialize Firebase:', error)
    return false
  }
}

/**
 * Get the Firebase app instance
 * @returns FirebaseApp instance or null if not initialized
 */
export const getFirebaseApp = (): FirebaseApp | null => app

/**
 * Get the Firestore database instance
 * @returns Firestore instance or null if not initialized
 */
export const getFirestoreDb = (): Firestore | null => db

/**
 * Get the Auth instance
 * @returns Auth instance or null if not initialized
 */
export const getFirebaseAuth = (): Auth | null => auth

/**
 * Check if Firebase is initialized and ready
 */
export const isFirebaseInitialized = (): boolean => {
  return app !== null && db !== null && auth !== null
}

// Re-export config utilities
export { isFirebaseConfigured } from './config'

// Re-export leaderboard utilities
export { 
  submitScore,
  submitScoreLegacy,
  fetchLeaderboard,
  subscribeToLeaderboard,
  getUserRank,
  checkRateLimit,
  getRemainingSubmissions,
} from './leaderboard'
export type { LeaderboardEntry, LeaderboardPeriod, ScoreSubmission, SubmissionResult } from './leaderboard'

// Re-export user stats utilities
export {
  loadUserStats,
  loadLocalStats,
  saveLocalStats,
  updateUserStats,
  computeStats,
  resetLocalStats,
} from './userStats'
export type { UserStats, ComputedUserStats } from './userStats'
