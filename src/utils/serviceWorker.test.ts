import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  isServiceWorkerSupported,
  registerServiceWorker,
  unregisterServiceWorker,
  getServiceWorkerStatus,
} from './serviceWorker'

describe('serviceWorker utilities', () => {
  // Store original navigator
  const originalNavigator = global.navigator

  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    // Restore navigator
    Object.defineProperty(global, 'navigator', {
      value: originalNavigator,
      writable: true,
    })
  })

  describe('isServiceWorkerSupported', () => {
    it('should return true when serviceWorker is in navigator', () => {
      Object.defineProperty(global, 'navigator', {
        value: {
          serviceWorker: {},
        },
        writable: true,
      })

      expect(isServiceWorkerSupported()).toBe(true)
    })

    it('should return false when serviceWorker is not in navigator', () => {
      Object.defineProperty(global, 'navigator', {
        value: {},
        writable: true,
      })

      expect(isServiceWorkerSupported()).toBe(false)
    })
  })

  describe('registerServiceWorker', () => {
    it('should return null when service workers are not supported', async () => {
      Object.defineProperty(global, 'navigator', {
        value: {},
        writable: true,
      })

      const result = await registerServiceWorker()
      expect(result).toBeNull()
    })

    it('should register service worker when supported', async () => {
      const mockRegistration = {
        scope: '/',
        addEventListener: vi.fn(),
      }

      const mockRegister = vi.fn().mockResolvedValue(mockRegistration)

      Object.defineProperty(global, 'navigator', {
        value: {
          serviceWorker: {
            register: mockRegister,
          },
        },
        writable: true,
      })

      const result = await registerServiceWorker()
      expect(mockRegister).toHaveBeenCalledWith('/sw.js', { scope: '/' })
      expect(result).toBe(mockRegistration)
    })

    it('should throw error when registration fails', async () => {
      const mockError = new Error('Registration failed')
      const mockRegister = vi.fn().mockRejectedValue(mockError)

      Object.defineProperty(global, 'navigator', {
        value: {
          serviceWorker: {
            register: mockRegister,
          },
        },
        writable: true,
      })

      await expect(registerServiceWorker()).rejects.toThrow('Registration failed')
    })
  })

  describe('unregisterServiceWorker', () => {
    it('should return false when service workers are not supported', async () => {
      Object.defineProperty(global, 'navigator', {
        value: {},
        writable: true,
      })

      const result = await unregisterServiceWorker()
      expect(result).toBe(false)
    })

    it('should unregister service worker when supported', async () => {
      const mockUnregister = vi.fn().mockResolvedValue(true)
      const mockReady = Promise.resolve({
        unregister: mockUnregister,
      })

      Object.defineProperty(global, 'navigator', {
        value: {
          serviceWorker: {
            ready: mockReady,
          },
        },
        writable: true,
      })

      const result = await unregisterServiceWorker()
      expect(mockUnregister).toHaveBeenCalled()
      expect(result).toBe(true)
    })
  })

  describe('getServiceWorkerStatus', () => {
    it('should return default status when service workers are not supported', async () => {
      Object.defineProperty(global, 'navigator', {
        value: {},
        writable: true,
      })

      const status = await getServiceWorkerStatus()
      expect(status).toEqual({
        registered: false,
        installing: false,
        waiting: false,
        active: false,
        error: null,
      })
    })

    it('should return status when service worker is registered', async () => {
      const mockRegistration = {
        installing: null,
        waiting: null,
        active: { state: 'activated' },
      }

      const mockGetRegistration = vi.fn().mockResolvedValue(mockRegistration)

      Object.defineProperty(global, 'navigator', {
        value: {
          serviceWorker: {
            getRegistration: mockGetRegistration,
          },
        },
        writable: true,
      })

      const status = await getServiceWorkerStatus()
      expect(status.registered).toBe(true)
      expect(status.active).toBe(true)
      expect(status.installing).toBe(false)
      expect(status.waiting).toBe(false)
    })

    it('should return registered false when no registration exists', async () => {
      const mockGetRegistration = vi.fn().mockResolvedValue(null)

      Object.defineProperty(global, 'navigator', {
        value: {
          serviceWorker: {
            getRegistration: mockGetRegistration,
          },
        },
        writable: true,
      })

      const status = await getServiceWorkerStatus()
      expect(status.registered).toBe(false)
    })
  })
})
