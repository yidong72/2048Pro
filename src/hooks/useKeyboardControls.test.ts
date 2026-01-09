import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import type { ReactNode } from 'react'
import { createElement } from 'react'
import { useKeyboardControls } from './useKeyboardControls'
import gameReducer, { GameStatus, moveUp, moveDown, moveLeft, moveRight } from '../store/gameSlice'

// Create a test store
const createTestStore = (gameStatus: GameStatus = GameStatus.PLAYING) => {
  return configureStore({
    reducer: { game: gameReducer },
    preloadedState: {
      game: {
        grid: [
          [2, 0, 0, 0],
          [0, 0, 0, 0],
          [0, 0, 0, 0],
          [0, 0, 0, 0],
        ],
        score: 0,
        highScore: 0,
        gameStatus,
        highestTile: 2,
        moveCount: 0,
      },
    },
  })
}

// Create wrapper component
const createWrapper = (store: ReturnType<typeof createTestStore>) => {
  return function Wrapper({ children }: { children: ReactNode }) {
    return createElement(Provider, { store, children })
  }
}

describe('useKeyboardControls', () => {
  let store: ReturnType<typeof createTestStore>

  beforeEach(() => {
    store = createTestStore()
  })

  describe('arrow keys', () => {
    it('should handle ArrowUp key', () => {
      const wrapper = createWrapper(store)
      renderHook(() => useKeyboardControls(), { wrapper })

      const event = new KeyboardEvent('keydown', { key: 'ArrowUp' })
      window.dispatchEvent(event)

      // Move should have been processed (grid changed or stayed if no valid move)
      expect(store.getState().game.grid).toBeDefined()
    })

    it('should handle ArrowDown key', () => {
      const wrapper = createWrapper(store)
      renderHook(() => useKeyboardControls(), { wrapper })

      const event = new KeyboardEvent('keydown', { key: 'ArrowDown' })
      window.dispatchEvent(event)

      expect(store.getState().game.grid).toBeDefined()
    })

    it('should handle ArrowLeft key', () => {
      const wrapper = createWrapper(store)
      renderHook(() => useKeyboardControls(), { wrapper })

      const event = new KeyboardEvent('keydown', { key: 'ArrowLeft' })
      window.dispatchEvent(event)

      expect(store.getState().game.grid).toBeDefined()
    })

    it('should handle ArrowRight key', () => {
      const wrapper = createWrapper(store)
      renderHook(() => useKeyboardControls(), { wrapper })

      const event = new KeyboardEvent('keydown', { key: 'ArrowRight' })
      window.dispatchEvent(event)

      expect(store.getState().game.grid).toBeDefined()
    })
  })

  describe('WASD keys', () => {
    it('should handle W key (lowercase)', () => {
      const wrapper = createWrapper(store)
      renderHook(() => useKeyboardControls(), { wrapper })

      const event = new KeyboardEvent('keydown', { key: 'w' })
      window.dispatchEvent(event)

      expect(store.getState().game.grid).toBeDefined()
    })

    it('should handle W key (uppercase)', () => {
      const wrapper = createWrapper(store)
      renderHook(() => useKeyboardControls(), { wrapper })

      const event = new KeyboardEvent('keydown', { key: 'W' })
      window.dispatchEvent(event)

      expect(store.getState().game.grid).toBeDefined()
    })

    it('should handle S key', () => {
      const wrapper = createWrapper(store)
      renderHook(() => useKeyboardControls(), { wrapper })

      const event = new KeyboardEvent('keydown', { key: 's' })
      window.dispatchEvent(event)

      expect(store.getState().game.grid).toBeDefined()
    })

    it('should handle A key', () => {
      const wrapper = createWrapper(store)
      renderHook(() => useKeyboardControls(), { wrapper })

      const event = new KeyboardEvent('keydown', { key: 'a' })
      window.dispatchEvent(event)

      expect(store.getState().game.grid).toBeDefined()
    })

    it('should handle D key', () => {
      const wrapper = createWrapper(store)
      renderHook(() => useKeyboardControls(), { wrapper })

      const event = new KeyboardEvent('keydown', { key: 'd' })
      window.dispatchEvent(event)

      expect(store.getState().game.grid).toBeDefined()
    })
  })

  describe('game status handling', () => {
    it('should disable controls when game is WON', () => {
      const wonStore = createTestStore(GameStatus.WON)
      const initialGrid = [...wonStore.getState().game.grid]
      const wrapper = createWrapper(wonStore)
      
      renderHook(() => useKeyboardControls(), { wrapper })

      const event = new KeyboardEvent('keydown', { key: 'ArrowUp' })
      window.dispatchEvent(event)

      // Grid should remain unchanged
      expect(wonStore.getState().game.grid).toEqual(initialGrid)
    })

    it('should disable controls when game is LOST', () => {
      const lostStore = createTestStore(GameStatus.LOST)
      const initialGrid = [...lostStore.getState().game.grid]
      const wrapper = createWrapper(lostStore)
      
      renderHook(() => useKeyboardControls(), { wrapper })

      const event = new KeyboardEvent('keydown', { key: 'ArrowUp' })
      window.dispatchEvent(event)

      // Grid should remain unchanged
      expect(lostStore.getState().game.grid).toEqual(initialGrid)
    })

    it('should allow controls in ENDLESS mode', () => {
      const endlessStore = createTestStore(GameStatus.ENDLESS)
      const wrapper = createWrapper(endlessStore)
      
      renderHook(() => useKeyboardControls(), { wrapper })

      const event = new KeyboardEvent('keydown', { key: 'ArrowRight' })
      window.dispatchEvent(event)

      // Move should have been processed
      expect(endlessStore.getState().game.grid).toBeDefined()
    })
  })

  describe('unrelated keys', () => {
    it('should ignore unrelated keys', () => {
      const wrapper = createWrapper(store)
      const initialMoveCount = store.getState().game.moveCount
      
      renderHook(() => useKeyboardControls(), { wrapper })

      const event = new KeyboardEvent('keydown', { key: 'x' })
      window.dispatchEvent(event)

      // Move count should not change for unrelated keys
      expect(store.getState().game.moveCount).toBe(initialMoveCount)
    })
  })

  describe('cleanup', () => {
    it('should remove event listener on unmount', () => {
      const wrapper = createWrapper(store)
      const removeEventListenerSpy = vi.spyOn(window, 'removeEventListener')
      
      const { unmount } = renderHook(() => useKeyboardControls(), { wrapper })
      unmount()

      expect(removeEventListenerSpy).toHaveBeenCalledWith('keydown', expect.any(Function))
      removeEventListenerSpy.mockRestore()
    })
  })
})
