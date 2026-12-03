import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(() => {
  return {
    build: {
      outDir: 'build',
      rolldownOptions: {
        output: {
          manualChunks: id => {
            if (id.includes('node_modules/maplibre-gl')) return 'maplibre-gl'
            if (
              id.includes('node_modules/react/') ||
              id.includes('node_modules/react-dom/') ||
              id.includes('node_modules/react-router')
            ) {
              return 'react-vendor'
            }
            if (
              id.includes('node_modules/@mui/') ||
              id.includes('node_modules/@emotion/')
            ) {
              return 'mui-vendor'
            }
          }
        }
      }
    },
    plugins: [react()],
    assetsInclude: ['**/*.md']
  }
})
