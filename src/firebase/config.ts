/**
 * Firebase Configuration
 * 
 * This module exports the Firebase configuration object
 * loaded from environment variables (Vite uses VITE_ prefix)
 */

export interface FirebaseConfig {
  apiKey: string
  authDomain: string
  projectId: string
  storageBucket: string
  messagingSenderId: string
  appId: string
}

/**
 * Validate that all required Firebase config values are present
 */
const validateConfig = (): FirebaseConfig | null => {
  const config = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  }

  // Check if any required value is missing
  const missingKeys = Object.entries(config)
    .filter(([, value]) => !value)
    .map(([key]) => key)

  if (missingKeys.length > 0) {
    console.warn(
      `Firebase config incomplete. Missing: ${missingKeys.join(', ')}. ` +
      'App will run in guest mode only.'
    )
    return null
  }

  return config as FirebaseConfig
}

/**
 * Firebase configuration object
 * Will be null if config is incomplete (guest mode only)
 */
export const firebaseConfig = validateConfig()

/**
 * Check if Firebase is properly configured
 */
export const isFirebaseConfigured = (): boolean => {
  return firebaseConfig !== null
}
