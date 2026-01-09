/**
 * Audio Manager for 2048 Pro
 * 
 * Provides sound effects using Web Audio API
 * Generates sounds programmatically to avoid external dependencies
 */

export type SoundType = 'merge' | 'slide' | 'victory' | 'gameOver'

/**
 * Audio Manager class
 * Handles all game audio including sound effects
 */
class AudioManager {
  private audioContext: AudioContext | null = null
  private enabled: boolean = false
  private initialized: boolean = false

  /**
   * Initialize the audio context
   * Must be called after user interaction due to browser autoplay policies
   */
  async init(): Promise<void> {
    if (this.initialized) return

    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      this.initialized = true
    } catch (error) {
      console.error('Failed to initialize AudioContext:', error)
    }
  }

  /**
   * Enable or disable sound effects
   */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled
    // Save preference to localStorage
    try {
      localStorage.setItem('2048-pro-sound-enabled', String(enabled))
    } catch (error) {
      console.error('Failed to save sound preference:', error)
    }
  }

  /**
   * Check if sound is enabled
   */
  isEnabled(): boolean {
    return this.enabled
  }

  /**
   * Load sound preference from localStorage
   */
  loadPreference(): void {
    try {
      const saved = localStorage.getItem('2048-pro-sound-enabled')
      // Default to OFF to respect mobile users
      this.enabled = saved === 'true'
    } catch (error) {
      console.error('Failed to load sound preference:', error)
      this.enabled = false
    }
  }

  /**
   * Play a sound effect
   */
  async play(soundType: SoundType): Promise<void> {
    if (!this.enabled) return

    // Initialize on first play (requires user interaction)
    if (!this.initialized) {
      await this.init()
    }

    if (!this.audioContext) return

    // Resume context if suspended (browser autoplay policy)
    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume()
    }

    try {
      switch (soundType) {
        case 'merge':
          this.playMergeSound()
          break
        case 'slide':
          this.playSlideSound()
          break
        case 'victory':
          this.playVictorySound()
          break
        case 'gameOver':
          this.playGameOverSound()
          break
      }
    } catch (error) {
      console.error('Failed to play sound:', error)
    }
  }

  /**
   * Generate and play a "pop" sound for tile merge
   */
  private playMergeSound(): void {
    if (!this.audioContext) return

    const ctx = this.audioContext
    const now = ctx.currentTime

    // Create oscillator for the pop sound
    const oscillator = ctx.createOscillator()
    const gainNode = ctx.createGain()

    oscillator.connect(gainNode)
    gainNode.connect(ctx.destination)

    // Pop sound: quick high-pitched tone that decays
    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(600, now)
    oscillator.frequency.exponentialRampToValueAtTime(400, now + 0.1)

    // Quick attack, fast decay
    gainNode.gain.setValueAtTime(0.3, now)
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.15)

    oscillator.start(now)
    oscillator.stop(now + 0.15)
  }

  /**
   * Generate and play a "swoosh" sound for tile slide
   */
  private playSlideSound(): void {
    if (!this.audioContext) return

    const ctx = this.audioContext
    const now = ctx.currentTime

    // Create noise for swoosh effect
    const bufferSize = ctx.sampleRate * 0.1 // 100ms buffer
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)

    // Generate filtered noise
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize) // Fading noise
    }

    const noiseSource = ctx.createBufferSource()
    noiseSource.buffer = buffer

    // Low-pass filter for smoother swoosh
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(2000, now)
    filter.frequency.exponentialRampToValueAtTime(500, now + 0.1)

    const gainNode = ctx.createGain()
    gainNode.gain.setValueAtTime(0.15, now)
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1)

    noiseSource.connect(filter)
    filter.connect(gainNode)
    gainNode.connect(ctx.destination)

    noiseSource.start(now)
    noiseSource.stop(now + 0.1)
  }

  /**
   * Generate and play a victory fanfare
   */
  private playVictorySound(): void {
    if (!this.audioContext) return

    const ctx = this.audioContext
    const now = ctx.currentTime

    // Play a simple ascending arpeggio
    const notes = [523.25, 659.25, 783.99, 1046.50] // C5, E5, G5, C6
    const duration = 0.15

    notes.forEach((freq, index) => {
      const oscillator = ctx.createOscillator()
      const gainNode = ctx.createGain()

      oscillator.connect(gainNode)
      gainNode.connect(ctx.destination)

      oscillator.type = 'triangle'
      oscillator.frequency.value = freq

      const startTime = now + (index * duration)
      const endTime = startTime + duration * 1.5

      gainNode.gain.setValueAtTime(0, startTime)
      gainNode.gain.linearRampToValueAtTime(0.2, startTime + 0.02)
      gainNode.gain.setValueAtTime(0.2, endTime - 0.1)
      gainNode.gain.exponentialRampToValueAtTime(0.01, endTime)

      oscillator.start(startTime)
      oscillator.stop(endTime)
    })
  }

  /**
   * Generate and play a game over sound
   */
  private playGameOverSound(): void {
    if (!this.audioContext) return

    const ctx = this.audioContext
    const now = ctx.currentTime

    // Play a descending tone
    const oscillator = ctx.createOscillator()
    const gainNode = ctx.createGain()

    oscillator.connect(gainNode)
    gainNode.connect(ctx.destination)

    oscillator.type = 'sawtooth'
    oscillator.frequency.setValueAtTime(400, now)
    oscillator.frequency.exponentialRampToValueAtTime(100, now + 0.5)

    gainNode.gain.setValueAtTime(0.15, now)
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.5)

    oscillator.start(now)
    oscillator.stop(now + 0.5)
  }

  /**
   * Cleanup audio context
   */
  dispose(): void {
    if (this.audioContext) {
      this.audioContext.close()
      this.audioContext = null
      this.initialized = false
    }
  }
}

// Singleton instance
export const audioManager = new AudioManager()

// Initialize preference on load
if (typeof window !== 'undefined') {
  audioManager.loadPreference()
}

export default audioManager
