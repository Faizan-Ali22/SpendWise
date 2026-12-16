/// <reference types="vitest/config" />
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/** every file in public/, as paths relative to the site root */
function publicFiles(dir = 'public'): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name)
    return statSync(p).isDirectory() ? publicFiles(p) : [relative('public', p).split('\\').join('/')]
  })
}

/** writes dist/sw.js from sw/sw.js with the list of built files to keep for offline use */
function serviceWorker(): Plugin {
  return {
    name: 'spendwise-service-worker',
    apply: 'build',
    generateBundle(_options, bundle) {
      const built = Object.keys(bundle).filter((f) => !f.endsWith('.map') && f !== 'index.html')
      const files = ['index.html', ...publicFiles(), ...built].sort()
      const version = createHash('sha256').update(files.join('\n')).digest('hex').slice(0, 12)
      const source = readFileSync('sw/sw.js', 'utf8').replace("'__VERSION__'", JSON.stringify(version)).replace('__PRECACHE__', JSON.stringify(files))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    },
  }
}

// Served from https://<user>.github.io/SpendWise/ on GitHub Pages
export default defineConfig({
  base: process.env.BASE_PATH ?? '/SpendWise/',
  plugins: [react(), tailwindcss(), serviceWorker()],
  build: { target: 'es2020', cssMinify: true },
  test: { setupFiles: ['src/test/setup.ts'] },
})
