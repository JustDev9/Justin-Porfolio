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
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './'),
    },
  },
});
