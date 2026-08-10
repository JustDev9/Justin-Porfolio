import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  // @ts-expect-error -- oxc.tsconfig works at runtime in Vite 8 but types not yet updated
  oxc: {
    tsconfig: {
      configFile: './tsconfig.vitest.json',
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    watch: false,
    passWithNoTests: false,
    dangerouslyIgnoreUnhandledErrors: false,
    exclude: ['**/node_modules/**', '**/tests/browser/**'],
    reporters: ['default', 'json', 'junit'],
    outputFile: {
      json: './test-results/vitest/results.json',
      junit: './test-results/vitest/results.xml',
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './'),
    },
  },
});
