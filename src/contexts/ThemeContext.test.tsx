import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { ReactNode } from 'react'
import { ThemeProvider, useTheme, ThemeName } from './ThemeContext'

// Mock localStorage
const mockLocalStorage = (() => {
  let store: Record<string, string> = {}
  return {
    getItem: vi.fn((key: string) => store[key] || null),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key]
    }),
    clear: vi.fn(() => {
      store = {}
    }),
  }
})()

Object.defineProperty(window, 'localStorage', {
  value: mockLocalStorage,
})

// Mock document.documentElement.setAttribute
const mockSetAttribute = vi.fn()
Object.defineProperty(document.documentElement, 'setAttribute', {
  value: mockSetAttribute,
  writable: true,
})

describe('ThemeContext', () => {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <ThemeProvider>{children}</ThemeProvider>
  )

  beforeEach(() => {
    vi.clearAllMocks()
    mockLocalStorage.clear()
    mockSetAttribute.mockClear()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('should provide default theme as classic', () => {
    const { result } = renderHook(() => useTheme(), { wrapper })
    expect(result.current.theme).toBe('classic')
  })

  it('should load saved theme from localStorage', () => {
    mockLocalStorage.getItem.mockReturnValue('dark')
    const { result } = renderHook(() => useTheme(), { wrapper })
    // The hook should attempt to load from localStorage
    expect(mockLocalStorage.getItem).toHaveBeenCalledWith('2048-pro-theme')
  })

  it('should change theme when setTheme is called', () => {
    const { result } = renderHook(() => useTheme(), { wrapper })
    
    act(() => {
      result.current.setTheme('dark')
    })

    expect(result.current.theme).toBe('dark')
  })

  it('should persist theme to localStorage when changed', () => {
    const { result } = renderHook(() => useTheme(), { wrapper })
    
    act(() => {
      result.current.setTheme('dark')
    })

    expect(mockLocalStorage.setItem).toHaveBeenCalledWith('2048-pro-theme', 'dark')
  })

  it('should apply theme to document element', () => {
    renderHook(() => useTheme(), { wrapper })
    
    // Should set data-theme attribute on document
    expect(mockSetAttribute).toHaveBeenCalledWith('data-theme', 'classic')
  })

  it('should cycle through themes in order', () => {
    const { result } = renderHook(() => useTheme(), { wrapper })
    
    // Start with classic
    expect(result.current.theme).toBe('classic')

    // Cycle to dark
    act(() => {
      result.current.cycleTheme()
    })
    expect(result.current.theme).toBe('dark')

    // Cycle to high-contrast
    act(() => {
      result.current.cycleTheme()
    })
    expect(result.current.theme).toBe('high-contrast')

    // Cycle back to classic
    act(() => {
      result.current.cycleTheme()
    })
    expect(result.current.theme).toBe('classic')
  })

  it('should handle all three theme values', () => {
    const { result } = renderHook(() => useTheme(), { wrapper })
    
    const themes: ThemeName[] = ['classic', 'dark', 'high-contrast']
    
    themes.forEach(theme => {
      act(() => {
        result.current.setTheme(theme)
      })
      expect(result.current.theme).toBe(theme)
    })
  })
})
