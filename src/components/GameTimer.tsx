/**
 * Game Timer Component
 * 
 * Displays countdown timer for Time Rush mode
 */

import React from 'react'
import { useGameMode, TIME_RUSH_CONFIG } from '../contexts/GameModeContext'
import { useTheme } from '../contexts'

interface GameTimerProps {
  className?: string
}

export const GameTimer: React.FC<GameTimerProps> = ({ className = '' }) => {
  const { mode, timer } = useGameMode()
  const { theme } = useTheme()

  // Only show in Time Rush mode
  if (mode !== 'timeRush' || timer === null) {
    return null
  }

  const isDark = theme === 'dark'
  const isHighContrast = theme === 'highContrast'
  const isWarning = timer <= TIME_RUSH_CONFIG.warningThreshold
  const isCritical = timer <= 5

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <div 
      className={`text-center ${className}`}
      role="timer"
      aria-live="polite"
      aria-label={`Time remaining: ${timer} seconds`}
    >
      <div className={`text-sm font-medium mb-1 ${
        isDark ? 'text-gray-400' : isHighContrast ? 'text-black' : 'text-gray-600'
      }`}>
        ⏱️ TIME RUSH
      </div>
      <div 
        className={`text-4xl font-bold font-mono transition-colors duration-300 ${
          isCritical
            ? 'text-red-500 animate-pulse'
            : isWarning
            ? 'text-orange-500'
            : isDark
            ? 'text-green-400'
            : isHighContrast
            ? 'text-green-700'
            : 'text-green-600'
        }`}
      >
        {formatTime(timer)}
      </div>
      {isWarning && (
        <div className={`text-xs mt-1 ${
          isCritical ? 'text-red-500' : 'text-orange-500'
        }`}>
          {isCritical ? '⚠️ HURRY!' : 'Low time!'}
        </div>
      )}
      <div className={`text-xs mt-2 ${
        isDark ? 'text-gray-500' : 'text-gray-400'
      }`}>
        +1 sec per merge
      </div>
    </div>
  )
}

export default GameTimer
