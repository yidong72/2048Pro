/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // 2048 Game Custom Theme Colors using CSS variables
        game: {
          bg: 'var(--color-game-bg)',
          board: 'var(--color-game-board)',
          cell: 'var(--color-game-cell)',
        },
        tile: {
          2: 'var(--color-tile-2)',
          4: 'var(--color-tile-4)',
          8: 'var(--color-tile-8)',
          16: 'var(--color-tile-16)',
          32: 'var(--color-tile-32)',
          64: 'var(--color-tile-64)',
          128: 'var(--color-tile-128)',
          256: 'var(--color-tile-256)',
          512: 'var(--color-tile-512)',
          1024: 'var(--color-tile-1024)',
          2048: 'var(--color-tile-2048)',
          super: 'var(--color-tile-super)',
        },
        text: {
          dark: 'var(--color-text-dark)',
          light: 'var(--color-text-light)',
        }
      },
      fontFamily: {
        sans: ['Clear Sans', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
      animation: {
        'pop-in': 'pop-in var(--animation-duration, 150ms) ease-out',
        'merge': 'merge var(--animation-duration, 150ms) ease-out',
        'slide': 'slide var(--animation-duration, 150ms) ease-in-out',
      },
      keyframes: {
        'pop-in': {
          '0%': { transform: 'scale(0)', opacity: '0' },
          '50%': { transform: 'scale(1.2)' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        'merge': {
          '0%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.2)' },
          '100%': { transform: 'scale(1)' },
        },
        'slide': {
          '0%': { transform: 'translate(var(--slide-x, 0), var(--slide-y, 0))' },
          '100%': { transform: 'translate(0, 0)' },
        },
      },
    },
  },
  plugins: [],
}
