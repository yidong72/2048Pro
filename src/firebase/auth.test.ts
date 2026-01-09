/**
 * Tests for Firebase Authentication Module
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock Firebase Auth
const mockSignInWithPopup = vi.fn()
const mockSignOut = vi.fn()
const mockOnAuthStateChanged = vi.fn()

vi.mock('firebase/auth', () => ({
  signInWithPopup: (...args: unknown[]) => mockSignInWithPopup(...args),
  signOut: (...args: unknown[]) => mockSignOut(...args),
  onAuthStateChanged: (...args: unknown[]) => mockOnAuthStateChanged(...args),
  GoogleAuthProvider: vi.fn(() => ({ providerId: 'google.com' })),
  GithubAuthProvider: vi.fn(() => ({ providerId: 'github.com' })),
}))

describe('Firebase Auth', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.clearAllMocks()
  })

  describe('signInWithGoogle', () => {
    it('should return null when Firebase is not initialized', async () => {
      vi.doMock('./index', () => ({
        getFirebaseAuth: () => null,
        isFirebaseInitialized: () => false,
      }))

      const { signInWithGoogle } = await import('./auth')
      const result = await signInWithGoogle()
      
      expect(result).toBeNull()
    })

    it('should return user profile on successful sign-in', async () => {
      const mockUser = {
        uid: 'test-uid',
        email: 'test@example.com',
        displayName: 'Test User',
        photoURL: 'https://example.com/photo.jpg',
        providerData: [{ providerId: 'google.com' }],
      }

      mockSignInWithPopup.mockResolvedValue({ user: mockUser })

      vi.doMock('./index', () => ({
        getFirebaseAuth: () => ({ currentUser: null }),
        isFirebaseInitialized: () => true,
      }))

      const { signInWithGoogle } = await import('./auth')
      const result = await signInWithGoogle()
      
      expect(result).toEqual({
        uid: 'test-uid',
        email: 'test@example.com',
        displayName: 'Test User',
        photoURL: 'https://example.com/photo.jpg',
        provider: 'google',
      })
    })

    it('should return null on sign-in error', async () => {
      mockSignInWithPopup.mockRejectedValue(new Error('Auth error'))

      vi.doMock('./index', () => ({
        getFirebaseAuth: () => ({ currentUser: null }),
        isFirebaseInitialized: () => true,
      }))

      const { signInWithGoogle } = await import('./auth')
      const result = await signInWithGoogle()
      
      expect(result).toBeNull()
    })
  })

  describe('signInWithGitHub', () => {
    it('should return null when Firebase is not initialized', async () => {
      vi.doMock('./index', () => ({
        getFirebaseAuth: () => null,
        isFirebaseInitialized: () => false,
      }))

      const { signInWithGitHub } = await import('./auth')
      const result = await signInWithGitHub()
      
      expect(result).toBeNull()
    })

    it('should return user profile on successful sign-in', async () => {
      const mockUser = {
        uid: 'github-uid',
        email: 'github@example.com',
        displayName: 'GitHub User',
        photoURL: 'https://github.com/photo.jpg',
        providerData: [{ providerId: 'github.com' }],
      }

      mockSignInWithPopup.mockResolvedValue({ user: mockUser })

      vi.doMock('./index', () => ({
        getFirebaseAuth: () => ({ currentUser: null }),
        isFirebaseInitialized: () => true,
      }))

      const { signInWithGitHub } = await import('./auth')
      const result = await signInWithGitHub()
      
      expect(result).toEqual({
        uid: 'github-uid',
        email: 'github@example.com',
        displayName: 'GitHub User',
        photoURL: 'https://github.com/photo.jpg',
        provider: 'github',
      })
    })
  })

  describe('signOut', () => {
    it('should return true when auth is null', async () => {
      vi.doMock('./index', () => ({
        getFirebaseAuth: () => null,
        isFirebaseInitialized: () => false,
      }))

      const { signOut } = await import('./auth')
      const result = await signOut()
      
      expect(result).toBe(true)
    })

    it('should return true on successful sign out', async () => {
      mockSignOut.mockResolvedValue(undefined)

      vi.doMock('./index', () => ({
        getFirebaseAuth: () => ({ currentUser: { uid: 'test' } }),
        isFirebaseInitialized: () => true,
      }))

      const { signOut } = await import('./auth')
      const result = await signOut()
      
      expect(result).toBe(true)
    })

    it('should return false on sign out error', async () => {
      mockSignOut.mockRejectedValue(new Error('Sign out error'))

      vi.doMock('./index', () => ({
        getFirebaseAuth: () => ({ currentUser: { uid: 'test' } }),
        isFirebaseInitialized: () => true,
      }))

      const { signOut } = await import('./auth')
      const result = await signOut()
      
      expect(result).toBe(false)
    })
  })

  describe('getCurrentUser', () => {
    it('should return null when auth is not initialized', async () => {
      vi.doMock('./index', () => ({
        getFirebaseAuth: () => null,
        isFirebaseInitialized: () => false,
      }))

      const { getCurrentUser } = await import('./auth')
      const result = getCurrentUser()
      
      expect(result).toBeNull()
    })

    it('should return null when no user is signed in', async () => {
      vi.doMock('./index', () => ({
        getFirebaseAuth: () => ({ currentUser: null }),
        isFirebaseInitialized: () => true,
      }))

      const { getCurrentUser } = await import('./auth')
      const result = getCurrentUser()
      
      expect(result).toBeNull()
    })

    it('should return user profile when user is signed in', async () => {
      const mockUser = {
        uid: 'current-uid',
        email: 'current@example.com',
        displayName: 'Current User',
        photoURL: 'https://example.com/current.jpg',
        providerData: [{ providerId: 'google.com' }],
      }

      vi.doMock('./index', () => ({
        getFirebaseAuth: () => ({ currentUser: mockUser }),
        isFirebaseInitialized: () => true,
      }))

      const { getCurrentUser } = await import('./auth')
      const result = getCurrentUser()
      
      expect(result).toEqual({
        uid: 'current-uid',
        email: 'current@example.com',
        displayName: 'Current User',
        photoURL: 'https://example.com/current.jpg',
        provider: 'google',
      })
    })
  })

  describe('onAuthStateChange', () => {
    it('should return no-op function when auth is null', async () => {
      vi.doMock('./index', () => ({
        getFirebaseAuth: () => null,
        isFirebaseInitialized: () => false,
      }))

      const callback = vi.fn()
      const { onAuthStateChange } = await import('./auth')
      const unsubscribe = onAuthStateChange(callback)
      
      expect(callback).toHaveBeenCalledWith(null)
      expect(typeof unsubscribe).toBe('function')
    })

    it('should subscribe to auth state changes', async () => {
      const mockUnsubscribe = vi.fn()
      mockOnAuthStateChanged.mockReturnValue(mockUnsubscribe)

      vi.doMock('./index', () => ({
        getFirebaseAuth: () => ({ currentUser: null }),
        isFirebaseInitialized: () => true,
      }))

      const callback = vi.fn()
      const { onAuthStateChange } = await import('./auth')
      const unsubscribe = onAuthStateChange(callback)
      
      expect(mockOnAuthStateChanged).toHaveBeenCalled()
      expect(unsubscribe).toBe(mockUnsubscribe)
    })
  })
})
