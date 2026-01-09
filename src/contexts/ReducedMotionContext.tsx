import { createContext, useContext, ReactNode } from 'react'
import { useReducedMotion } from '../hooks'

interface ReducedMotionContextValue {
  prefersReducedMotion: boolean
}

const ReducedMotionContext = createContext<ReducedMotionContextValue>({
  prefersReducedMotion: false,
})

interface ReducedMotionProviderProps {
  children: ReactNode
}

/**
 * Provider component to share reduced motion preference across the app
 */
export const ReducedMotionProvider = ({ children }: ReducedMotionProviderProps) => {
  const prefersReducedMotion = useReducedMotion()

  return (
    <ReducedMotionContext.Provider value={{ prefersReducedMotion }}>
      {children}
    </ReducedMotionContext.Provider>
  )
}

/**
 * Hook to access reduced motion preference from context
 */
export const useReducedMotionContext = () => {
  return useContext(ReducedMotionContext)
}

export default ReducedMotionContext
