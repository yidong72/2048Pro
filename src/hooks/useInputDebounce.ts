import { useRef, useCallback } from 'react'

// Debounce buffer in milliseconds
const DEBOUNCE_BUFFER_MS = 50

/**
 * Custom hook to debounce game inputs
 * Prevents rapid successive inputs within 50ms buffer
 * First input in buffer window is processed, subsequent inputs are ignored
 */
export const useInputDebounce = () => {
  const lastInputTimeRef = useRef<number>(0)

  /**
   * Check if input should be processed based on debounce timing
   * Returns true if input is allowed, false if it should be ignored
   */
  const shouldProcessInput = useCallback((): boolean => {
    const now = Date.now()
    const timeSinceLastInput = now - lastInputTimeRef.current

    if (timeSinceLastInput >= DEBOUNCE_BUFFER_MS) {
      lastInputTimeRef.current = now
      return true
    }

    return false
  }, [])

  /**
   * Reset the debounce timer (useful for testing or specific scenarios)
   */
  const resetDebounce = useCallback(() => {
    lastInputTimeRef.current = 0
  }, [])

  return {
    shouldProcessInput,
    resetDebounce,
  }
}

export default useInputDebounce

// Export the buffer constant for testing
export { DEBOUNCE_BUFFER_MS }
