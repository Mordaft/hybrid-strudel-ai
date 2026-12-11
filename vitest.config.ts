import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    server: {
      deps: {
        inline: ['@strudel/soundfonts', 'sfumato', 'soundfont2'],
      },
    },
  },
});
