import { memo, useState, useEffect, useCallback } from 'react'
import { useAuth } from '../contexts'
import { 
  loadUserStats, 
  loadLocalStats,
  computeStats,
  ComputedUserStats,
  UserStats 
} from '../firebase/userStats'
import { isFirebaseInitialized } from '../firebase'
import { Timestamp } from 'firebase/firestore'

/**
 * Format timestamp for display
 */
const formatDate = (timestamp: Timestamp | null): string => {
  if (!timestamp) return 'N/A'
  try {
    const date = timestamp.toDate()
    return date.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return 'N/A'
  }
}

/**
 * Format play time in hours and minutes
 */
const formatPlayTime = (seconds: number): string => {
  if (seconds === 0) return '0m'
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  
  if (hours > 0) {
    return `${hours}h ${minutes}m`
  }
  return `${minutes}m`
}

/**
 * Stat Card Component
 */
interface StatCardProps {
  label: string
  value: string | number
  subValue?: string
  highlight?: boolean
}

const StatCard = memo(function StatCard({ label, value, subValue, highlight }: StatCardProps) {
  return (
    <div className={`
      bg-game-board bg-opacity-30 rounded-lg p-4
      ${highlight ? 'ring-2 ring-tile-2048' : ''}
    `}>
      <p className="text-xs text-text-dark opacity-60 uppercase font-semibold mb-1">
        {label}
      </p>
      <p className={`text-2xl font-bold ${highlight ? 'text-tile-2048' : 'text-text-dark'}`}>
        {typeof value === 'number' ? value.toLocaleString() : value}
      </p>
      {subValue && (
        <p className="text-xs text-text-dark opacity-50 mt-1">
          {subValue}
        </p>
      )}
    </div>
  )
})

/**
 * Personal Stats Component
 * Displays user's game statistics dashboard
 */
const PersonalStats = memo(function PersonalStats() {
  const { user, mode } = useAuth()
  const [stats, setStats] = useState<ComputedUserStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [isOpen, setIsOpen] = useState(false)

  // Load stats
  const loadStats = useCallback(async () => {
    setLoading(true)
    try {
      let rawStats: UserStats
      
      if (user && isFirebaseInitialized()) {
        rawStats = await loadUserStats(user.uid)
      } else {
        rawStats = loadLocalStats()
      }
      
      setStats(computeStats(rawStats))
    } catch (error) {
      console.error('Failed to load stats:', error)
      setStats(computeStats(loadLocalStats()))
    }
    setLoading(false)
  }, [user])

  // Load stats when modal opens
  useEffect(() => {
    if (isOpen) {
      loadStats()
    }
  }, [isOpen, loadStats])

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="
          bg-game-board hover:bg-opacity-90 text-text-light font-bold
          py-2 px-4 rounded-md transition-all duration-150
          active:scale-95 focus:outline-none focus:ring-2 focus:ring-tile-64
        "
        aria-label="Open personal statistics"
      >
        <span aria-hidden="true">📊</span> Stats
      </button>
    )
  }

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stats-title"
    >
      {/* Overlay */}
      <div 
        className="absolute inset-0 bg-black bg-opacity-50 backdrop-blur-sm"
        aria-hidden="true"
        onClick={() => setIsOpen(false)}
      />
      
      {/* Modal content */}
      <div className="relative bg-game-bg rounded-xl shadow-2xl p-6 mx-4 max-w-md w-full">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 
            id="stats-title"
            className="text-2xl font-bold text-text-dark flex items-center gap-2"
          >
            <span aria-hidden="true">📊</span> Your Statistics
          </h2>
          <button
            onClick={() => setIsOpen(false)}
            className="text-text-dark hover:text-tile-64 transition-colors p-1 focus:outline-none focus:ring-2 focus:ring-tile-64 rounded"
            aria-label="Close statistics"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Mode indicator */}
        <div className="mb-4 flex items-center gap-2 text-sm text-text-dark opacity-70">
          <span className={`
            px-2 py-1 rounded text-xs font-semibold
            ${mode === 'authenticated' ? 'bg-green-500 text-white' : 'bg-gray-400 text-white'}
          `}>
            {mode === 'authenticated' ? '☁️ Cloud Synced' : '💾 Local Only'}
          </span>
          {user && (
            <span className="truncate">{user.displayName || user.email}</span>
          )}
        </div>

        {/* Stats Grid */}
        {loading ? (
          <div className="text-center py-8 text-text-dark">
            <p className="animate-pulse">Loading statistics...</p>
          </div>
        ) : stats ? (
          <div className="grid grid-cols-2 gap-3">
            {/* Games Played */}
            <StatCard 
              label="Games Played"
              value={stats.gamesPlayed}
            />

            {/* Win Rate */}
            <StatCard 
              label="Win Rate"
              value={`${stats.winRate}%`}
              subValue={`${stats.gamesWon} wins`}
              highlight={stats.winRate >= 50}
            />

            {/* Average Score */}
            <StatCard 
              label="Average Score"
              value={stats.averageScore}
            />

            {/* Best Score */}
            <StatCard 
              label="Best Score"
              value={stats.bestScore}
              subValue={formatDate(stats.bestScoreDate)}
              highlight
            />

            {/* Highest Tile */}
            <StatCard 
              label="Highest Tile"
              value={stats.highestTile || 0}
              highlight={stats.highestTile >= 2048}
            />

            {/* Total Play Time */}
            <StatCard 
              label="Time Played"
              value={formatPlayTime(stats.totalPlayTime)}
            />
          </div>
        ) : (
          <div className="text-center py-8 text-text-dark">
            <p>No statistics available yet.</p>
            <p className="text-sm opacity-70 mt-2">Play some games to see your stats!</p>
          </div>
        )}

        {/* Total Stats Section */}
        {stats && stats.gamesPlayed > 0 && (
          <div className="mt-6 pt-4 border-t border-game-board border-opacity-30">
            <h3 className="text-sm font-semibold text-text-dark opacity-70 mb-3">
              Lifetime Totals
            </h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="flex justify-between">
                <span className="text-text-dark opacity-60">Total Score:</span>
                <span className="font-semibold text-text-dark">
                  {stats.totalScore.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-dark opacity-60">Total Moves:</span>
                <span className="font-semibold text-text-dark">
                  {stats.totalMoves.toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Guest mode hint */}
        {mode === 'guest' && (
          <p className="text-xs text-text-dark opacity-60 mt-4 text-center">
            Sign in to sync your stats across devices
          </p>
        )}
      </div>
    </div>
  )
})

export default PersonalStats
