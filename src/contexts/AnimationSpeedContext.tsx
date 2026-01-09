import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react'

// Animation speed types
export type AnimationSpeed = 'slow' | 'normal' | 'instant'

// Duration values in milliseconds
export const ANIMATION_DURATIONS: Record<AnimationSpeed, number> = {
  slow: 300,
  normal: 150,
  instant: 0,
}

interface AnimationSpeedContextValue {
  animationSpeed: AnimationSpeed
  setAnimationSpeed: (speed: AnimationSpeed) => void
  cycleAnimationSpeed: () => void
  duration: number
}

const ANIMATION_SPEED_STORAGE_KEY = '2048-pro-animation-speed'

// Speed order for cycling
const SPEED_ORDER: AnimationSpeed[] = ['normal', 'slow', 'instant']

const AnimationSpeedContext = createContext<AnimationSpeedContextValue>({
  animationSpeed: 'normal',
  setAnimationSpeed: () => {},
  cycleAnimationSpeed: () => {},
  duration: ANIMATION_DURATIONS.normal,
})

interface AnimationSpeedProviderProps {
  children: ReactNode
}

/**
 * Load saved animation speed from localStorage
 */
const loadSavedSpeed = (): AnimationSpeed => {
  try {
    const saved = localStorage.getItem(ANIMATION_SPEED_STORAGE_KEY)
    if (saved && SPEED_ORDER.includes(saved as AnimationSpeed)) {
      return saved as AnimationSpeed
    }
  } catch (error) {
    console.error('Failed to load animation speed:', error)
  }
  return 'normal'
}

/**
 * Save animation speed to localStorage
 */
const saveSpeed = (speed: AnimationSpeed): void => {
  try {
    localStorage.setItem(ANIMATION_SPEED_STORAGE_KEY, speed)
  } catch (error) {
    console.error('Failed to save animation speed:', error)
  }
}

/**
 * Apply animation speed to document by setting CSS custom properties
 */
const applySpeed = (speed: AnimationSpeed): void => {
  const duration = ANIMATION_DURATIONS[speed]
  document.documentElement.style.setProperty('--animation-duration', `${duration}ms`)
  document.documentElement.setAttribute('data-animation-speed', speed)
}

/**
 * Provider component for animation speed management
 */
export const AnimationSpeedProvider = ({ children }: AnimationSpeedProviderProps) => {
  const [animationSpeed, setSpeedState] = useState<AnimationSpeed>(() => loadSavedSpeed())

  // Apply speed on initial load and when it changes
  useEffect(() => {
    applySpeed(animationSpeed)
  }, [animationSpeed])

  // Set speed with persistence
  const setAnimationSpeed = useCallback((newSpeed: AnimationSpeed) => {
    setSpeedState(newSpeed)
    saveSpeed(newSpeed)
  }, [])

  // Cycle through speeds
  const cycleAnimationSpeed = useCallback(() => {
    const currentIndex = SPEED_ORDER.indexOf(animationSpeed)
    const nextIndex = (currentIndex + 1) % SPEED_ORDER.length
    setAnimationSpeed(SPEED_ORDER[nextIndex])
  }, [animationSpeed, setAnimationSpeed])

  const duration = ANIMATION_DURATIONS[animationSpeed]

  return (
    <AnimationSpeedContext.Provider value={{ animationSpeed, setAnimationSpeed, cycleAnimationSpeed, duration }}>
      {children}
    </AnimationSpeedContext.Provider>
  )
}

/**
 * Hook to access animation speed context
 */
export const useAnimationSpeed = () => {
  return useContext(AnimationSpeedContext)
}

export default AnimationSpeedContext
