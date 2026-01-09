/**
 * Sound Context
 * 
 * Manages sound settings and provides audio playback functions
 */

import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react'
import { audioManager, type SoundType } from '../utils/audioManager'

/**
 * Sound context interface
 */
interface SoundContextType {
  soundEnabled: boolean
  toggleSound: () => void
  setSoundEnabled: (enabled: boolean) => void
  playSound: (soundType: SoundType) => void
}

const SoundContext = createContext<SoundContextType | undefined>(undefined)

/**
 * Storage key for sound preference
 */
const SOUND_STORAGE_KEY = '2048-pro-sound-enabled'

/**
 * Load sound preference from localStorage
 */
const loadSoundPreference = (): boolean => {
  try {
    const saved = localStorage.getItem(SOUND_STORAGE_KEY)
    // Default to OFF to respect mobile users
    return saved === 'true'
  } catch (error) {
    console.error('Failed to load sound preference:', error)
    return false
  }
}

/**
 * Save sound preference to localStorage
 */
const saveSoundPreference = (enabled: boolean): void => {
  try {
    localStorage.setItem(SOUND_STORAGE_KEY, String(enabled))
  } catch (error) {
    console.error('Failed to save sound preference:', error)
  }
}

/**
 * Provider component for sound management
 */
export const SoundProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [soundEnabled, setSoundEnabledState] = useState<boolean>(() => loadSoundPreference())

  // Sync with audioManager
  useEffect(() => {
    audioManager.setEnabled(soundEnabled)
  }, [soundEnabled])

  const setSoundEnabled = useCallback((enabled: boolean) => {
    setSoundEnabledState(enabled)
    saveSoundPreference(enabled)
    audioManager.setEnabled(enabled)
  }, [])

  const toggleSound = useCallback(() => {
    setSoundEnabled(!soundEnabled)
  }, [soundEnabled, setSoundEnabled])

  const playSound = useCallback((soundType: SoundType) => {
    if (soundEnabled) {
      audioManager.play(soundType)
    }
  }, [soundEnabled])

  return (
    <SoundContext.Provider value={{ soundEnabled, toggleSound, setSoundEnabled, playSound }}>
      {children}
    </SoundContext.Provider>
  )
}

/**
 * Hook to access sound context
 */
export const useSound = (): SoundContextType => {
  const context = useContext(SoundContext)
  if (context === undefined) {
    throw new Error('useSound must be used within a SoundProvider')
  }
  return context
}

export default SoundContext
