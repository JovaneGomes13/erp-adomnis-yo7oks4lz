/* Main entry point for the application - renders the root React component */
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './main.css'

// @skip-protected: Do not remove. Required for React rendering.
createRoot(document.getElementById('root')!).render(<App />)

// Self-tests rodam DENTRO do bundle apenas com VITE_SELFTEST=1 — em produção
// este import é eliminado (tree-shaking não basta: a condição é estática).
if (import.meta.env.VITE_SELFTEST === '1') {
  import('./services/daily-balances.selftest')
}
