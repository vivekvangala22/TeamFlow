import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true
      }
    }
  },
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-router-dom',
      'react-hot-toast',
      'react-beautiful-dnd',
      'zustand',
      'axios',
      'react-hook-form',
      '@hookform/resolvers',
      'zod',
      'react-query',
      'date-fns',
      'recharts',
      'lucide-react',
      'react-markdown',
      'clsx',
      'tailwind-merge',
      '@supabase/supabase-js'
    ]
  },
  build: {
    outDir: 'dist',
    sourcemap: true
  }
})
