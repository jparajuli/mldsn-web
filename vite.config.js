import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import markdownPosts from './plugins/markdown-posts.js'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [markdownPosts(), react()],
})
