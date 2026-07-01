import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    // react-syntax-highlighter 含多语言高亮语法库，单个 chunk 较大
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks: {
          // 将语法高亮库单独拆成一个 chunk，利用浏览器缓存
          highlighter: ['react-syntax-highlighter'],
        },
      },
    },
  },
})
