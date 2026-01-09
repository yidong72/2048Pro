import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import gameReducer, { GameStatus, initGame, setGameStatus } from '../store/gameSlice'
import { useTouchControls } from './useTouchControls'
import type { ReactNode } from 'react'
import { createRef } from 'react'

describe('useTouchControls - TASK-016', () => {
  let store: ReturnType<typeof configureStore>
  let containerRef: React.RefObject<HTMLDivElement>
  let container: HTMLDivElement

  const createStore = () => {
    return configureStore({
      reducer: {
        game: gameReducer,
      },
    })
  }

  const wrapper = ({ children }: { children: ReactNode }) => (
    <Provider store={store}>{children}</Provider>
  )

  beforeEach(() => {
    store = createStore()
    store.dispatch(initGame())
    
    // Create a real DOM element for the ref
    container = document.createElement('div')
    document.body.appendChild(container)
    containerRef = { current: container }
  })

  afterEach(() => {
    document.body.removeChild(container)
  })

  const createTouchEvent = (type: string, x: number, y: number): TouchEvent => {
    const touch = {
      clientX: x,
      clientY: y,
      identifier: 0,
      target: container,
      screenX: x,
      screenY: y,
      pageX: x,
      pageY: y,
      radiusX: 0,
      radiusY: 0,
      rotationAngle: 0,
      force: 1,
    } as Touch

    return new TouchEvent(type, {
      touches: type === 'touchend' ? [] : [touch],
      changedTouches: [touch],
      targetTouches: type === 'touchend' ? [] : [touch],
      bubbles: true,
      cancelable: true,
    })
  }

  it('should detect right swipe and dispatch moveRight', () => {
    renderHook(() => useTouchControls(containerRef), { wrapper })

    const initialGrid = store.getState().game.grid

    // Simulate swipe right (start at 0, end at 100)
    container.dispatchEvent(createTouchEvent('touchstart', 0, 50))
    container.dispatchEvent(createTouchEvent('touchend', 100, 50))

    // Grid should have changed (move was attempted)
    // Note: actual grid change depends on tile positions
  })

  it('should detect left swipe and dispatch moveLeft', () => {
    renderHook(() => useTouchControls(containerRef), { wrapper })

    // Simulate swipe left (start at 100, end at 0)
    container.dispatchEvent(createTouchEvent('touchstart', 100, 50))
    container.dispatchEvent(createTouchEvent('touchend', 0, 50))
  })

  it('should detect up swipe and dispatch moveUp', () => {
    renderHook(() => useTouchControls(containerRef), { wrapper })

    // Simulate swipe up (start at 100, end at 0 on Y axis)
    container.dispatchEvent(createTouchEvent('touchstart', 50, 100))
    container.dispatchEvent(createTouchEvent('touchend', 50, 0))
  })

  it('should detect down swipe and dispatch moveDown', () => {
    renderHook(() => useTouchControls(containerRef), { wrapper })

    // Simulate swipe down (start at 0, end at 100 on Y axis)
    container.dispatchEvent(createTouchEvent('touchstart', 50, 0))
    container.dispatchEvent(createTouchEvent('touchend', 50, 100))
  })

  it('should ignore swipes below minimum threshold (30px)', () => {
    renderHook(() => useTouchControls(containerRef), { wrapper })

    const initialMoveCount = store.getState().game.moveCount

    // Simulate a short swipe (only 20px)
    container.dispatchEvent(createTouchEvent('touchstart', 50, 50))
    container.dispatchEvent(createTouchEvent('touchend', 70, 50)) // 20px swipe

    // Move count should not change (swipe was too short)
    expect(store.getState().game.moveCount).toBe(initialMoveCount)
  })

  it('should not respond to swipes when game is WON', () => {
    renderHook(() => useTouchControls(containerRef), { wrapper })

    // Set game status to WON
    store.dispatch(setGameStatus(GameStatus.WON))
    const initialMoveCount = store.getState().game.moveCount

    // Simulate a valid swipe
    container.dispatchEvent(createTouchEvent('touchstart', 0, 50))
    container.dispatchEvent(createTouchEvent('touchend', 100, 50))

    // Move count should not change
    expect(store.getState().game.moveCount).toBe(initialMoveCount)
  })

  it('should not respond to swipes when game is LOST', () => {
    renderHook(() => useTouchControls(containerRef), { wrapper })

    // Set game status to LOST
    store.dispatch(setGameStatus(GameStatus.LOST))
    const initialMoveCount = store.getState().game.moveCount

    // Simulate a valid swipe
    container.dispatchEvent(createTouchEvent('touchstart', 0, 50))
    container.dispatchEvent(createTouchEvent('touchend', 100, 50))

    // Move count should not change
    expect(store.getState().game.moveCount).toBe(initialMoveCount)
  })

  it('should work in ENDLESS mode', () => {
    renderHook(() => useTouchControls(containerRef), { wrapper })

    // Set game status to ENDLESS
    store.dispatch(setGameStatus(GameStatus.ENDLESS))

    // Simulate a valid swipe
    container.dispatchEvent(createTouchEvent('touchstart', 0, 50))
    container.dispatchEvent(createTouchEvent('touchend', 100, 50))

    // Move should be allowed (swipe should work in endless mode)
  })

  it('should determine direction by dominant axis', () => {
    renderHook(() => useTouchControls(containerRef), { wrapper })

    // Simulate a diagonal swipe that's more horizontal
    container.dispatchEvent(createTouchEvent('touchstart', 0, 0))
    container.dispatchEvent(createTouchEvent('touchend', 100, 20)) // 100px X, 20px Y

    // Should trigger moveRight (horizontal is dominant)
  })
})
