import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Prevent unhandled background fetch rejections from breaking the UI
window.addEventListener('unhandledrejection', (event) => {
  const reason = event.reason;
  const message = (reason && typeof reason === 'object' && 'message' in reason ? (reason as any).message : String(reason)) || '';
  if (message.includes('Failed to fetch') || message.includes('NetworkError') || message.includes('Load failed')) {
    console.warn('Safely intercepted background fetch failure:', message);
    event.preventDefault();
  }
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
