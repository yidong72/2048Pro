import { describe, it, expect, vi } from 'vitest'
import { render, screen, act, waitFor } from '@testing-library/react'
import { AccessibilityProvider, useAccessibility } from './AccessibilityContext'

// Test component to access context
function TestComponent() {
  const { announce, announcement, priority } = useAccessibility()
  return (
    <div>
      <span data-testid="announcement">{announcement}</span>
      <span data-testid="priority">{priority}</span>
      <button onClick={() => announce('Test message')}>Announce Polite</button>
      <button onClick={() => announce('Urgent message', 'assertive')}>Announce Assertive</button>
    </div>
  )
}

describe('AccessibilityContext', () => {
  it('provides default values', () => {
    render(
      <AccessibilityProvider>
        <TestComponent />
      </AccessibilityProvider>
    )

    expect(screen.getByTestId('announcement').textContent).toBe('')
    expect(screen.getByTestId('priority').textContent).toBe('polite')
  })

  it('renders aria-live region', () => {
    render(
      <AccessibilityProvider>
        <TestComponent />
      </AccessibilityProvider>
    )

    const liveRegion = document.querySelector('[role="status"][aria-live]')
    expect(liveRegion).toBeTruthy()
    expect(liveRegion?.getAttribute('aria-atomic')).toBe('true')
  })

  it('announces polite messages', async () => {
    render(
      <AccessibilityProvider>
        <TestComponent />
      </AccessibilityProvider>
    )

    const button = screen.getByText('Announce Polite')
    
    act(() => {
      button.click()
    })

    await waitFor(() => {
      expect(screen.getByTestId('announcement').textContent).toBe('Test message')
    })
    expect(screen.getByTestId('priority').textContent).toBe('polite')
  })

  it('announces assertive messages', async () => {
    render(
      <AccessibilityProvider>
        <TestComponent />
      </AccessibilityProvider>
    )

    const button = screen.getByText('Announce Assertive')
    
    act(() => {
      button.click()
    })

    await waitFor(() => {
      expect(screen.getByTestId('announcement').textContent).toBe('Urgent message')
    })
    expect(screen.getByTestId('priority').textContent).toBe('assertive')
  })

  it('updates aria-live region with announcement', async () => {
    render(
      <AccessibilityProvider>
        <TestComponent />
      </AccessibilityProvider>
    )

    const button = screen.getByText('Announce Polite')
    
    act(() => {
      button.click()
    })

    await waitFor(() => {
      const liveRegion = document.querySelector('[role="status"][aria-live]')
      expect(liveRegion?.textContent).toBe('Test message')
    })
  })

  it('can re-announce the same message', async () => {
    render(
      <AccessibilityProvider>
        <TestComponent />
      </AccessibilityProvider>
    )

    const button = screen.getByText('Announce Polite')
    
    // First announcement
    act(() => {
      button.click()
    })

    await waitFor(() => {
      expect(screen.getByTestId('announcement').textContent).toBe('Test message')
    })

    // Clear and re-announce
    act(() => {
      button.click()
    })

    // After re-announce, message should still be there
    await waitFor(() => {
      expect(screen.getByTestId('announcement').textContent).toBe('Test message')
    })
  })
})
