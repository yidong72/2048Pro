/**
 * Tests for ShareButton component
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import ShareButton from './ShareButton'

// Mock navigator.share and navigator.clipboard
const mockShare = vi.fn()
const mockCanShare = vi.fn()
const mockClipboardWriteText = vi.fn()

beforeEach(() => {
  // Reset mocks
  mockShare.mockReset()
  mockCanShare.mockReset()
  mockClipboardWriteText.mockReset()

  // Default to clipboard being available
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: mockClipboardWriteText },
    writable: true,
    configurable: true,
  })
})

afterEach(() => {
  vi.clearAllMocks()
})

describe('ShareButton', () => {
  it('should render share button', () => {
    render(<ShareButton score={1000} highestTile={256} />)
    
    expect(screen.getByRole('button', { name: /share/i })).toBeInTheDocument()
  })

  it('should show "Share" text', () => {
    render(<ShareButton score={1000} highestTile={256} />)
    
    expect(screen.getByText('Share')).toBeInTheDocument()
  })

  it('should use Web Share API when available', async () => {
    // Mock Web Share API
    Object.defineProperty(navigator, 'share', {
      value: mockShare,
      writable: true,
      configurable: true,
    })
    Object.defineProperty(navigator, 'canShare', {
      value: mockCanShare.mockReturnValue(true),
      writable: true,
      configurable: true,
    })
    mockShare.mockResolvedValue(undefined)

    render(<ShareButton score={1000} highestTile={256} />)
    
    fireEvent.click(screen.getByRole('button', { name: /share/i }))

    await waitFor(() => {
      expect(mockShare).toHaveBeenCalledWith(expect.objectContaining({
        title: '2048 Pro',
        text: expect.stringContaining('1,000'),
        url: expect.any(String),
      }))
    })
  })

  it('should fallback to clipboard when Web Share API not available', async () => {
    // Remove Web Share API
    Object.defineProperty(navigator, 'share', {
      value: undefined,
      writable: true,
      configurable: true,
    })
    Object.defineProperty(navigator, 'canShare', {
      value: undefined,
      writable: true,
      configurable: true,
    })
    mockClipboardWriteText.mockResolvedValue(undefined)

    render(<ShareButton score={1000} highestTile={256} />)
    
    fireEvent.click(screen.getByRole('button', { name: /share/i }))

    await waitFor(() => {
      expect(mockClipboardWriteText).toHaveBeenCalledWith(expect.stringContaining('1,000'))
    })
  })

  it('should show toast when copied to clipboard', async () => {
    // Remove Web Share API to test clipboard fallback
    Object.defineProperty(navigator, 'share', {
      value: undefined,
      writable: true,
      configurable: true,
    })
    Object.defineProperty(navigator, 'canShare', {
      value: undefined,
      writable: true,
      configurable: true,
    })
    mockClipboardWriteText.mockResolvedValue(undefined)

    render(<ShareButton score={1000} highestTile={256} />)
    
    fireEvent.click(screen.getByRole('button', { name: /share/i }))

    await waitFor(() => {
      expect(screen.getByText(/copied to clipboard/i)).toBeInTheDocument()
    })
  })

  it('should include victory message when isVictory is true', async () => {
    // Remove Web Share API to test clipboard content
    Object.defineProperty(navigator, 'share', {
      value: undefined,
      writable: true,
      configurable: true,
    })
    Object.defineProperty(navigator, 'canShare', {
      value: undefined,
      writable: true,
      configurable: true,
    })
    mockClipboardWriteText.mockResolvedValue(undefined)

    render(<ShareButton score={2048} highestTile={2048} isVictory={true} />)
    
    fireEvent.click(screen.getByRole('button', { name: /share/i }))

    await waitFor(() => {
      expect(mockClipboardWriteText).toHaveBeenCalledWith(expect.stringContaining('reached'))
    })
  })

  it('should include regular message when isVictory is false', async () => {
    // Remove Web Share API to test clipboard content
    Object.defineProperty(navigator, 'share', {
      value: undefined,
      writable: true,
      configurable: true,
    })
    Object.defineProperty(navigator, 'canShare', {
      value: undefined,
      writable: true,
      configurable: true,
    })
    mockClipboardWriteText.mockResolvedValue(undefined)

    render(<ShareButton score={1000} highestTile={256} isVictory={false} />)
    
    fireEvent.click(screen.getByRole('button', { name: /share/i }))

    await waitFor(() => {
      expect(mockClipboardWriteText).toHaveBeenCalledWith(expect.stringContaining('scored'))
    })
  })

  it('should handle Web Share API cancel gracefully', async () => {
    // Mock Web Share API with AbortError
    const abortError = new Error('Share canceled')
    abortError.name = 'AbortError'
    
    Object.defineProperty(navigator, 'share', {
      value: mockShare.mockRejectedValue(abortError),
      writable: true,
      configurable: true,
    })
    Object.defineProperty(navigator, 'canShare', {
      value: mockCanShare.mockReturnValue(true),
      writable: true,
      configurable: true,
    })

    render(<ShareButton score={1000} highestTile={256} />)
    
    fireEvent.click(screen.getByRole('button', { name: /share/i }))

    // Should not show error toast or fallback to clipboard
    await waitFor(() => {
      expect(mockClipboardWriteText).not.toHaveBeenCalled()
    })
  })

  it('should apply custom className', () => {
    render(<ShareButton score={1000} highestTile={256} className="custom-class" />)
    
    const button = screen.getByRole('button', { name: /share/i })
    expect(button).toHaveClass('custom-class')
  })

  it('should format score with locale string', async () => {
    Object.defineProperty(navigator, 'share', {
      value: undefined,
      writable: true,
      configurable: true,
    })
    Object.defineProperty(navigator, 'canShare', {
      value: undefined,
      writable: true,
      configurable: true,
    })
    mockClipboardWriteText.mockResolvedValue(undefined)

    render(<ShareButton score={1000000} highestTile={2048} />)
    
    fireEvent.click(screen.getByRole('button', { name: /share/i }))

    await waitFor(() => {
      // Should include formatted number with commas
      expect(mockClipboardWriteText).toHaveBeenCalledWith(expect.stringContaining('1,000,000'))
    })
  })
})
