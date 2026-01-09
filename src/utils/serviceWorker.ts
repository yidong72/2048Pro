/**
 * Service Worker registration utility for 2048 Pro
 * Enables offline play capability
 */

// Service worker registration status
export interface ServiceWorkerStatus {
  registered: boolean
  installing: boolean
  waiting: boolean
  active: boolean
  error: Error | null
}

/**
 * Check if service workers are supported
 */
export const isServiceWorkerSupported = (): boolean => {
  return 'serviceWorker' in navigator
}

/**
 * Register the service worker
 * Returns a promise that resolves when registration is complete
 */
export const registerServiceWorker = async (): Promise<ServiceWorkerRegistration | null> => {
  if (!isServiceWorkerSupported()) {
    console.log('[SW] Service workers not supported in this browser')
    return null
  }

  try {
    const registration = await navigator.serviceWorker.register('/sw.js', {
      scope: '/',
    })

    console.log('[SW] Service worker registered with scope:', registration.scope)

    // Handle updates
    registration.addEventListener('updatefound', () => {
      const newWorker = registration.installing
      if (newWorker) {
        console.log('[SW] New service worker installing...')
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed') {
            if (navigator.serviceWorker.controller) {
              console.log('[SW] New content available, please refresh')
              // Optionally trigger update notification
              dispatchUpdateEvent()
            } else {
              console.log('[SW] Content cached for offline use')
            }
          }
        })
      }
    })

    return registration
  } catch (error) {
    console.error('[SW] Service worker registration failed:', error)
    throw error
  }
}

/**
 * Unregister the service worker
 */
export const unregisterServiceWorker = async (): Promise<boolean> => {
  if (!isServiceWorkerSupported()) {
    return false
  }

  try {
    const registration = await navigator.serviceWorker.ready
    const success = await registration.unregister()
    console.log('[SW] Service worker unregistered:', success)
    return success
  } catch (error) {
    console.error('[SW] Service worker unregister failed:', error)
    return false
  }
}

/**
 * Get current service worker status
 */
export const getServiceWorkerStatus = async (): Promise<ServiceWorkerStatus> => {
  const status: ServiceWorkerStatus = {
    registered: false,
    installing: false,
    waiting: false,
    active: false,
    error: null,
  }

  if (!isServiceWorkerSupported()) {
    return status
  }

  try {
    const registration = await navigator.serviceWorker.getRegistration()
    if (registration) {
      status.registered = true
      status.installing = !!registration.installing
      status.waiting = !!registration.waiting
      status.active = !!registration.active
    }
  } catch (error) {
    status.error = error as Error
  }

  return status
}

/**
 * Skip waiting and activate new service worker
 */
export const skipWaiting = async (): Promise<void> => {
  if (!isServiceWorkerSupported()) {
    return
  }

  const registration = await navigator.serviceWorker.ready
  if (registration.waiting) {
    registration.waiting.postMessage('skipWaiting')
  }
}

/**
 * Clear service worker cache
 */
export const clearCache = async (): Promise<void> => {
  if (!isServiceWorkerSupported()) {
    return
  }

  const registration = await navigator.serviceWorker.ready
  if (registration.active) {
    registration.active.postMessage('clearCache')
  }
}

/**
 * Dispatch custom event when update is available
 */
const dispatchUpdateEvent = (): void => {
  window.dispatchEvent(new CustomEvent('sw-update-available'))
}

/**
 * Listen for service worker update events
 */
export const onUpdateAvailable = (callback: () => void): (() => void) => {
  const handler = () => callback()
  window.addEventListener('sw-update-available', handler)
  return () => window.removeEventListener('sw-update-available', handler)
}
