import { defineConfig, normalizePath } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

// Vite injects the config directory when bundling this file.
declare const __dirname: string

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  resolve: {
    alias: { '@': normalizePath(__dirname + '/src') },
    dedupe: ['@tauri-apps/api'],
  },
  server: {
    warmup: {
      clientFiles: [
        './src/main.ts',
        './src/workspace.ts',
        './src/styles/index.css',
        './src/views/workspace/WorkspaceView.vue',
        './src/features/editor/components/EditorPanel.vue',
      ],
    },
    port: 1420,
    strictPort: true,
    watch: { ignored: ['**/src-tauri/**'] },
  },
  build: {
    target: ['chrome112', 'safari16.4'],
    rollupOptions: { input: ['index.html', 'tray.html'] },
  },
})
