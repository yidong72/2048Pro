import { memo, useState, useEffect, useCallback } from 'react'
import { useAuth } from '../contexts'
import { 
  fetchLeaderboard, 
  subscribeToLeaderboard,
  LeaderboardEntry, 
  LeaderboardPeriod 
} from '../firebase/leaderboard'
import { isFirebaseInitialized } from '../firebase'

/**
 * Period button configuration
 */
const PERIODS: { key: LeaderboardPeriod; label: string }[] = [
  { key: 'daily', label: 'Today' },
  { key: 'weekly', label: 'This Week' },
  { key: 'allTime', label: 'All Time' },
]

/**
 * Format timestamp for display
 */
const formatDate = (timestamp: { toDate: () => Date } | null): string => {
  if (!timestamp) return ''
  try {
    const date = timestamp.toDate()
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return ''
  }
}

/**
 * Leaderboard Component
 * Displays global rankings with daily, weekly, and all-time views
 */
const Leaderboard = memo(function Leaderboard() {
  const { user } = useAuth()
  const [period, setPeriod] = useState<LeaderboardPeriod>('allTime')
  const [entries, setEntries] = useState<LeaderboardEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [isOpen, setIsOpen] = useState(false)

  // Fetch leaderboard data
  const loadLeaderboard = useCallback(async () => {
    setLoading(true)
    const data = await fetchLeaderboard(period, 100)
    setEntries(data)
    setLoading(false)
  }, [period])

  // Load leaderboard when period changes or modal opens
  useEffect(() => {
    if (isOpen && isFirebaseInitialized()) {
      loadLeaderboard()

      // Subscribe to real-time updates
      const unsubscribe = subscribeToLeaderboard(period, 100, (newEntries) => {
        setEntries(newEntries)
      })

      return () => {
        if (unsubscribe) unsubscribe()
      }
    }
  }, [isOpen, period, loadLeaderboard])

  // Check if Firebase is available
  const firebaseReady = isFirebaseInitialized()

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="
          bg-game-board hover:bg-opacity-90 text-text-light font-bold
          py-2 px-4 rounded-md transition-all duration-150
          active:scale-95 focus:outline-none focus:ring-2 focus:ring-tile-64
        "
        aria-label="Open leaderboard"
      >
        <span aria-hidden="true">🏆</span> Leaderboard
      </button>
    )
  }

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="leaderboard-title"
    >
      {/* Overlay */}
      <div 
        className="absolute inset-0 bg-black bg-opacity-50 backdrop-blur-sm"
        aria-hidden="true"
        onClick={() => setIsOpen(false)}
      />
      
      {/* Modal content */}
      <div className="relative bg-game-bg rounded-xl shadow-2xl p-6 mx-4 max-w-md w-full max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h2 
            id="leaderboard-title"
            className="text-2xl font-bold text-text-dark flex items-center gap-2"
          >
            <span aria-hidden="true">🏆</span> Leaderboard
          </h2>
          <button
            onClick={() => setIsOpen(false)}
            className="text-text-dark hover:text-tile-64 transition-colors p-1 focus:outline-none focus:ring-2 focus:ring-tile-64 rounded"
            aria-label="Close leaderboard"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Period Selector */}
        <div className="flex gap-2 mb-4" role="tablist" aria-label="Leaderboard time period">
          {PERIODS.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setPeriod(key)}
              role="tab"
              aria-selected={period === key}
              aria-controls="leaderboard-content"
              className={`
                flex-1 py-2 px-3 rounded-lg font-semibold text-sm transition-all
                focus:outline-none focus:ring-2 focus:ring-tile-64
                ${period === key
                  ? 'bg-tile-64 text-text-light'
                  : 'bg-game-board bg-opacity-50 text-text-dark hover:bg-opacity-70'
                }
              `}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div 
          id="leaderboard-content"
          role="tabpanel"
          className="flex-1 overflow-y-auto min-h-0"
        >
          {!firebaseReady ? (
            <div className="text-center py-8 text-text-dark">
              <p className="text-lg mb-2">🔒 Firebase Not Configured</p>
              <p className="text-sm opacity-70">
                Configure Firebase to enable leaderboards
              </p>
            </div>
          ) : loading ? (
            <div className="text-center py-8 text-text-dark">
              <p className="animate-pulse">Loading leaderboard...</p>
            </div>
          ) : entries.length === 0 ? (
            <div className="text-center py-8 text-text-dark">
              <p className="text-lg mb-2">No scores yet!</p>
              <p className="text-sm opacity-70">
                Be the first to submit a score
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {entries.map((entry) => {
                const isCurrentUser = user?.uid === entry.userId
                
                return (
                  <div
                    key={entry.id}
                    className={`
                      flex items-center gap-3 p-3 rounded-lg
                      ${isCurrentUser 
                        ? 'bg-tile-64 bg-opacity-20 ring-2 ring-tile-64' 
                        : 'bg-game-board bg-opacity-30'
                      }
                    `}
                  >
                    {/* Rank */}
                    <div className={`
                      w-8 h-8 flex items-center justify-center rounded-full font-bold text-sm
                      ${entry.rank === 1 ? 'bg-yellow-400 text-yellow-900' : ''}
                      ${entry.rank === 2 ? 'bg-gray-300 text-gray-700' : ''}
                      ${entry.rank === 3 ? 'bg-amber-600 text-amber-100' : ''}
                      ${entry.rank && entry.rank > 3 ? 'bg-game-board text-text-light' : ''}
                    `}>
                      {entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : entry.rank === 3 ? '🥉' : entry.rank}
                    </div>

                    {/* Avatar & Name */}
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      {entry.photoURL ? (
                        <img
                          src={entry.photoURL}
                          alt=""
                          className="w-8 h-8 rounded-full"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-game-board flex items-center justify-center text-text-light text-sm">
                          {entry.displayName.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className={`font-semibold truncate ${isCurrentUser ? 'text-tile-64' : 'text-text-dark'}`}>
                          {entry.displayName}
                          {isCurrentUser && <span className="ml-1 text-xs">(You)</span>}
                        </p>
                        <p className="text-xs text-text-dark opacity-60">
                          Best tile: {entry.highestTile}
                        </p>
                      </div>
                    </div>

                    {/* Score */}
                    <div className="text-right">
                      <p className="font-bold text-lg text-text-dark">
                        {entry.score.toLocaleString()}
                      </p>
                      <p className="text-xs text-text-dark opacity-60">
                        {formatDate(entry.achievedAt)}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Footer hint */}
        {!user && firebaseReady && (
          <p className="text-xs text-text-dark opacity-60 mt-4 text-center">
            Sign in to submit your scores to the leaderboard
          </p>
        )}
      </div>
    </div>
  )
})

export default Leaderboard
