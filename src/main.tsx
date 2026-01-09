import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { store } from './store'
import App from './App'
import './index.css'
import { registerServiceWorker } from './utils/serviceWorker'

// Register service worker for offline capability
if (import.meta.env.PROD) {
  // Only register in production
  registerServiceWorker().catch((error) => {
    console.warn('Service worker registration failed:', error)
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
)
