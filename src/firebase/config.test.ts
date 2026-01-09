/**
 * Tests for Firebase Configuration Module
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// Store original import.meta.env
const originalEnv = { ...import.meta.env }

describe('Firebase Config', () => {
  beforeEach(() => {
    // Reset modules before each test to get fresh imports
    vi.resetModules()
  })

  afterEach(() => {
    // Restore original environment
    Object.assign(import.meta.env, originalEnv)
  })

  describe('validateConfig', () => {
    it('should return null when Firebase config is not set', async () => {
      // Clear Firebase env vars
      vi.stubEnv('VITE_FIREBASE_API_KEY', '')
      vi.stubEnv('VITE_FIREBASE_AUTH_DOMAIN', '')
      vi.stubEnv('VITE_FIREBASE_PROJECT_ID', '')
      vi.stubEnv('VITE_FIREBASE_STORAGE_BUCKET', '')
      vi.stubEnv('VITE_FIREBASE_MESSAGING_SENDER_ID', '')
      vi.stubEnv('VITE_FIREBASE_APP_ID', '')

      const { firebaseConfig, isFirebaseConfigured } = await import('./config')
      
      expect(firebaseConfig).toBeNull()
      expect(isFirebaseConfigured()).toBe(false)
    })

    it('should return null when only partial config is set', async () => {
      vi.stubEnv('VITE_FIREBASE_API_KEY', 'test-api-key')
      vi.stubEnv('VITE_FIREBASE_AUTH_DOMAIN', '')
      vi.stubEnv('VITE_FIREBASE_PROJECT_ID', '')
      vi.stubEnv('VITE_FIREBASE_STORAGE_BUCKET', '')
      vi.stubEnv('VITE_FIREBASE_MESSAGING_SENDER_ID', '')
      vi.stubEnv('VITE_FIREBASE_APP_ID', '')

      const { firebaseConfig, isFirebaseConfigured } = await import('./config')
      
      expect(firebaseConfig).toBeNull()
      expect(isFirebaseConfigured()).toBe(false)
    })

    it('should return config object when all values are set', async () => {
      vi.stubEnv('VITE_FIREBASE_API_KEY', 'test-api-key')
      vi.stubEnv('VITE_FIREBASE_AUTH_DOMAIN', 'test.firebaseapp.com')
      vi.stubEnv('VITE_FIREBASE_PROJECT_ID', 'test-project')
      vi.stubEnv('VITE_FIREBASE_STORAGE_BUCKET', 'test.appspot.com')
      vi.stubEnv('VITE_FIREBASE_MESSAGING_SENDER_ID', '123456789')
      vi.stubEnv('VITE_FIREBASE_APP_ID', '1:123:web:abc')

      const { firebaseConfig, isFirebaseConfigured } = await import('./config')
      
      expect(firebaseConfig).not.toBeNull()
      expect(firebaseConfig).toEqual({
        apiKey: 'test-api-key',
        authDomain: 'test.firebaseapp.com',
        projectId: 'test-project',
        storageBucket: 'test.appspot.com',
        messagingSenderId: '123456789',
        appId: '1:123:web:abc',
      })
      expect(isFirebaseConfigured()).toBe(true)
    })
  })

  describe('isFirebaseConfigured', () => {
    it('should return false when config is null', async () => {
      vi.stubEnv('VITE_FIREBASE_API_KEY', '')
      
      const { isFirebaseConfigured } = await import('./config')
      
      expect(isFirebaseConfigured()).toBe(false)
    })
  })
})
