import { defineConfig } from 'vite';

// base './' để thư mục dist chạy được ở bất kỳ đường dẫn nào trên máy chủ.
export default defineConfig({
  base: './',
  optimizeDeps: { entries: ['index.html'] }, // không quét các thư mục khác trong dự án
  build: { chunkSizeWarningLimit: 900 },
  test: { include: ['tests/**/*.test.js'], testTimeout: 60000 },
});
