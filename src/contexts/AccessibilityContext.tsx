import { createContext, useContext, useState, useCallback, ReactNode } from 'react'

interface AccessibilityContextValue {
  /**
   * Announce a message to screen readers via aria-live region
   */
  announce: (message: string, priority?: 'polite' | 'assertive') => void
  /**
   * Current announcement message
   */
  announcement: string
  /**
   * Current aria-live priority
   */
  priority: 'polite' | 'assertive'
}

const AccessibilityContext = createContext<AccessibilityContextValue>({
  announce: () => {},
  announcement: '',
  priority: 'polite',
})

interface AccessibilityProviderProps {
  children: ReactNode
}

/**
 * Provider component for accessibility announcements
 * Manages aria-live announcements for screen readers
 */
export const AccessibilityProvider = ({ children }: AccessibilityProviderProps) => {
  const [announcement, setAnnouncement] = useState('')
  const [priority, setPriority] = useState<'polite' | 'assertive'>('polite')

  const announce = useCallback((message: string, announcementPriority: 'polite' | 'assertive' = 'polite') => {
    // Clear the announcement first to ensure re-announcements work
    setAnnouncement('')
    setPriority(announcementPriority)
    
    // Use requestAnimationFrame to ensure the DOM updates
    requestAnimationFrame(() => {
      setAnnouncement(message)
    })
  }, [])

  return (
    <AccessibilityContext.Provider value={{ announce, announcement, priority }}>
      {children}
      {/* Hidden aria-live region for screen reader announcements */}
      <div
        role="status"
        aria-live={priority}
        aria-atomic="true"
        className="sr-only"
        style={{
          position: 'absolute',
          width: '1px',
          height: '1px',
          padding: '0',
          margin: '-1px',
          overflow: 'hidden',
          clip: 'rect(0, 0, 0, 0)',
          whiteSpace: 'nowrap',
          border: '0',
        }}
      >
        {announcement}
      </div>
    </AccessibilityContext.Provider>
  )
}

/**
 * Hook to access accessibility context
 */
export const useAccessibility = () => {
  return useContext(AccessibilityContext)
}

export default AccessibilityContext
