/**
 * Tests for UserStatus Component
 */

import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import UserStatus from './UserStatus'

// Mock the useAuth hook
const mockUseAuth = vi.fn()
vi.mock('../contexts', () => ({
  useAuth: () => mockUseAuth(),
}))

describe('UserStatus', () => {
  describe('loading state', () => {
    it('should show loading indicator when auth is loading', () => {
      mockUseAuth.mockReturnValue({
        user: null,
        mode: 'guest',
        isFirebaseAvailable: false,
        isLoading: true,
        signInWithGoogle: vi.fn(),
        signInWithGitHub: vi.fn(),
        signOut: vi.fn(),
      })

      render(<UserStatus />)

      expect(screen.getByText('Loading...')).toBeInTheDocument()
    })
  })

  describe('guest mode', () => {
    it('should show Guest indicator', () => {
      mockUseAuth.mockReturnValue({
        user: null,
        mode: 'guest',
        isFirebaseAvailable: false,
        isLoading: false,
        signInWithGoogle: vi.fn(),
        signInWithGitHub: vi.fn(),
        signOut: vi.fn(),
      })

      render(<UserStatus />)

      expect(screen.getByText('Guest')).toBeInTheDocument()
    })

    it('should show "(Local only)" when Firebase is not available', () => {
      mockUseAuth.mockReturnValue({
        user: null,
        mode: 'guest',
        isFirebaseAvailable: false,
        isLoading: false,
        signInWithGoogle: vi.fn(),
        signInWithGitHub: vi.fn(),
        signOut: vi.fn(),
      })

      render(<UserStatus />)

      expect(screen.getByText('(Local only)')).toBeInTheDocument()
    })

    it('should show "Sign in to sync" button when Firebase is available', () => {
      mockUseAuth.mockReturnValue({
        user: null,
        mode: 'guest',
        isFirebaseAvailable: true,
        isLoading: false,
        signInWithGoogle: vi.fn(),
        signInWithGitHub: vi.fn(),
        signOut: vi.fn(),
      })

      render(<UserStatus />)

      expect(screen.getByRole('button', { name: /sign in to sync/i })).toBeInTheDocument()
    })

    it('should toggle sign-in options dropdown on click', () => {
      mockUseAuth.mockReturnValue({
        user: null,
        mode: 'guest',
        isFirebaseAvailable: true,
        isLoading: false,
        signInWithGoogle: vi.fn(),
        signInWithGitHub: vi.fn(),
        signOut: vi.fn(),
      })

      render(<UserStatus />)

      const signInButton = screen.getByRole('button', { name: /sign in to sync/i })
      
      // Initially dropdown is not visible
      expect(screen.queryByText(/sign in with google/i)).not.toBeInTheDocument()
      
      // Click to show dropdown
      fireEvent.click(signInButton)
      expect(screen.getByText(/sign in with google/i)).toBeInTheDocument()
      expect(screen.getByText(/sign in with github/i)).toBeInTheDocument()
      
      // Click again to hide dropdown
      fireEvent.click(signInButton)
      expect(screen.queryByText(/sign in with google/i)).not.toBeInTheDocument()
    })

    it('should have accessible aria-label for guest status', () => {
      mockUseAuth.mockReturnValue({
        user: null,
        mode: 'guest',
        isFirebaseAvailable: false,
        isLoading: false,
        signInWithGoogle: vi.fn(),
        signInWithGitHub: vi.fn(),
        signOut: vi.fn(),
      })

      render(<UserStatus />)

      expect(screen.getByRole('status')).toHaveAttribute(
        'aria-label',
        'Playing as guest. Data stored locally.'
      )
    })
  })

  describe('authenticated mode', () => {
    const mockUser = {
      uid: 'test-uid',
      email: 'test@example.com',
      displayName: 'Test User',
      photoURL: 'https://example.com/photo.jpg',
      provider: 'google' as const,
    }

    it('should show user avatar and name', () => {
      mockUseAuth.mockReturnValue({
        user: mockUser,
        mode: 'authenticated',
        isFirebaseAvailable: true,
        isLoading: false,
        signInWithGoogle: vi.fn(),
        signInWithGitHub: vi.fn(),
        signOut: vi.fn(),
      })

      render(<UserStatus />)

      expect(screen.getByAltText('Test User')).toBeInTheDocument()
      expect(screen.getByText('Test User')).toBeInTheDocument()
    })

    it('should show sign out button', () => {
      mockUseAuth.mockReturnValue({
        user: mockUser,
        mode: 'authenticated',
        isFirebaseAvailable: true,
        isLoading: false,
        signInWithGoogle: vi.fn(),
        signInWithGitHub: vi.fn(),
        signOut: vi.fn(),
      })

      render(<UserStatus />)

      expect(screen.getByRole('button', { name: /sign out/i })).toBeInTheDocument()
    })

    it('should call signOut when sign out button is clicked', () => {
      const mockSignOut = vi.fn()
      mockUseAuth.mockReturnValue({
        user: mockUser,
        mode: 'authenticated',
        isFirebaseAvailable: true,
        isLoading: false,
        signInWithGoogle: vi.fn(),
        signInWithGitHub: vi.fn(),
        signOut: mockSignOut,
      })

      render(<UserStatus />)

      fireEvent.click(screen.getByRole('button', { name: /sign out/i }))
      expect(mockSignOut).toHaveBeenCalled()
    })

    it('should show fallback avatar when photoURL is null', () => {
      const userWithoutPhoto = {
        ...mockUser,
        photoURL: null,
      }
      mockUseAuth.mockReturnValue({
        user: userWithoutPhoto,
        mode: 'authenticated',
        isFirebaseAvailable: true,
        isLoading: false,
        signInWithGoogle: vi.fn(),
        signInWithGitHub: vi.fn(),
        signOut: vi.fn(),
      })

      render(<UserStatus />)

      // Should show first letter of display name
      expect(screen.getByText('T')).toBeInTheDocument()
    })

    it('should show email when displayName is null', () => {
      const userWithoutName = {
        ...mockUser,
        displayName: null,
      }
      mockUseAuth.mockReturnValue({
        user: userWithoutName,
        mode: 'authenticated',
        isFirebaseAvailable: true,
        isLoading: false,
        signInWithGoogle: vi.fn(),
        signInWithGitHub: vi.fn(),
        signOut: vi.fn(),
      })

      render(<UserStatus />)

      expect(screen.getByText('test@example.com')).toBeInTheDocument()
    })
  })

  describe('sign-in functionality', () => {
    it('should call signInWithGoogle when Google sign-in is clicked', async () => {
      const mockSignInWithGoogle = vi.fn().mockResolvedValue({ uid: 'test' })
      mockUseAuth.mockReturnValue({
        user: null,
        mode: 'guest',
        isFirebaseAvailable: true,
        isLoading: false,
        signInWithGoogle: mockSignInWithGoogle,
        signInWithGitHub: vi.fn(),
        signOut: vi.fn(),
      })

      render(<UserStatus />)

      // Open dropdown
      fireEvent.click(screen.getByRole('button', { name: /sign in to sync/i }))
      
      // Click Google sign-in
      fireEvent.click(screen.getByText(/sign in with google/i))
      
      expect(mockSignInWithGoogle).toHaveBeenCalled()
    })

    it('should call signInWithGitHub when GitHub sign-in is clicked', async () => {
      const mockSignInWithGitHub = vi.fn().mockResolvedValue({ uid: 'test' })
      mockUseAuth.mockReturnValue({
        user: null,
        mode: 'guest',
        isFirebaseAvailable: true,
        isLoading: false,
        signInWithGoogle: vi.fn(),
        signInWithGitHub: mockSignInWithGitHub,
        signOut: vi.fn(),
      })

      render(<UserStatus />)

      // Open dropdown
      fireEvent.click(screen.getByRole('button', { name: /sign in to sync/i }))
      
      // Click GitHub sign-in
      fireEvent.click(screen.getByText(/sign in with github/i))
      
      expect(mockSignInWithGitHub).toHaveBeenCalled()
    })
  })
})
