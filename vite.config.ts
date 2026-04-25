import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  // Development server serves UI from src/ui
  root: './src/ui',
  
  // Library mode configuration for multi-entry points
  build: {
    lib: {
      entry: {
        'notes-core': resolve(__dirname, 'src/lib/notes-core/index.ts'),
        'notes-search': resolve(__dirname, 'src/lib/notes-search/index.ts'),
        'notes-ai-summary': resolve(__dirname, 'src/lib/notes-ai-summary/index.ts'),
      },
      formats: ['es', 'cjs'],
    },
    rollupOptions: {
      external: ['better-sqlite3', 'openai'],
    },
    target: 'es2022',
    minify: 'terser',
    sourcemap: true,
  },
  
  // Test configuration with Vitest
  test: {
    globals: true,
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      exclude: [
        'node_modules/',
        'tests/',
        '**/*.test.ts',
        '**/*.spec.ts',
        'vite.config.ts',
        '.specify/',
        'specs/',
        'dist/',
      ],
      statements: 80,
      branches: 80,
      functions: 80,
      lines: 80,
    },
    include: ['tests/**/*.test.ts'],
    testTimeout: 10000,
    hookTimeout: 10000,
  },
  
  // Server configuration
  server: {
    port: 3000,
    strictPort: true,
    open: true,
  },
  
  resolve: {
    alias: {
      '@lib': resolve(__dirname, 'src/lib'),
      '@db': resolve(__dirname, 'src/db'),
      '@api': resolve(__dirname, 'src/api'),
    },
  },
});
