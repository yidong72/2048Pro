import { memo, useEffect, useState, useRef } from 'react'
import { useAppSelector, useAppDispatch } from '../hooks'
import { initGame, undo, MAX_UNDOS, GameStatus } from '../store/gameSlice'
import { useTheme, ThemeName, useAnimationSpeed, AnimationSpeed, useSound } from '../contexts'
import UserStatus from './UserStatus'
import Leaderboard from './Leaderboard'
import PersonalStats from './PersonalStats'
import GridSizeSelector from './GridSizeSelector'

/**
 * ScoreBox component - displays score with animation on change
 */
interface ScoreBoxProps {
  label: string
  value: number
}

const ScoreBox = memo(function ScoreBox({ label, value }: ScoreBoxProps) {
  const [isAnimating, setIsAnimating] = useState(false)
  const [scoreIncrease, setScoreIncrease] = useState(0)
  const prevValueRef = useRef(value)

  useEffect(() => {
    if (value > prevValueRef.current) {
      const increase = value - prevValueRef.current
      setScoreIncrease(increase)
      setIsAnimating(true)
      const timer = setTimeout(() => setIsAnimating(false), 300)
      prevValueRef.current = value
      return () => clearTimeout(timer)
    }
    prevValueRef.current = value
  }, [value])

  return (
    <div className="relative bg-game-board rounded-md px-4 py-2 min-w-[80px] md:min-w-[100px] text-center transition-colors duration-300">
      <div className="text-xs md:text-sm text-text-light opacity-70 uppercase font-semibold">
        {label}
      </div>
      <div className="text-xl md:text-2xl font-bold text-text-light">
        {value}
      </div>
      {/* Score increase animation */}
      {isAnimating && scoreIncrease > 0 && (
        <div 
          className="absolute -top-2 left-1/2 transform -translate-x-1/2 text-text-dark font-bold text-sm animate-bounce"
          aria-hidden="true"
        >
          +{scoreIncrease}
        </div>
      )}
    </div>
  )
})

/**
 * Theme icon component
 */
const ThemeIcon = ({ theme }: { theme: ThemeName }) => {
  switch (theme) {
    case 'classic':
      return <span aria-hidden="true">☀️</span>
    case 'dark':
      return <span aria-hidden="true">🌙</span>
    case 'high-contrast':
      return <span aria-hidden="true">🔲</span>
  }
}

/**
 * Theme label for screen readers
 */
const getThemeLabel = (theme: ThemeName): string => {
  switch (theme) {
    case 'classic':
      return 'Classic (Light)'
    case 'dark':
      return 'Dark'
    case 'high-contrast':
      return 'High Contrast'
  }
}

/**
 * Animation speed icon component
 */
const AnimationSpeedIcon = ({ speed }: { speed: AnimationSpeed }) => {
  switch (speed) {
    case 'slow':
      return <span aria-hidden="true">🐢</span>
    case 'normal':
      return <span aria-hidden="true">▶️</span>
    case 'instant':
      return <span aria-hidden="true">⚡</span>
  }
}

/**
 * Animation speed label for screen readers
 */
const getAnimationSpeedLabel = (speed: AnimationSpeed): string => {
  switch (speed) {
    case 'slow':
      return 'Slow (300ms)'
    case 'normal':
      return 'Normal (150ms)'
    case 'instant':
      return 'Instant (0ms)'
  }
}

/**
 * Header component - displays title, scores, and new game button
 */
