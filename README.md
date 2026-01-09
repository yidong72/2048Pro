# 2048 Pro

A modern, feature-rich version of the classic 2048 puzzle game built with React, TypeScript, and Tailwind CSS.

![2048 Pro](./public/icons/icon-512x512.svg)

## Features

- 🎮 **Classic 2048 Gameplay** - Slide tiles to merge and reach 2048!
- 🏆 **Multiple Game Modes** - Classic, Time Rush (60s countdown), and Survival (auto-spawn)
- 📐 **Grid Size Variants** - Choose 3x3 (Easy), 4x4 (Classic), or 5x5 (Hard)
- 🎨 **Theme System** - Classic, Dark Mode, and High Contrast themes
- 💾 **Save & Sync** - Local storage persistence + Firebase cloud sync
- 📱 **PWA Ready** - Install on mobile, works offline
- ⌨️ **Multiple Controls** - Arrow keys, WASD, or touch swipe
- ↩️ **Undo System** - 3 undos per game session
- 🏅 **Leaderboards** - Global rankings (Daily, Weekly, All-Time)
- 📊 **Personal Stats** - Track games played, win rate, averages
- ♿ **Accessible** - Screen reader support, reduced motion, keyboard navigation
- 🔊 **Sound Effects** - Optional audio feedback for moves and merges

## Installation

### Prerequisites

- Node.js 18+ or 20+ (LTS recommended)
- npm 9+ or yarn 1.22+

### Quick Start

```bash
# Clone the repository
git clone <repository-url>
cd 2048-pro

# Install dependencies
npm install

# Start development server
npm run dev
```

The app will be available at `http://localhost:5173`

### Firebase Setup (Optional - for cloud features)

1. Create a Firebase project at [Firebase Console](https://console.firebase.google.com)
2. Enable Authentication (Google and GitHub providers)
3. Create a Firestore database
4. Copy `env.example` to `.env.local` and fill in your Firebase credentials:

```bash
cp env.example .env.local
```

Then edit `.env.local` with your Firebase project settings.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server with hot reload |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |
| `npm run test` | Run tests in watch mode |
| `npm run test:coverage` | Run tests with coverage report |
| `npm run lint` | Run ESLint |

## Project Structure

```
2048-pro/
├── public/
│   ├── icons/           # PWA icons
│   ├── manifest.json    # PWA manifest
│   └── sw.js           # Service worker for offline
├── src/
│   ├── components/      # React components
│   ├── contexts/        # React context providers
│   ├── firebase/        # Firebase configuration
│   ├── hooks/           # Custom React hooks
│   ├── store/           # Redux store & slices
│   ├── utils/           # Utility functions
│   ├── App.tsx          # Main app component
│   └── main.tsx         # Entry point
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

## How to Play

1. Use **Arrow keys**, **WASD**, or **swipe** to move tiles
2. Tiles with the same number **merge** when they collide
3. Each merge adds to your score
4. Reach **2048** to win!
5. Keep playing in **Endless Mode** to reach higher tiles

## Game Modes

### Classic Mode
Standard 2048 rules - take your time and strategize.

### Time Rush Mode
- Start with 60 seconds
- Each tile merge adds 1 second
- Game ends when timer reaches 0

### Survival Mode
- New tiles spawn automatically every 5 seconds
- Game ends when the board fills up
- Visual indicator shows next spawn timing

## Technologies Used

- **React 18** - UI framework
- **TypeScript** - Type safety
- **Redux Toolkit** - State management
- **Tailwind CSS** - Styling
- **Vite** - Build tool
- **Vitest** - Testing
- **Firebase** - Auth, Firestore, cloud sync

## Testing

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Run specific test file
npm test -- gameSlice.test.ts
```

## Accessibility

- Full keyboard navigation support
- ARIA labels and live regions for screen readers
- High contrast theme option
- Respects `prefers-reduced-motion` system setting

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT License - see LICENSE file for details.

---

Made with ❤️ using React, TypeScript, and Tailwind CSS
Made by [Sprinty](https://github.com/yidong72/sprinty)
