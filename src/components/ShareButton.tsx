/**
 * ShareButton Component
 * 
 * Provides social sharing functionality using Web Share API
 * Falls back to clipboard copy when Web Share API is not available
 */

import { memo, useState, useCallback } from 'react'

interface ShareButtonProps {
  score: number
  highestTile: number
  isVictory?: boolean
  className?: string
}

/**
 * Check if Web Share API is available
 */
const isWebShareSupported = (): boolean => {
  return typeof navigator !== 'undefined' && 
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function'
}

/**
 * Generate share text based on game results
 */
const generateShareText = (score: number, highestTile: number, isVictory: boolean): string => {
  if (isVictory) {
    return `🏆 I reached the ${highestTile} tile and scored ${score.toLocaleString()} points in 2048 Pro! Can you beat my score? 🎮`
  }
  return `🎮 I scored ${score.toLocaleString()} points and reached the ${highestTile} tile in 2048 Pro! Try to beat my score! 💪`
}

/**
 * ShareButton component
 * Shows share button on victory/game over screens
 */
const ShareButton = memo(function ShareButton({ 
  score, 
  highestTile, 
  isVictory = false,
  className = ''
}: ShareButtonProps) {
  const [showToast, setShowToast] = useState(false)
  const [toastMessage, setToastMessage] = useState('')

  const showToastMessage = useCallback((message: string) => {
    setToastMessage(message)
    setShowToast(true)
    setTimeout(() => setShowToast(false), 3000)
  }, [])

  const handleShare = useCallback(async () => {
    const shareText = generateShareText(score, highestTile, isVictory)
    const shareUrl = window.location.href

    const shareData = {
      title: '2048 Pro',
      text: shareText,
      url: shareUrl,
    }

    // Try Web Share API first
    if (isWebShareSupported()) {
      try {
        // Check if we can share this data
        if (navigator.canShare && navigator.canShare(shareData)) {
          await navigator.share(shareData)
          return
        }
      } catch (error) {
        // User cancelled or share failed
        if ((error as Error).name !== 'AbortError') {
          console.error('Share failed:', error)
          // Fall through to clipboard fallback
        } else {
          // User cancelled - don't show fallback
          return
        }
      }
    }

    // Fallback: Copy to clipboard
    try {
      const fullText = `${shareText}\n${shareUrl}`
      await navigator.clipboard.writeText(fullText)
      showToastMessage('📋 Copied to clipboard!')
    } catch (error) {
      console.error('Clipboard copy failed:', error)
      showToastMessage('❌ Failed to copy')
    }
  }, [score, highestTile, isVictory, showToastMessage])

  return (
    <div className="relative">
      <button
        onClick={handleShare}
        className={`
          flex items-center justify-center gap-2
          py-3 px-6 rounded-lg font-bold text-lg
          bg-tile-128 text-text-light
          hover:bg-opacity-90 transition-all duration-150
          active:scale-95 focus:outline-none focus:ring-2 focus:ring-tile-64
          ${className}
        `}
        aria-label="Share your score"
      >
        <span aria-hidden="true">📤</span>
        <span>Share</span>
      </button>

      {/* Toast notification */}
      {showToast && (
        <div 
          className="
            absolute -bottom-12 left-1/2 transform -translate-x-1/2
            bg-game-board text-text-light px-4 py-2 rounded-lg
            text-sm font-semibold whitespace-nowrap
            animate-pop-in shadow-lg
          "
          role="status"
          aria-live="polite"
        >
          {toastMessage}
        </div>
      )}
    </div>
  )
})

export default ShareButton
