import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { MiniTimerWindow } from './components/layout/MiniTimerWindow.tsx';

const isMiniWindow =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('window') === 'mini';

createRoot(document.getElementById('root')!).render(
  <StrictMode>{isMiniWindow ? <MiniTimerWindow /> : <App />}</StrictMode>
);
