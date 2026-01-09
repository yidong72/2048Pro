import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react'

// Theme types
export type ThemeName = 'classic' | 'dark' | 'high-contrast'

interface ThemeContextValue {
  theme: ThemeName
  setTheme: (theme: ThemeName) => void
  cycleTheme: () => void
}

const THEME_STORAGE_KEY = '2048-pro-theme'

// Theme order for cycling
const THEME_ORDER: ThemeName[] = ['classic', 'dark', 'high-contrast']

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'classic',
  setTheme: () => {},
  cycleTheme: () => {},
})

interface ThemeProviderProps {
  children: ReactNode
}

/**
 * Load saved theme from localStorage
 */
const loadSavedTheme = (): ThemeName => {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    if (saved && THEME_ORDER.includes(saved as ThemeName)) {
      return saved as ThemeName
    }
  } catch (error) {
    console.error('Failed to load theme:', error)
  }
  return 'classic'
}

/**
 * Save theme to localStorage
 */
const saveTheme = (theme: ThemeName): void => {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch (error) {
    console.error('Failed to save theme:', error)
  }
}

/**
 * Apply theme to document by setting data attribute
 */
const applyTheme = (theme: ThemeName): void => {
  document.documentElement.setAttribute('data-theme', theme)
}

/**
 * Provider component for theme management
 */
export const ThemeProvider = ({ children }: ThemeProviderProps) => {
  const [theme, setThemeState] = useState<ThemeName>(() => loadSavedTheme())

  // Apply theme on initial load and when it changes
  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  // Set theme with persistence
  const setTheme = useCallback((newTheme: ThemeName) => {
    setThemeState(newTheme)
    saveTheme(newTheme)
  }, [])

  // Cycle through themes
  const cycleTheme = useCallback(() => {
    const currentIndex = THEME_ORDER.indexOf(theme)
    const nextIndex = (currentIndex + 1) % THEME_ORDER.length
    setTheme(THEME_ORDER[nextIndex])
  }, [theme, setTheme])

  return (
    <ThemeContext.Provider value={{ theme, setTheme, cycleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

/**
 * Hook to access theme context
 */
export const useTheme = () => {
  return useContext(ThemeContext)
}

export default ThemeContext
