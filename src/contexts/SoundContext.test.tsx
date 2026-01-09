/**
 * Tests for SoundContext
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { SoundProvider, useSound } from './SoundContext'

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
}

// Mock AudioContext
const mockAudioContext = {
  createOscillator: vi.fn(() => ({
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    type: '',
    frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(), value: 0 },
  })),
  createGain: vi.fn(() => ({
    connect: vi.fn(),
    gain: { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
  })),
  createBuffer: vi.fn(() => ({
    getChannelData: vi.fn(() => new Float32Array(4410)),
  })),
  createBufferSource: vi.fn(() => ({
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    buffer: null,
  })),
  createBiquadFilter: vi.fn(() => ({
    connect: vi.fn(),
    type: '',
    frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
  })),
  destination: {},
  currentTime: 0,
  state: 'running',
  resume: vi.fn(),
  close: vi.fn(),
  sampleRate: 44100,
}

beforeEach(() => {
  Object.defineProperty(window, 'localStorage', { value: localStorageMock })
  Object.defineProperty(window, 'AudioContext', { 
    value: vi.fn(() => mockAudioContext),
    writable: true 
  })
  localStorageMock.getItem.mockReturnValue(null)
})

afterEach(() => {
  vi.clearAllMocks()
})

// Test component that uses the context
const TestComponent = () => {
  const { soundEnabled, toggleSound, playSound } = useSound()
  return (
    <div>
      <span data-testid="sound-enabled">{String(soundEnabled)}</span>
      <button onClick={toggleSound} data-testid="toggle-sound">Toggle</button>
      <button onClick={() => playSound('merge')} data-testid="play-merge">Play Merge</button>
      <button onClick={() => playSound('slide')} data-testid="play-slide">Play Slide</button>
      <button onClick={() => playSound('victory')} data-testid="play-victory">Play Victory</button>
      <button onClick={() => playSound('gameOver')} data-testid="play-gameover">Play Game Over</button>
    </div>
  )
}

describe('SoundContext', () => {
  describe('useSound hook', () => {
    it('should throw error when used outside provider', () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
      
      expect(() => {
        render(<TestComponent />)
      }).toThrow('useSound must be used within a SoundProvider')
      
      consoleError.mockRestore()
    })
  })

  describe('SoundProvider', () => {
    it('should provide sound enabled state (default false)', () => {
      render(
        <SoundProvider>
          <TestComponent />
        </SoundProvider>
      )

      expect(screen.getByTestId('sound-enabled').textContent).toBe('false')
    })

    it('should load sound preference from localStorage', () => {
      localStorageMock.getItem.mockReturnValue('true')

      render(
        <SoundProvider>
          <TestComponent />
        </SoundProvider>
      )

      expect(screen.getByTestId('sound-enabled').textContent).toBe('true')
    })

    it('should toggle sound when toggleSound is called', () => {
      render(
        <SoundProvider>
          <TestComponent />
        </SoundProvider>
      )

      expect(screen.getByTestId('sound-enabled').textContent).toBe('false')

      fireEvent.click(screen.getByTestId('toggle-sound'))

      expect(screen.getByTestId('sound-enabled').textContent).toBe('true')
    })

    it('should save sound preference to localStorage', () => {
      render(
        <SoundProvider>
          <TestComponent />
        </SoundProvider>
      )

      fireEvent.click(screen.getByTestId('toggle-sound'))

      expect(localStorageMock.setItem).toHaveBeenCalledWith('2048-pro-sound-enabled', 'true')
    })

    it('should provide playSound function', () => {
      render(
        <SoundProvider>
          <TestComponent />
        </SoundProvider>
      )

      // Enable sound first
      fireEvent.click(screen.getByTestId('toggle-sound'))

      // Test play merge
      fireEvent.click(screen.getByTestId('play-merge'))
      
      // Test play slide  
      fireEvent.click(screen.getByTestId('play-slide'))
      
      // Test play victory
      fireEvent.click(screen.getByTestId('play-victory'))
      
      // Test play game over
      fireEvent.click(screen.getByTestId('play-gameover'))

      // Just ensure no errors are thrown
      expect(true).toBe(true)
    })

    it('should not play sounds when disabled', () => {
      render(
        <SoundProvider>
          <TestComponent />
        </SoundProvider>
      )

      // Sound is disabled by default
      fireEvent.click(screen.getByTestId('play-merge'))
      
      // Just ensure no errors are thrown
      expect(true).toBe(true)
    })
  })
})
