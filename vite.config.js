import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Относительные пути — сборку можно скачать как файлы и открыть
  // с любого статического хоста (или локально на телефоне)
  base: './',
  server: {
    // Нужно для live-превью и для доступа с других устройств в локальной сети
    host: '0.0.0.0',
    // Разрешаем доступ по проксируемому хосту Arena (превью-браузер)
    allowedHosts: ['.e2b.app'],
  },
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 1200,
  },
});
