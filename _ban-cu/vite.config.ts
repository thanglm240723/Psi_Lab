import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
/** `vite build --mode single`: one index.html with styles, images and fonts inside, plus the lazily loaded Rapier chunk. */
const single = { name: 'single', enforce: 'post' as const, generateBundle(_: any, b: any) {
  const html = b['index.html'], js: any = Object.values(b).find((f: any) => f.isEntry), css: any = Object.values(b).find((f: any) => f.fileName.endsWith('.css'));
  html.source = String(html.source).replace(/<script type="module"[^>]*><\/script>/, '').replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${String(css.source).replace(/,\s*url\(["']?data:font\/(woff|ttf);[^)]*\)\s*format\([^)]*\)/g, '')}</style>`).replace('</body>', () => `<script type="module">${js.code.replace(/__VITE_PRELOAD__\w*/g, '[]').replace(/<\/script/g, '<\\/script')}</script></body>`);
  for (const k of [js.fileName, css.fileName]) delete b[k];
} };
export default defineConfig(({ mode }) => ({
  base: './', plugins: [react(), tailwind(), { name: 'woff2-only', generateBundle(_, b) { for (const k in b) if (/\.(woff|ttf)$/.test(k)) delete b[k]; } }, ...(mode === 'single' ? [single] : [])], worker: { format: 'es' },
  build: { target: 'es2022', chunkSizeWarningLimit: 4000, modulePreload: { polyfill: false }, ...(mode === 'single' ? { outDir: 'dist-single', assetsInlineLimit: 1e8, rollupOptions: { output: { entryFileNames: '[name].js', chunkFileNames: '[name].js' } } } : {}) },
  test: { include: ['tests/**/*.test.ts'], testTimeout: 120000 },
}));
