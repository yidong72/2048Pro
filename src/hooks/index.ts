import { useDispatch, useSelector } from 'react-redux'
import type { TypedUseSelectorHook } from 'react-redux'
import type { RootState, AppDispatch } from '../store'

// Use throughout your app instead of plain `useDispatch` and `useSelector`
export const useAppDispatch: () => AppDispatch = useDispatch
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector

// Export custom hooks
export { useKeyboardControls } from './useKeyboardControls'
export { useTouchControls } from './useTouchControls'
export { useGamePersistence } from './useGamePersistence'
export { useInputDebounce, DEBOUNCE_BUFFER_MS } from './useInputDebounce'
export { useReducedMotion } from './useReducedMotion'
export { useCloudSync } from './useCloudSync'
export type { SyncStatus, UseCloudSyncResult } from './useCloudSync'
export { useLeaderboardSubmit } from './useLeaderboardSubmit'
export type { UseLeaderboardSubmitResult } from './useLeaderboardSubmit'
export { useStatsTracking } from './useStatsTracking'
export { useSurvivalMode } from './useSurvivalMode'
export { useTimeRushMode } from './useTimeRushMode'
export { useSoundEffects } from './useSoundEffects'
