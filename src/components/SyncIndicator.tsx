/**
 * SyncIndicator Component
 * 
 * Displays the current cloud sync status for authenticated users.
 */

import { memo } from 'react'
import { useCloudSync, type SyncStatus } from '../hooks'
import { useAuth } from '../contexts'

/**
 * Get display info for sync status
 */
const getSyncStatusDisplay = (status: SyncStatus): { icon: string; text: string; className: string } => {
  switch (status) {
    case 'syncing':
      return { icon: '🔄', text: 'Syncing...', className: 'animate-spin' }
    case 'synced':
      return { icon: '☁️', text: 'Synced', className: 'text-green-600' }
    case 'error':
      return { icon: '⚠️', text: 'Sync error', className: 'text-red-600' }
    case 'offline':
      return { icon: '📴', text: 'Offline', className: 'text-gray-500' }
    default:
      return { icon: '💾', text: 'Local', className: 'text-gray-500' }
  }
}

/**
 * SyncIndicator component
 */
const SyncIndicator = memo(function SyncIndicator() {
  const { mode } = useAuth()
  const { syncStatus, isEnabled, lastSyncTime } = useCloudSync()

  // Don't show for guest mode
  if (mode === 'guest' || !isEnabled) {
    return null
  }

  const { icon, text, className } = getSyncStatusDisplay(syncStatus)
  const lastSyncFormatted = lastSyncTime 
    ? new Date(lastSyncTime).toLocaleTimeString() 
    : 'Never'

  return (
    <div 
      className="flex items-center gap-1 text-xs text-text-dark opacity-70 transition-colors duration-300"
      role="status"
      aria-label={`Cloud sync status: ${text}. Last synced: ${lastSyncFormatted}`}
    >
      <span className={className} aria-hidden="true">{icon}</span>
      <span className="hidden sm:inline">{text}</span>
    </div>
  )
})

export default SyncIndicator
