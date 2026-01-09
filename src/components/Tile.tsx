import { memo, useEffect, useState } from 'react'
import { useReducedMotionContext, useAnimationSpeed } from '../contexts'
import type { GridSize } from '../store/gameSlice'

interface TileProps {
  value: number
  isNew?: boolean
  isMerged?: boolean
  gridSize?: GridSize
}

/**
 * Get the background color class for a tile value
 */
const getTileColorClass = (value: number): string => {
  const colorMap: Record<number, string> = {
    2: 'bg-tile-2',
    4: 'bg-tile-4',
    8: 'bg-tile-8',
    16: 'bg-tile-16',
    32: 'bg-tile-32',
    64: 'bg-tile-64',
    128: 'bg-tile-128',
    256: 'bg-tile-256',
    512: 'bg-tile-512',
    1024: 'bg-tile-1024',
    2048: 'bg-tile-2048',
  }
  return colorMap[value] || 'bg-tile-super'
}

/**
 * Get the text color class for a tile value
 * Uses CSS variable for consistent theming
 */
const getTextColorClass = (value: number): string => {
  // For dark theme and high contrast, all tiles should have light text
  // For classic theme, tiles 2 and 4 have dark text
  // We use a CSS class that adapts based on data-theme attribute
  return value >= 8 ? 'text-text-light' : 'tile-text-adaptive'
}

/**
 * Get the font size class based on number of digits and grid size
 * Smaller fonts for 5x5 grid, larger for 3x3 grid
 */
const getFontSizeClass = (value: number, gridSize: GridSize = 4): string => {
  // 5x5 grid - smaller tiles need smaller fonts
  if (gridSize === 5) {
    if (value >= 1000) return 'text-base md:text-lg'
    if (value >= 100) return 'text-lg md:text-xl'
    return 'text-xl md:text-2xl'
  }
  
  // 3x3 grid - larger tiles can have larger fonts
  if (gridSize === 3) {
    if (value >= 1000) return 'text-3xl md:text-4xl'
    if (value >= 100) return 'text-4xl md:text-5xl'
    return 'text-5xl md:text-6xl'
  }
  
  // 4x4 grid (default)
  if (value >= 1000) return 'text-2xl md:text-3xl'
  if (value >= 100) return 'text-3xl md:text-4xl'
  return 'text-4xl md:text-5xl'
}

/**
 * Tile component - renders a single tile with value-based colors and animations
 * Respects user's prefers-reduced-motion setting
 * Adapts font size to grid size (3x3, 4x4, 5x5)
 */
const Tile = memo(function Tile({ value, isNew = false, isMerged = false, gridSize = 4 }: TileProps) {
  const [animationClass, setAnimationClass] = useState('')
  const { prefersReducedMotion } = useReducedMotionContext()
  const { animationSpeed, duration } = useAnimationSpeed()

  useEffect(() => {
    // Skip animations if user prefers reduced motion or instant mode
    if (prefersReducedMotion || animationSpeed === 'instant') {
      return
    }

    if (isNew && value !== 0) {
      setAnimationClass('animate-pop-in')
      const timer = setTimeout(() => setAnimationClass(''), duration)
      return () => clearTimeout(timer)
    }
    if (isMerged && value !== 0) {
      setAnimationClass('animate-merge')
      const timer = setTimeout(() => setAnimationClass(''), duration)
      return () => clearTimeout(timer)
    }
  }, [isNew, isMerged, value, prefersReducedMotion, animationSpeed, duration])

  if (value === 0) {
    return (
      <div 
        className="w-full h-full bg-game-cell rounded-md"
        aria-label="Empty cell"
      />
    )
  }

  // When reduced motion is preferred or instant mode, disable transition animations
  const transitionClass = (prefersReducedMotion || animationSpeed === 'instant')
    ? '' 
    : 'transition-transform ease-in-out'
  
  // Inline style for dynamic duration based on animation speed setting
  const transitionStyle = (prefersReducedMotion || animationSpeed === 'instant')
    ? {}
    : { transitionDuration: `${duration}ms` }

  return (
    <div
      className={`
        w-full h-full rounded-md flex items-center justify-center font-bold
        ${getTileColorClass(value)}
        ${getTextColorClass(value)}
        ${getFontSizeClass(value, gridSize)}
        ${animationClass}
        ${transitionClass}
      `}
      style={transitionStyle}
      role="gridcell"
      aria-label={`Tile with value ${value}`}
    >
      {value}
    </div>
  )
})

export default Tile
