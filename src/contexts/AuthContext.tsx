/**
 * Authentication Context
 * 
 * Manages user authentication state across the app.
 * Default mode is Guest (no login required, data stored locally).
 */

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react'
import { 
  onAuthStateChange, 
  signInWithGoogle, 
  signInWithGitHub, 
  signOut as firebaseSignOut,
  UserProfile 
} from '../firebase/auth'
import { initializeFirebase, isFirebaseConfigured } from '../firebase'

/**
 * Auth mode - guest or authenticated
 */
export type AuthMode = 'guest' | 'authenticated'

/**
 * Auth context value interface
 */
export interface AuthContextValue {
  /** Current user profile (null if guest) */
  user: UserProfile | null
  /** Current auth mode */
  mode: AuthMode
  /** Whether Firebase is available for authentication */
  isFirebaseAvailable: boolean
  /** Whether auth state is still loading */
  isLoading: boolean
  /** Sign in with Google */
  signInWithGoogle: () => Promise<UserProfile | null>
  /** Sign in with GitHub */
  signInWithGitHub: () => Promise<UserProfile | null>
  /** Sign out and return to guest mode */
  signOut: () => Promise<void>
}

/**
 * Default context value for guest mode
 */
const defaultContextValue: AuthContextValue = {
  user: null,
  mode: 'guest',
  isFirebaseAvailable: false,
  isLoading: true,
  signInWithGoogle: async () => null,
  signInWithGitHub: async () => null,
  signOut: async () => {},
}

/**
 * Auth context
 */
const AuthContext = createContext<AuthContextValue>(defaultContextValue)

/**
 * Auth provider props
 */
interface AuthProviderProps {
  children: ReactNode
}

/**
 * Auth provider component
 * Wraps the app and provides authentication state
 */
export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isFirebaseAvailable, setIsFirebaseAvailable] = useState(false)

  // Initialize Firebase and set up auth listener
  useEffect(() => {
    // Check if Firebase is configured
    if (!isFirebaseConfigured()) {
      console.info('Firebase not configured. Running in guest-only mode.')
      setIsLoading(false)
      return
    }

    // Initialize Firebase
    const initialized = initializeFirebase()
    setIsFirebaseAvailable(initialized)

    if (!initialized) {
      setIsLoading(false)
      return
    }

    // Subscribe to auth state changes
    const unsubscribe = onAuthStateChange((userProfile) => {
      setUser(userProfile)
      setIsLoading(false)
    })

    return () => {
      if (unsubscribe) {
        unsubscribe()
      }
    }
  }, [])

  // Compute auth mode
  const mode: AuthMode = user ? 'authenticated' : 'guest'

  // Sign in with Google handler
  const handleSignInWithGoogle = useCallback(async (): Promise<UserProfile | null> => {
    if (!isFirebaseAvailable) {
      console.warn('Firebase not available. Cannot sign in.')
      return null
    }
    return signInWithGoogle()
  }, [isFirebaseAvailable])

  // Sign in with GitHub handler
  const handleSignInWithGitHub = useCallback(async (): Promise<UserProfile | null> => {
    if (!isFirebaseAvailable) {
      console.warn('Firebase not available. Cannot sign in.')
      return null
    }
    return signInWithGitHub()
  }, [isFirebaseAvailable])

  // Sign out handler
  const handleSignOut = useCallback(async (): Promise<void> => {
    await firebaseSignOut()
    setUser(null)
  }, [])

  const value: AuthContextValue = {
    user,
    mode,
    isFirebaseAvailable,
    isLoading,
    signInWithGoogle: handleSignInWithGoogle,
    signInWithGitHub: handleSignInWithGitHub,
    signOut: handleSignOut,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

/**
 * Hook to access auth context
 */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
