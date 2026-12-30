import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['{engine,web,server}/src/**/*.test.ts', 'scripts/**/*.test.ts'],
  },
});
