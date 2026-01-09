import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import gameReducer from '../store/gameSlice'
import ResponsiveLayout from './ResponsiveLayout'

// Mock store for testing
const createMockStore = () => {
  return configureStore({
    reducer: {
      game: gameReducer,
    },
  })
}

// Wrapper with Redux provider
const renderWithProvider = (ui: React.ReactElement) => {
  const store = createMockStore()
  return render(
    <Provider store={store}>
      {ui}
    </Provider>
  )
}

describe('ResponsiveLayout', () => {
  // Store original window dimensions
  let originalInnerWidth: number
  let originalInnerHeight: number

  beforeEach(() => {
    originalInnerWidth = window.innerWidth
    originalInnerHeight = window.innerHeight
  })

  afterEach(() => {
    // Restore original dimensions
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: originalInnerWidth,
    })
    Object.defineProperty(window, 'innerHeight', {
      writable: true,
      configurable: true,
      value: originalInnerHeight,
    })
  })

  const setViewportSize = (width: number, height: number) => {
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: width,
    })
    Object.defineProperty(window, 'innerHeight', {
      writable: true,
      configurable: true,
      value: height,
    })
    window.dispatchEvent(new Event('resize'))
  }

  it('should render header content', () => {
    renderWithProvider(
      <ResponsiveLayout
        header={<div data-testid="header">Header</div>}
        gameBoard={<div data-testid="game-board">Game Board</div>}
      />
    )

    expect(screen.getByTestId('header')).toBeInTheDocument()
  })

  it('should render game board content', () => {
    renderWithProvider(
      <ResponsiveLayout
        header={<div data-testid="header">Header</div>}
        gameBoard={<div data-testid="game-board">Game Board</div>}
      />
    )

    expect(screen.getByTestId('game-board')).toBeInTheDocument()
  })

  it('should render modals content', () => {
    renderWithProvider(
      <ResponsiveLayout
        header={<div>Header</div>}
        gameBoard={<div>Game Board</div>}
        modals={<div data-testid="modals">Modals</div>}
      />
    )

    expect(screen.getByTestId('modals')).toBeInTheDocument()
  })

  it('should render footer content when provided', () => {
    setViewportSize(1024, 768) // Desktop size

    renderWithProvider(
      <ResponsiveLayout
        header={<div>Header</div>}
        gameBoard={<div>Game Board</div>}
        footer={<div data-testid="footer">Footer</div>}
      />
    )

    expect(screen.getByTestId('footer')).toBeInTheDocument()
  })

  describe('Desktop layout (>=768px)', () => {
    beforeEach(() => {
      setViewportSize(1024, 768)
    })

    it('should show Statistics sidebar on large desktop', () => {
      setViewportSize(1200, 800) // Large desktop

      renderWithProvider(
        <ResponsiveLayout
          header={<div>Header</div>}
          gameBoard={<div>Game Board</div>}
        />
      )

      // Stats sidebar should be visible on lg screens
      expect(screen.getByText('Statistics')).toBeInTheDocument()
    })

    it('should show How to Play sidebar on large desktop', () => {
      setViewportSize(1200, 800) // Large desktop

      renderWithProvider(
        <ResponsiveLayout
          header={<div>Header</div>}
          gameBoard={<div>Game Board</div>}
        />
      )

      expect(screen.getByText('How to Play')).toBeInTheDocument()
    })
  })

  describe('Mobile portrait layout (<768px portrait)', () => {
    beforeEach(() => {
      setViewportSize(375, 667) // iPhone SE portrait
    })

    it('should show mobile controls hint', () => {
      renderWithProvider(
        <ResponsiveLayout
          header={<div>Header</div>}
          gameBoard={<div>Game Board</div>}
        />
      )

      expect(screen.getByText(/Swipe/)).toBeInTheDocument()
    })
  })

  describe('Mobile landscape layout', () => {
    beforeEach(() => {
      setViewportSize(667, 375) // iPhone SE landscape
    })

    it('should show stats in mobile landscape', () => {
      renderWithProvider(
        <ResponsiveLayout
          header={<div>Header</div>}
          gameBoard={<div>Game Board</div>}
        />
      )

      expect(screen.getByText('Statistics')).toBeInTheDocument()
    })
  })
})