const Header = memo(function Header() {
  const dispatch = useAppDispatch()
  const score = useAppSelector((state) => state.game.score)
  const highScore = useAppSelector((state) => state.game.highScore)
  const undosRemaining = useAppSelector((state) => state.game.undosRemaining)
  const historyLength = useAppSelector((state) => state.game.history.length)
  const gameStatus = useAppSelector((state) => state.game.gameStatus)
  const { theme, cycleTheme } = useTheme()
  const { animationSpeed, cycleAnimationSpeed } = useAnimationSpeed()
  const { soundEnabled, toggleSound } = useSound()

  const handleNewGame = () => {
    dispatch(initGame())
  }

  const handleUndo = () => {
    dispatch(undo())
  }

  // Undo is disabled when:
  // - No undos remaining
  // - No history to undo
  // - Game is won or lost (but not endless)
  const isUndoDisabled = 
    undosRemaining <= 0 || 
    historyLength === 0 || 
    gameStatus === GameStatus.WON || 
    gameStatus === GameStatus.LOST

  return (
    <header className="w-full max-w-md mx-auto mb-4 md:mb-6">
      {/* User Status Row */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex gap-2">
          <Leaderboard />
          <PersonalStats />
        </div>
        <UserStatus />
      </div>

      {/* Title and Scores Row */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-5xl md:text-6xl font-bold text-text-dark transition-colors duration-300">
            2048
          </h1>
          <p className="text-sm md:text-base text-text-dark opacity-70 transition-colors duration-300">
            Pro Edition
          </p>
        </div>
        <div className="flex gap-2 md:gap-3">
          <ScoreBox label="Score" value={score} />
          <ScoreBox label="Best" value={highScore} />
        </div>
      </div>

      {/* Grid Size Selector Row */}
      <div className="mb-3">
        <GridSizeSelector />
      </div>

      {/* Instructions and Controls Row */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-text-dark opacity-80 transition-colors duration-300">
          Join the tiles, get to <strong>2048!</strong>
        </p>
        <div className="flex gap-2">
          {/* Undo Button */}
          <button
            onClick={handleUndo}
            disabled={isUndoDisabled}
            className={`
              bg-game-board text-text-light font-bold
              py-2 px-3 rounded-md transition-all duration-150
              focus:outline-none focus:ring-2 focus:ring-tile-64
              ${isUndoDisabled 
                ? 'opacity-50 cursor-not-allowed' 
                : 'hover:bg-opacity-90 active:scale-95'}
            `}
            aria-label={`Undo last move. ${undosRemaining} of ${MAX_UNDOS} undos remaining.`}
            title={`Undo (${undosRemaining}/${MAX_UNDOS})`}
          >
            <span aria-hidden="true">↩️</span>
            <span className="ml-1 text-xs">{undosRemaining}</span>
          </button>
          {/* Sound Toggle Button */}
          <button
            onClick={toggleSound}
            className={`
              bg-game-board hover:bg-opacity-90 text-text-light font-bold
              py-2 px-3 rounded-md transition-all duration-150
              active:scale-95 focus:outline-none focus:ring-2 focus:ring-tile-64
              ${!soundEnabled ? 'opacity-60' : ''}
            `}
            aria-label={`Sound effects ${soundEnabled ? 'enabled' : 'disabled'}. Click to toggle.`}
            aria-pressed={soundEnabled}
            title={`Sound: ${soundEnabled ? 'On' : 'Off'}`}
          >
            <span aria-hidden="true">{soundEnabled ? '🔊' : '🔇'}</span>
          </button>
          {/* Animation Speed Toggle Button */}
          <button
            onClick={cycleAnimationSpeed}
            className="
              bg-game-board hover:bg-opacity-90 text-text-light font-bold
              py-2 px-3 rounded-md transition-all duration-150
              active:scale-95 focus:outline-none focus:ring-2 focus:ring-tile-64
            "
            aria-label={`Current animation speed: ${getAnimationSpeedLabel(animationSpeed)}. Click to change speed.`}
            title={`Speed: ${getAnimationSpeedLabel(animationSpeed)}`}
          >
            <AnimationSpeedIcon speed={animationSpeed} />
          </button>
          {/* Theme Toggle Button */}
          <button
            onClick={cycleTheme}
            className="
              bg-game-board hover:bg-opacity-90 text-text-light font-bold
              py-2 px-3 rounded-md transition-all duration-150
              active:scale-95 focus:outline-none focus:ring-2 focus:ring-tile-64
            "
            aria-label={`Current theme: ${getThemeLabel(theme)}. Click to change theme.`}
            title={`Theme: ${getThemeLabel(theme)}`}
          >
            <ThemeIcon theme={theme} />
          </button>
          {/* New Game Button */}
          <button
            onClick={handleNewGame}
            className="
              bg-game-board hover:bg-opacity-90 text-text-light font-bold
              py-2 px-4 rounded-md transition-all duration-150
              active:scale-95 focus:outline-none focus:ring-2 focus:ring-tile-64
            "
            aria-label="Start a new game"
          >
            New Game
          </button>
        </div>
      </div>
    </header>
  )
})

export default Header
