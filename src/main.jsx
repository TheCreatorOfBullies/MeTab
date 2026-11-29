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
