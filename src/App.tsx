import { useEffect, useRef } from 'react'
import { useAppDispatch, useAppSelector, useKeyboardControls, useTouchControls, useGamePersistence, useCloudSync, useLeaderboardSubmit, useStatsTracking, useSoundEffects } from './hooks'
import { initGame, GameStatus } from './store/gameSlice'
import { GameBoard, Header, VictoryModal, GameOverModal, ResponsiveLayout } from './components'
import { ReducedMotionProvider, ThemeProvider, AuthProvider, AnimationSpeedProvider, AccessibilityProvider, GameModeProvider, SoundProvider } from './contexts'

function AppContent() {
  const dispatch = useAppDispatch()
  const gameStatus = useAppSelector((state) => state.game.gameStatus)
  const grid = useAppSelector((state) => state.game.grid)
  const gameContainerRef = useRef<HTMLDivElement>(null)

  // Initialize game on first load (only if no saved state exists)
  useEffect(() => {
    // Only initialize if grid is empty (no saved state was loaded)
    const isEmpty = grid.every(row => row.every(cell => cell === 0))
    if (isEmpty) {
      dispatch(initGame())
    }
  }, [dispatch]) // eslint-disable-line react-hooks/exhaustive-deps

  // Enable keyboard controls
  useKeyboardControls()

  // Enable touch swipe controls
  useTouchControls(gameContainerRef)

  // Enable game state persistence to localStorage
  useGamePersistence()

  // Enable cloud sync for authenticated users
  useCloudSync()

  // Auto-submit scores to leaderboard when games end
  useLeaderboardSubmit()

  // Track user statistics when games end
  useStatsTracking()

  // Play sound effects on game events
  useSoundEffects()

  // Game board with endless mode indicator
  const gameBoardContent = (
    <div ref={gameContainerRef} className="w-full">
      {/* Skip link for keyboard navigation */}
      <a 
        href="#game-board" 
        className="skip-link"
        onClick={(e) => {
          e.preventDefault()
          const gameBoard = document.querySelector('.game-board-container')
          if (gameBoard instanceof HTMLElement) {
            gameBoard.focus()
          }
        }}
      >
        Skip to game board
      </a>
      <div id="game-board">
        <GameBoard />
      </div>
      
      {/* Endless Mode indicator */}
      {gameStatus === GameStatus.ENDLESS && (
        <div 
          className="mt-4 p-3 bg-tile-128 rounded-lg text-center transition-colors duration-300"
          role="status"
          aria-live="polite"
        >
          <p className="text-sm font-bold text-text-light">
            ♾️ Endless Mode - Keep going!
          </p>
        </div>
      )}
    </div>
  )

  // Footer content (hidden on responsive layout, uses built-in controls)
  const footerContent = (
    <footer className="text-center text-text-dark opacity-60 transition-colors duration-300">
      <p className="text-sm">
        Use <strong>arrow keys</strong>, <strong>WASD</strong>, or <strong>swipe</strong> to play
      </p>
    </footer>
  )

  // Modal content
  const modalsContent = (
    <>
      <VictoryModal />
      <GameOverModal />
    </>
  )

  return (
    <ResponsiveLayout
      header={<Header />}
      gameBoard={gameBoardContent}
      footer={footerContent}
      modals={modalsContent}
    />
  )
}

function App() {
  return (
    <ThemeProvider>
      <AnimationSpeedProvider>
        <ReducedMotionProvider>
          <AccessibilityProvider>
            <SoundProvider>
              <AuthProvider>
                <GameModeProvider>
                  <AppContent />
                </GameModeProvider>
              </AuthProvider>
            </SoundProvider>
          </AccessibilityProvider>
        </ReducedMotionProvider>
      </AnimationSpeedProvider>
    </ThemeProvider>
  )
}

export default App
