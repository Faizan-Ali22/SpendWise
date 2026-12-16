/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Served from https://<user>.github.io/SpendWise/ on GitHub Pages
export default defineConfig({
  base: process.env.BASE_PATH ?? '/SpendWise/',
  plugins: [react(), tailwindcss()],
  build: { target: 'es2020', cssMinify: true },
  test: { setupFiles: ['src/test/setup.ts'] },
})
