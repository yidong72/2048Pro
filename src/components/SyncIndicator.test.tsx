/**
 * Tests for SyncIndicator Component
 */

import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import SyncIndicator from './SyncIndicator'

// Mock the hooks and contexts
const mockUseAuth = vi.fn()
const mockUseCloudSync = vi.fn()

vi.mock('../contexts', () => ({
  useAuth: () => mockUseAuth(),
}))

vi.mock('../hooks', () => ({
  useCloudSync: () => mockUseCloudSync(),
}))

describe('SyncIndicator', () => {
  describe('guest mode', () => {
    it('should not render anything for guest mode', () => {
      mockUseAuth.mockReturnValue({ mode: 'guest' })
      mockUseCloudSync.mockReturnValue({
        syncStatus: 'idle',
        isEnabled: false,
        lastSyncTime: null,
      })

      const { container } = render(<SyncIndicator />)
      expect(container).toBeEmptyDOMElement()
    })

    it('should not render when sync is not enabled', () => {
      mockUseAuth.mockReturnValue({ mode: 'authenticated' })
      mockUseCloudSync.mockReturnValue({
        syncStatus: 'idle',
        isEnabled: false,
        lastSyncTime: null,
      })

      const { container } = render(<SyncIndicator />)
      expect(container).toBeEmptyDOMElement()
    })
  })

  describe('authenticated mode', () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({ mode: 'authenticated' })
    })

    it('should show syncing status', () => {
      mockUseCloudSync.mockReturnValue({
        syncStatus: 'syncing',
        isEnabled: true,
        lastSyncTime: null,
      })

      render(<SyncIndicator />)
      expect(screen.getByText('Syncing...')).toBeInTheDocument()
    })

    it('should show synced status', () => {
      mockUseCloudSync.mockReturnValue({
        syncStatus: 'synced',
        isEnabled: true,
        lastSyncTime: Date.now(),
      })

      render(<SyncIndicator />)
      expect(screen.getByText('Synced')).toBeInTheDocument()
    })

    it('should show error status', () => {
      mockUseCloudSync.mockReturnValue({
        syncStatus: 'error',
        isEnabled: true,
        lastSyncTime: null,
      })

      render(<SyncIndicator />)
      expect(screen.getByText('Sync error')).toBeInTheDocument()
    })

    it('should show offline status', () => {
      mockUseCloudSync.mockReturnValue({
        syncStatus: 'offline',
        isEnabled: true,
        lastSyncTime: null,
      })

      render(<SyncIndicator />)
      expect(screen.getByText('Offline')).toBeInTheDocument()
    })

    it('should show local status for idle', () => {
      mockUseCloudSync.mockReturnValue({
        syncStatus: 'idle',
        isEnabled: true,
        lastSyncTime: null,
      })

      render(<SyncIndicator />)
      expect(screen.getByText('Local')).toBeInTheDocument()
    })

    it('should have accessible role and aria-label', () => {
      mockUseCloudSync.mockReturnValue({
        syncStatus: 'synced',
        isEnabled: true,
        lastSyncTime: Date.now(),
      })

      render(<SyncIndicator />)
      const status = screen.getByRole('status')
      expect(status).toBeInTheDocument()
      expect(status).toHaveAttribute('aria-label')
    })
  })
})
