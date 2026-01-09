/**
 * Auto-Spawn Indicator Component
 * 
 * Shows progress bar until next auto-spawn in Survival mode
 */

import React from 'react'
import { useGameMode, SURVIVAL_CONFIG } from '../contexts/GameModeContext'
import { useTheme } from '../contexts'

interface AutoSpawnIndicatorProps {
  className?: string
}

export const AutoSpawnIndicator: React.FC<AutoSpawnIndicatorProps> = ({ className = '' }) => {
  const { mode, autoSpawnProgress } = useGameMode()
  const { theme } = useTheme()

  // Only show in Survival mode
  if (mode !== 'survival') {
    return null
  }

  const isDark = theme === 'dark'
  const isHighContrast = theme === 'highContrast'
  const isImminent = autoSpawnProgress >= 80

  // Calculate seconds until next spawn
  const secondsUntilSpawn = Math.ceil(
    (SURVIVAL_CONFIG.spawnInterval * (100 - autoSpawnProgress)) / 100000
  )

  return (
    <div 
      className={`${className}`}
      role="progressbar"
      aria-valuenow={autoSpawnProgress}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`Next tile spawns in ${secondsUntilSpawn} seconds`}
    >
      <div className={`text-sm font-medium mb-2 flex items-center justify-between ${
        isDark ? 'text-gray-400' : isHighContrast ? 'text-black' : 'text-gray-600'
      }`}>
        <span>💀 SURVIVAL MODE</span>
        <span className={`font-mono ${
          isImminent 
            ? 'text-red-500 animate-pulse' 
            : isDark 
            ? 'text-gray-300' 
            : 'text-gray-700'
        }`}>
          {secondsUntilSpawn}s
        </span>
      </div>
      
      {/* Progress bar container */}
      <div className={`h-3 rounded-full overflow-hidden ${
        isDark ? 'bg-gray-700' : isHighContrast ? 'bg-gray-300' : 'bg-gray-200'
      }`}>
        {/* Progress fill */}
        <div
          className={`h-full transition-all duration-100 rounded-full ${
            isImminent
              ? 'bg-red-500'
              : autoSpawnProgress >= 50
              ? 'bg-orange-500'
              : isDark
              ? 'bg-green-500'
              : isHighContrast
              ? 'bg-green-600'
              : 'bg-green-500'
          }`}
          style={{ width: `${autoSpawnProgress}%` }}
        />
      </div>
      
      <div className={`text-xs mt-2 text-center ${
        isDark ? 'text-gray-500' : 'text-gray-400'
      }`}>
        Auto-spawn every 5 seconds
      </div>
    </div>
  )
}

export default AutoSpawnIndicator
