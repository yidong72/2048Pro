/**
 * Firebase Authentication Service Module
 * 
 * Provides authentication operations for Google and GitHub sign-in
 */

import {
  signInWithPopup,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  GithubAuthProvider,
  User,
  Unsubscribe
} from 'firebase/auth'
import { getFirebaseAuth, isFirebaseInitialized } from './index'

/**
 * User profile information
 */
export interface UserProfile {
  uid: string
  email: string | null
  displayName: string | null
  photoURL: string | null
  provider: 'google' | 'github' | 'guest'
}

/**
 * Auth providers
 */
const googleProvider = new GoogleAuthProvider()
const githubProvider = new GithubAuthProvider()

/**
 * Convert Firebase User to UserProfile
 */
const userToProfile = (user: User): UserProfile => {
  // Determine the provider
  const providerId = user.providerData[0]?.providerId
  let provider: UserProfile['provider'] = 'guest'
  
  if (providerId === 'google.com') {
    provider = 'google'
  } else if (providerId === 'github.com') {
    provider = 'github'
  }

  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL,
    provider,
  }
}

/**
 * Sign in with Google
 * @returns User profile or null if sign-in failed
 */
export const signInWithGoogle = async (): Promise<UserProfile | null> => {
  const auth = getFirebaseAuth()
  if (!auth || !isFirebaseInitialized()) {
    console.warn('Firebase not initialized. Cannot sign in with Google.')
    return null
  }

  try {
    const result = await signInWithPopup(auth, googleProvider)
    return userToProfile(result.user)
  } catch (error) {
    console.error('Google sign-in failed:', error)
    return null
  }
}

/**
 * Sign in with GitHub
 * @returns User profile or null if sign-in failed
 */
export const signInWithGitHub = async (): Promise<UserProfile | null> => {
  const auth = getFirebaseAuth()
  if (!auth || !isFirebaseInitialized()) {
    console.warn('Firebase not initialized. Cannot sign in with GitHub.')
    return null
  }

  try {
    const result = await signInWithPopup(auth, githubProvider)
    return userToProfile(result.user)
  } catch (error) {
    console.error('GitHub sign-in failed:', error)
    return null
  }
}

/**
 * Sign out the current user
 */
export const signOut = async (): Promise<boolean> => {
  const auth = getFirebaseAuth()
  if (!auth) {
    return true // Already signed out if no auth
  }

  try {
    await firebaseSignOut(auth)
    return true
  } catch (error) {
    console.error('Sign out failed:', error)
    return false
  }
}

/**
 * Get the current authenticated user
 * @returns UserProfile or null if not authenticated
 */
export const getCurrentUser = (): UserProfile | null => {
  const auth = getFirebaseAuth()
  if (!auth || !auth.currentUser) {
    return null
  }
  return userToProfile(auth.currentUser)
}

/**
 * Subscribe to authentication state changes
 * @param callback - Called when auth state changes
 * @returns Unsubscribe function
 */
export const onAuthStateChange = (
  callback: (user: UserProfile | null) => void
): Unsubscribe | null => {
  const auth = getFirebaseAuth()
  if (!auth) {
    // Immediately call with null and return no-op unsubscribe
    callback(null)
    return () => {}
  }

  return onAuthStateChanged(auth, (user) => {
    if (user) {
      callback(userToProfile(user))
    } else {
      callback(null)
    }
  })
}
