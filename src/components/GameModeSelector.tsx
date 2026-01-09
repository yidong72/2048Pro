/**
 * Game Mode Selector Component
 * 
 * Allows users to select between Classic, Time Rush, and Survival game modes
 */

import React from 'react'
import { useGameMode, GameMode } from '../contexts/GameModeContext'
import { useTheme } from '../contexts'

interface GameModeOption {
  id: GameMode
  name: string
  description: string
  icon: string
}

const gameModes: GameModeOption[] = [
  {
    id: 'classic',
    name: 'Classic',
    description: 'Standard 2048 gameplay',
    icon: '🎮',
  },
  {
    id: 'timeRush',
    name: 'Time Rush',
    description: '60 seconds - merges add time!',
    icon: '⏱️',
  },
  {
    id: 'survival',
    name: 'Survival',
    description: 'Auto-spawn every 5 seconds',
    icon: '💀',
  },
]

interface GameModeSelectorProps {
  onModeSelect?: (mode: GameMode) => void
  className?: string
}

export const GameModeSelector: React.FC<GameModeSelectorProps> = ({ 
  onModeSelect,
  className = '' 
}) => {
  const { mode: currentMode, setMode, startGame } = useGameMode()
  const { theme } = useTheme()

  const handleModeSelect = (mode: GameMode) => {
    setMode(mode)
    onModeSelect?.(mode)
  }

  const handleStart = () => {
    startGame()
  }

  const isDark = theme === 'dark'
  const isHighContrast = theme === 'highContrast'

  return (
    <div className={`w-full max-w-md mx-auto p-4 ${className}`}>
      <h2 className={`text-xl font-bold text-center mb-4 ${
        isDark ? 'text-white' : isHighContrast ? 'text-black' : 'text-gray-800'
      }`}>
        Select Game Mode
      </h2>
      
      <div className="space-y-3">
        {gameModes.map((modeOption) => (
          <button
            key={modeOption.id}
            onClick={() => handleModeSelect(modeOption.id)}
            className={`w-full p-4 rounded-lg text-left transition-all duration-200 ${
              currentMode === modeOption.id
                ? isDark
                  ? 'bg-orange-600 border-2 border-orange-400 text-white'
                  : isHighContrast
                  ? 'bg-black text-white border-2 border-yellow-400'
                  : 'bg-orange-500 border-2 border-orange-600 text-white'
                : isDark
                ? 'bg-gray-700 hover:bg-gray-600 text-gray-200 border-2 border-transparent'
                : isHighContrast
                ? 'bg-white hover:bg-gray-100 text-black border-2 border-gray-400'
                : 'bg-gray-100 hover:bg-gray-200 text-gray-800 border-2 border-transparent'
            }`}
            aria-pressed={currentMode === modeOption.id}
            aria-label={`${modeOption.name}: ${modeOption.description}`}
          >
            <div className="flex items-center gap-3">
              <span className="text-2xl" role="img" aria-hidden="true">
                {modeOption.icon}
              </span>
              <div>
                <div className="font-semibold">{modeOption.name}</div>
                <div className={`text-sm ${
                  currentMode === modeOption.id
                    ? 'text-white/80'
                    : isDark
                    ? 'text-gray-400'
                    : 'text-gray-600'
                }`}>
                  {modeOption.description}
                </div>
              </div>
              {currentMode === modeOption.id && (
                <span className="ml-auto text-xl" role="img" aria-label="Selected">
                  ✓
                </span>
              )}
            </div>
          </button>
        ))}
      </div>

      <button
        onClick={handleStart}
        className={`w-full mt-6 py-3 px-6 rounded-lg font-bold text-lg transition-all duration-200 ${
          isDark
            ? 'bg-green-600 hover:bg-green-500 text-white'
            : isHighContrast
            ? 'bg-green-700 hover:bg-green-600 text-white border-2 border-green-900'
            : 'bg-green-500 hover:bg-green-600 text-white'
        }`}
        aria-label={`Start ${gameModes.find(m => m.id === currentMode)?.name} game`}
      >
        Start Game
      </button>
    </div>
  )
}

export default GameModeSelector
