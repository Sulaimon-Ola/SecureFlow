import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    include: ['apps/**/test/*.test.{js,jsx}'],
    coverage: {
      include: ['apps/{api,web}/src/**/*.{js,jsx}', 'apps/api/{server,migrate}.js'],
      reporter: ['text', 'html', 'json-summary'],
      thresholds: {
        'apps/api/**': { lines: 80, statements: 80, functions: 80, branches: 75 },
        'apps/web/src/**': { lines: 80, statements: 80, functions: 80, branches: 75 }
      }
    }
  }
})
