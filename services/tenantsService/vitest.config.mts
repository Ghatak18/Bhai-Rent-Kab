import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    fileParallelism: false, // every test file shares one database, so run files one at a time
    testTimeout: 15000,
    hookTimeout: 15000,
  },
});
