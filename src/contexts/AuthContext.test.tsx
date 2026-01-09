/**
 * Tests for AuthContext
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { AuthProvider, useAuth } from './AuthContext'

// Mock Firebase modules
vi.mock('../firebase', () => ({
  initializeFirebase: vi.fn(() => false),
  isFirebaseConfigured: vi.fn(() => false),
}))

vi.mock('../firebase/auth', () => ({
  onAuthStateChange: vi.fn((callback) => {
    callback(null)
    return () => {}
  }),
  signInWithGoogle: vi.fn(),
  signInWithGitHub: vi.fn(),
  signOut: vi.fn(),
}))

// Test component that uses the auth context
function TestConsumer() {
  const { user, mode, isFirebaseAvailable, isLoading } = useAuth()
  return (
    <div>
      <span data-testid="mode">{mode}</span>
      <span data-testid="user">{user ? user.displayName : 'null'}</span>
      <span data-testid="firebase">{isFirebaseAvailable ? 'available' : 'unavailable'}</span>
      <span data-testid="loading">{isLoading ? 'loading' : 'ready'}</span>
    </div>
  )
}

describe('AuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('AuthProvider', () => {
    it('should default to guest mode when Firebase is not configured', async () => {
      render(
        <AuthProvider>
          <TestConsumer />
        </AuthProvider>
      )

      await waitFor(() => {
        expect(screen.getByTestId('loading')).toHaveTextContent('ready')
      })

      expect(screen.getByTestId('mode')).toHaveTextContent('guest')
      expect(screen.getByTestId('user')).toHaveTextContent('null')
      expect(screen.getByTestId('firebase')).toHaveTextContent('unavailable')
    })

    it('should provide auth context to children', () => {
      render(
        <AuthProvider>
          <TestConsumer />
        </AuthProvider>
      )

      expect(screen.getByTestId('mode')).toBeInTheDocument()
    })
  })

  describe('useAuth', () => {
    it('should throw error when used outside AuthProvider', () => {
      // Suppress console.error for this test
      const originalError = console.error
      console.error = vi.fn()

      expect(() => {
        render(<TestConsumer />)
      }).toThrow('useAuth must be used within an AuthProvider')

      console.error = originalError
    })

    it('should return guest mode by default', async () => {
      render(
        <AuthProvider>
          <TestConsumer />
        </AuthProvider>
      )

      await waitFor(() => {
        expect(screen.getByTestId('loading')).toHaveTextContent('ready')
      })

      expect(screen.getByTestId('mode')).toHaveTextContent('guest')
    })
  })

  describe('default values', () => {
    it('should have user as null in guest mode', async () => {
      render(
        <AuthProvider>
          <TestConsumer />
        </AuthProvider>
      )

      await waitFor(() => {
        expect(screen.getByTestId('loading')).toHaveTextContent('ready')
      })

      expect(screen.getByTestId('user')).toHaveTextContent('null')
    })
  })
})
