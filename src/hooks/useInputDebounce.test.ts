import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useInputDebounce, DEBOUNCE_BUFFER_MS } from './useInputDebounce'

describe('useInputDebounce', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('should export DEBOUNCE_BUFFER_MS as 50ms', () => {
    expect(DEBOUNCE_BUFFER_MS).toBe(50)
  })

  it('should allow first input', () => {
    const { result } = renderHook(() => useInputDebounce())
    
    let allowed: boolean = false
    act(() => {
      allowed = result.current.shouldProcessInput()
    })
    
    expect(allowed).toBe(true)
  })

  it('should reject rapid successive inputs within 50ms buffer', () => {
    const { result } = renderHook(() => useInputDebounce())
    
    // First input should be allowed
    let first: boolean = false
    act(() => {
      first = result.current.shouldProcessInput()
    })
    expect(first).toBe(true)

    // Advance time by 20ms (within buffer)
    act(() => {
      vi.advanceTimersByTime(20)
    })

    // Second input should be rejected
    let second: boolean = false
    act(() => {
      second = result.current.shouldProcessInput()
    })
    expect(second).toBe(false)

    // Third rapid input should also be rejected
    act(() => {
      vi.advanceTimersByTime(10)
    })
    let third: boolean = false
    act(() => {
      third = result.current.shouldProcessInput()
    })
    expect(third).toBe(false)
  })

  it('should allow input after buffer period has passed', () => {
    const { result } = renderHook(() => useInputDebounce())
    
    // First input
    act(() => {
      result.current.shouldProcessInput()
    })

    // Advance time past the buffer
    act(() => {
      vi.advanceTimersByTime(51)
    })

    // Second input should be allowed
    let allowed: boolean = false
    act(() => {
      allowed = result.current.shouldProcessInput()
    })
    expect(allowed).toBe(true)
  })

  it('should allow input exactly at buffer boundary', () => {
    const { result } = renderHook(() => useInputDebounce())
    
    // First input
    act(() => {
      result.current.shouldProcessInput()
    })

    // Advance time to exactly the buffer
    act(() => {
      vi.advanceTimersByTime(50)
    })

    // Should be allowed at exactly 50ms
    let allowed: boolean = false
    act(() => {
      allowed = result.current.shouldProcessInput()
    })
    expect(allowed).toBe(true)
  })

  it('should reset debounce timer correctly', () => {
    const { result } = renderHook(() => useInputDebounce())
    
    // First input
    act(() => {
      result.current.shouldProcessInput()
    })

    // Advance time by 20ms (within buffer)
    act(() => {
      vi.advanceTimersByTime(20)
    })

    // Reset the debounce
    act(() => {
      result.current.resetDebounce()
    })

    // Input should now be allowed immediately
    let allowed: boolean = false
    act(() => {
      allowed = result.current.shouldProcessInput()
    })
    expect(allowed).toBe(true)
  })

  it('should handle rapid-fire scenario (5 inputs in quick succession)', () => {
    const { result } = renderHook(() => useInputDebounce())
    
    const results: boolean[] = []
    
    // Simulate 5 rapid inputs with 10ms between each
    for (let i = 0; i < 5; i++) {
      act(() => {
        results.push(result.current.shouldProcessInput())
        vi.advanceTimersByTime(10)
      })
    }

    // Only first input should be allowed
    expect(results[0]).toBe(true)
    expect(results[1]).toBe(false)
    expect(results[2]).toBe(false)
    expect(results[3]).toBe(false)
    expect(results[4]).toBe(false)
  })

  it('should allow multiple inputs with proper spacing', () => {
    const { result } = renderHook(() => useInputDebounce())
    
    const results: boolean[] = []
    
    // Input 1 - allowed
    act(() => {
      results.push(result.current.shouldProcessInput())
    })

    // Wait 60ms, Input 2 - allowed
    act(() => {
      vi.advanceTimersByTime(60)
      results.push(result.current.shouldProcessInput())
    })

    // Wait 60ms, Input 3 - allowed
    act(() => {
      vi.advanceTimersByTime(60)
      results.push(result.current.shouldProcessInput())
    })

    expect(results).toEqual([true, true, true])
  })

  it('should maintain debounce state across multiple calls without timing changes', () => {
    const { result } = renderHook(() => useInputDebounce())
    
    // Multiple immediate calls
    const results: boolean[] = []
    
    act(() => {
      results.push(result.current.shouldProcessInput())
      results.push(result.current.shouldProcessInput())
      results.push(result.current.shouldProcessInput())
    })

    // Only first should be allowed
    expect(results).toEqual([true, false, false])
  })
})
