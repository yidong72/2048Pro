/**
 * UserStatus Component
 * 
 * Displays the current user status (Guest or authenticated)
 * and provides sign-in/sign-out options.
 */

import { memo, useState } from 'react'
import { useAuth } from '../contexts'
import SyncIndicator from './SyncIndicator'

/**
 * UserStatus component - shows auth status and sign-in/sign-out options
 */
const UserStatus = memo(function UserStatus() {
  const { user, mode, isFirebaseAvailable, isLoading, signInWithGoogle, signInWithGitHub, signOut } = useAuth()
  const [isSigningIn, setIsSigningIn] = useState(false)
  const [showSignInOptions, setShowSignInOptions] = useState(false)

  // Handle Google sign in
  const handleGoogleSignIn = async () => {
    setIsSigningIn(true)
    try {
      await signInWithGoogle()
    } finally {
      setIsSigningIn(false)
      setShowSignInOptions(false)
    }
  }

  // Handle GitHub sign in
  const handleGitHubSignIn = async () => {
    setIsSigningIn(true)
    try {
      await signInWithGitHub()
    } finally {
      setIsSigningIn(false)
      setShowSignInOptions(false)
    }
  }

  // Handle sign out
  const handleSignOut = async () => {
    await signOut()
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-text-dark opacity-70 transition-colors duration-300">
        <span className="animate-pulse">Loading...</span>
      </div>
    )
  }

  // Authenticated user view
  if (mode === 'authenticated' && user) {
    return (
      <div className="flex items-center gap-2">
        {/* Cloud sync indicator */}
        <SyncIndicator />
        
        {/* User avatar and name */}
        <div className="flex items-center gap-2">
          {user.photoURL ? (
            <img 
              src={user.photoURL} 
              alt={user.displayName || 'User avatar'} 
              className="w-8 h-8 rounded-full"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-game-board flex items-center justify-center text-text-light text-sm">
              {user.displayName?.charAt(0) || '?'}
            </div>
          )}
          <span className="text-sm text-text-dark hidden sm:inline transition-colors duration-300">
            {user.displayName || user.email}
          </span>
        </div>
        
        {/* Sign out button */}
        <button
          onClick={handleSignOut}
          className="text-xs bg-game-board hover:bg-opacity-90 text-text-light px-2 py-1 rounded transition-all duration-150"
          aria-label="Sign out"
        >
          Sign out
        </button>
      </div>
    )
  }

  // Guest mode view
  return (
    <div className="flex items-center gap-2">
      {/* Guest indicator */}
      <div 
        className="flex items-center gap-1 text-sm text-text-dark opacity-70 transition-colors duration-300"
        role="status"
        aria-label="Playing as guest. Data stored locally."
      >
        <span aria-hidden="true">👤</span>
        <span>Guest</span>
      </div>

      {/* Sign in options (only show if Firebase is available) */}
      {isFirebaseAvailable && (
        <div className="relative">
          {/* Sign in to sync button */}
          <button
            onClick={() => setShowSignInOptions(!showSignInOptions)}
            disabled={isSigningIn}
            className="text-xs bg-tile-64 hover:bg-opacity-90 text-white px-2 py-1 rounded transition-all duration-150 disabled:opacity-50"
            aria-label="Sign in to sync your progress across devices"
            aria-expanded={showSignInOptions}
          >
            {isSigningIn ? 'Signing in...' : 'Sign in to sync'}
          </button>

          {/* Sign in dropdown */}
          {showSignInOptions && !isSigningIn && (
            <div 
              className="absolute right-0 top-full mt-1 bg-background-main border border-game-board rounded-md shadow-lg z-50 min-w-[160px] transition-colors duration-300"
              role="menu"
              aria-label="Sign in options"
            >
              <button
                onClick={handleGoogleSignIn}
                className="w-full text-left px-3 py-2 text-sm text-text-dark hover:bg-game-board hover:text-text-light transition-colors duration-150 rounded-t-md"
                role="menuitem"
              >
                <span aria-hidden="true">🔵</span> Sign in with Google
              </button>
              <button
                onClick={handleGitHubSignIn}
                className="w-full text-left px-3 py-2 text-sm text-text-dark hover:bg-game-board hover:text-text-light transition-colors duration-150 rounded-b-md"
                role="menuitem"
              >
                <span aria-hidden="true">⚫</span> Sign in with GitHub
              </button>
            </div>
          )}
        </div>
      )}

      {/* Local-only indicator when Firebase is not available */}
      {!isFirebaseAvailable && (
        <span className="text-xs text-text-dark opacity-50 transition-colors duration-300">
          (Local only)
        </span>
      )}
    </div>
  )
})

export default UserStatus
