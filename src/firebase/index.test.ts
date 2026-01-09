/**
 * Tests for Firebase Initialization Module
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock the Firebase modules
vi.mock('firebase/app', () => ({
  initializeApp: vi.fn(() => ({ name: 'test-app' })),
}))

vi.mock('firebase/firestore', () => ({
  getFirestore: vi.fn(() => ({ type: 'firestore' })),
}))

vi.mock('firebase/auth', () => ({
  getAuth: vi.fn(() => ({ type: 'auth' })),
}))

describe('Firebase Initialization', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.clearAllMocks()
  })

  describe('initializeFirebase', () => {
    it('should return false when Firebase is not configured', async () => {
      // Mock config to return null
      vi.doMock('./config', () => ({
        firebaseConfig: null,
        isFirebaseConfigured: () => false,
      }))

      const { initializeFirebase, isFirebaseInitialized } = await import('./index')
      
      const result = initializeFirebase()
      
      expect(result).toBe(false)
      expect(isFirebaseInitialized()).toBe(false)
    })

    it('should initialize Firebase when properly configured', async () => {
      // Mock config to return valid config
      vi.doMock('./config', () => ({
        firebaseConfig: {
          apiKey: 'test-key',
          authDomain: 'test.firebaseapp.com',
          projectId: 'test-project',
          storageBucket: 'test.appspot.com',
          messagingSenderId: '123',
          appId: '1:123:web:abc',
        },
        isFirebaseConfigured: () => true,
      }))

      const { initializeFirebase, isFirebaseInitialized, getFirebaseApp, getFirestoreDb, getFirebaseAuth } = await import('./index')
      
      const result = initializeFirebase()
      
      expect(result).toBe(true)
      expect(isFirebaseInitialized()).toBe(true)
      expect(getFirebaseApp()).not.toBeNull()
      expect(getFirestoreDb()).not.toBeNull()
      expect(getFirebaseAuth()).not.toBeNull()
    })
  })

  describe('getters before initialization', () => {
    it('should return null for all getters when not initialized', async () => {
      vi.doMock('./config', () => ({
        firebaseConfig: null,
        isFirebaseConfigured: () => false,
      }))

      const { getFirebaseApp, getFirestoreDb, getFirebaseAuth, isFirebaseInitialized } = await import('./index')
      
      expect(getFirebaseApp()).toBeNull()
      expect(getFirestoreDb()).toBeNull()
      expect(getFirebaseAuth()).toBeNull()
      expect(isFirebaseInitialized()).toBe(false)
    })
  })
})
