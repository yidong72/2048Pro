import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AnimationSpeedProvider, useAnimationSpeed, ANIMATION_DURATIONS, AnimationSpeed } from './AnimationSpeedContext'

// Test component to access context
function TestComponent() {
  const { animationSpeed, setAnimationSpeed, cycleAnimationSpeed, duration } = useAnimationSpeed()
  return (
    <div>
      <span data-testid="speed">{animationSpeed}</span>
      <span data-testid="duration">{duration}</span>
      <button onClick={() => setAnimationSpeed('slow')}>Set Slow</button>
      <button onClick={() => setAnimationSpeed('normal')}>Set Normal</button>
      <button onClick={() => setAnimationSpeed('instant')}>Set Instant</button>
      <button onClick={cycleAnimationSpeed}>Cycle Speed</button>
    </div>
  )
}

describe('AnimationSpeedContext', () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear()
    // Reset document attributes
    document.documentElement.removeAttribute('data-animation-speed')
    document.documentElement.style.removeProperty('--animation-duration')
  })

  it('provides default animation speed of normal', () => {
    render(
      <AnimationSpeedProvider>
        <TestComponent />
      </AnimationSpeedProvider>
    )

    expect(screen.getByTestId('speed').textContent).toBe('normal')
    expect(screen.getByTestId('duration').textContent).toBe(String(ANIMATION_DURATIONS.normal))
  })

  it('applies animation speed to document', () => {
    render(
      <AnimationSpeedProvider>
        <TestComponent />
      </AnimationSpeedProvider>
    )

    expect(document.documentElement.getAttribute('data-animation-speed')).toBe('normal')
  })

  it('allows setting animation speed to slow', async () => {
    const user = userEvent.setup()
    
    render(
      <AnimationSpeedProvider>
        <TestComponent />
      </AnimationSpeedProvider>
    )

    await user.click(screen.getByText('Set Slow'))

    expect(screen.getByTestId('speed').textContent).toBe('slow')
    expect(screen.getByTestId('duration').textContent).toBe(String(ANIMATION_DURATIONS.slow))
    expect(document.documentElement.getAttribute('data-animation-speed')).toBe('slow')
  })

  it('allows setting animation speed to instant', async () => {
    const user = userEvent.setup()
    
    render(
      <AnimationSpeedProvider>
        <TestComponent />
      </AnimationSpeedProvider>
    )

    await user.click(screen.getByText('Set Instant'))

    expect(screen.getByTestId('speed').textContent).toBe('instant')
    expect(screen.getByTestId('duration').textContent).toBe(String(ANIMATION_DURATIONS.instant))
    expect(document.documentElement.getAttribute('data-animation-speed')).toBe('instant')
  })

  it('persists animation speed to localStorage', async () => {
    const user = userEvent.setup()
    
    render(
      <AnimationSpeedProvider>
        <TestComponent />
      </AnimationSpeedProvider>
    )

    await user.click(screen.getByText('Set Slow'))

    expect(localStorage.getItem('2048-pro-animation-speed')).toBe('slow')
  })

  it('loads animation speed from localStorage', () => {
    localStorage.setItem('2048-pro-animation-speed', 'instant')

    render(
      <AnimationSpeedProvider>
        <TestComponent />
      </AnimationSpeedProvider>
    )

    expect(screen.getByTestId('speed').textContent).toBe('instant')
  })

  it('cycles through animation speeds in order: normal -> slow -> instant -> normal', async () => {
    const user = userEvent.setup()
    
    render(
      <AnimationSpeedProvider>
        <TestComponent />
      </AnimationSpeedProvider>
    )

    // Initial: normal
    expect(screen.getByTestId('speed').textContent).toBe('normal')

    // Cycle to slow
    await user.click(screen.getByText('Cycle Speed'))
    expect(screen.getByTestId('speed').textContent).toBe('slow')

    // Cycle to instant
    await user.click(screen.getByText('Cycle Speed'))
    expect(screen.getByTestId('speed').textContent).toBe('instant')

    // Cycle back to normal
    await user.click(screen.getByText('Cycle Speed'))
    expect(screen.getByTestId('speed').textContent).toBe('normal')
  })

  it('has correct duration values', () => {
    expect(ANIMATION_DURATIONS.slow).toBe(300)
    expect(ANIMATION_DURATIONS.normal).toBe(150)
    expect(ANIMATION_DURATIONS.instant).toBe(0)
  })

  it('sets CSS custom property for animation duration', async () => {
    const user = userEvent.setup()
    
    render(
      <AnimationSpeedProvider>
        <TestComponent />
      </AnimationSpeedProvider>
    )

    await user.click(screen.getByText('Set Slow'))
    expect(document.documentElement.style.getPropertyValue('--animation-duration')).toBe('300ms')

    await user.click(screen.getByText('Set Instant'))
    expect(document.documentElement.style.getPropertyValue('--animation-duration')).toBe('0ms')
  })

  it('handles invalid localStorage value gracefully', () => {
    localStorage.setItem('2048-pro-animation-speed', 'invalid-speed')

    render(
      <AnimationSpeedProvider>
        <TestComponent />
      </AnimationSpeedProvider>
    )

    // Should fall back to default 'normal'
    expect(screen.getByTestId('speed').textContent).toBe('normal')
  })
})
