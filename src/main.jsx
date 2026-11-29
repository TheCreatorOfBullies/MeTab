import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { AppProvider } from './context/AppContext.jsx';
import { MediaProvider } from './context/MediaContext.jsx';
import './styles/main.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppProvider>
      <MediaProvider>
        <App />
      </MediaProvider>
    </AppProvider>
  </React.StrictMode>,
);

// Service Worker — offline-кэш приложения (только в production-сборке)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
