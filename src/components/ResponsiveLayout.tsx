import { memo, ReactNode, useEffect, useState } from 'react'
import { useAppSelector } from '../hooks'

interface ResponsiveLayoutProps {
  header: ReactNode
  gameBoard: ReactNode
  footer?: ReactNode
  modals?: ReactNode
}

// Breakpoint for mobile/desktop
const DESKTOP_BREAKPOINT = 768

/**
 * Hook to detect viewport orientation and size
 */
const useViewport = () => {
  const [viewport, setViewport] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 1024,
    height: typeof window !== 'undefined' ? window.innerHeight : 768,
    isDesktop: typeof window !== 'undefined' ? window.innerWidth >= DESKTOP_BREAKPOINT : true,
    isLandscape: typeof window !== 'undefined' ? window.innerWidth > window.innerHeight : false,
  })

  useEffect(() => {
    const handleResize = () => {
      setViewport({
        width: window.innerWidth,
        height: window.innerHeight,
        isDesktop: window.innerWidth >= DESKTOP_BREAKPOINT,
        isLandscape: window.innerWidth > window.innerHeight,
      })
    }

    window.addEventListener('resize', handleResize)
    handleResize() // Initial call

    return () => window.removeEventListener('resize', handleResize)
  }, [])

  return viewport
}

/**
 * Stats sidebar component for desktop layout
 */
const StatsSidebar = memo(function StatsSidebar() {
  const score = useAppSelector((state) => state.game.score)
  const highScore = useAppSelector((state) => state.game.highScore)
  const moveCount = useAppSelector((state) => state.game.moveCount)
  const highestTile = useAppSelector((state) => state.game.highestTile)

  return (
    <div className="bg-game-board rounded-lg p-4 text-text-light transition-colors duration-300">
      <h2 className="text-lg font-bold mb-4 border-b border-game-cell pb-2">
        Statistics
      </h2>
      <div className="space-y-3">
        <div className="flex justify-between">
          <span className="opacity-70">Score</span>
          <span className="font-bold">{score}</span>
        </div>
        <div className="flex justify-between">
          <span className="opacity-70">Best</span>
          <span className="font-bold">{highScore}</span>
        </div>
        <div className="flex justify-between">
          <span className="opacity-70">Moves</span>
          <span className="font-bold">{moveCount}</span>
        </div>
        <div className="flex justify-between">
          <span className="opacity-70">Highest Tile</span>
          <span className="font-bold">{highestTile}</span>
        </div>
      </div>
    </div>
  )
})

/**
 * Controls hint for mobile
 */
const MobileControls = memo(function MobileControls() {
  return (
    <div className="w-full text-center text-text-dark opacity-60 py-4 transition-colors duration-300">
      <p className="text-sm">
        <strong>Swipe</strong> or use <strong>arrow keys</strong> to play
      </p>
    </div>
  )
})

/**
 * ResponsiveLayout component - handles different layouts for desktop and mobile
 * Desktop (>=768px): Centered grid with sidebars for stats
 * Mobile portrait: Header top, grid centered, controls bottom
 * Mobile landscape: Grid left, stats right
 */
const ResponsiveLayout = memo(function ResponsiveLayout({
  header,
  gameBoard,
  footer,
  modals,
}: ResponsiveLayoutProps) {
  const { isDesktop, isLandscape } = useViewport()

  // Desktop layout: Grid centered with sidebars
  if (isDesktop) {
    return (
      <div className="min-h-screen bg-game-bg flex flex-col transition-colors duration-300">
        <div className="container mx-auto px-4 py-6">
          {/* Header centered at top */}
          <div className="max-w-3xl mx-auto mb-6">
            {header}
          </div>
          
          {/* Main content with sidebars */}
          <div className="flex justify-center items-start gap-6">
            {/* Left sidebar - Stats */}
            <aside className="hidden lg:block w-48 shrink-0">
              <StatsSidebar />
            </aside>
            
            {/* Center - Game board */}
            <main className="game-container flex flex-col items-center touch-none w-full max-w-md">
              {gameBoard}
            </main>
            
            {/* Right sidebar - Tips/Info (optional) */}
            <aside className="hidden lg:block w-48 shrink-0">
              <div className="bg-game-board rounded-lg p-4 text-text-light transition-colors duration-300">
                <h2 className="text-lg font-bold mb-4 border-b border-game-cell pb-2">
                  How to Play
                </h2>
                <ul className="space-y-2 text-sm opacity-80">
                  <li>• Use <strong>arrow keys</strong> to move tiles</li>
                  <li>• Tiles with the same number <strong>merge</strong></li>
                  <li>• Create a <strong>2048</strong> tile to win!</li>
                  <li>• Keep playing for higher scores</li>
                </ul>
              </div>
            </aside>
          </div>
          
          {/* Footer */}
          {footer && (
            <div className="max-w-md mx-auto mt-6">
              {footer}
            </div>
          )}
        </div>
        
        {/* Modals */}
        {modals}
      </div>
    )
  }

  // Mobile landscape layout: Grid left, stats right
  if (isLandscape) {
    return (
      <div className="min-h-screen bg-game-bg flex flex-col transition-colors duration-300">
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="flex gap-4 items-start max-w-3xl w-full">
            {/* Left - Game board (smaller to fit) */}
            <main className="game-container flex flex-col items-center touch-none flex-1 max-w-sm">
              {header}
              <div className="mt-4">
                {gameBoard}
              </div>
            </main>
            
            {/* Right - Stats */}
            <aside className="w-40 shrink-0">
              <StatsSidebar />
            </aside>
          </div>
        </div>
        
        {/* Modals */}
        {modals}
      </div>
    )
  }

  // Mobile portrait layout: Header top, grid centered, controls bottom
  return (
    <div className="min-h-screen bg-game-bg flex flex-col transition-colors duration-300">
      {/* Header at top */}
      <div className="p-4 pb-0">
        {header}
      </div>
      
      {/* Game board centered */}
      <main className="game-container flex-1 flex flex-col items-center justify-center p-4 touch-none">
        {gameBoard}
      </main>
      
      {/* Controls hint at bottom (thumb-reachable zone) */}
      <MobileControls />
      
      {/* Modals */}
      {modals}
    </div>
  )
})

export default ResponsiveLayout
