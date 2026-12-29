/**
 * El build de la página del duelo en directo (`src/duelo/`): un solo HTML con todo dentro, en
 * `dist/duelo/index.html`. Va aparte del juego para no partir su JS en trozos
 * (`tools/build-artifact.py` lo quiere entero) y para poder mandarlo suelto a un amigo.
 */
import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { textosVite } from './tools/textos/cargar.mjs';
import { version } from './vite.config';

/** Mete el JS y el CSS dentro del HTML. */
function unSolo(): Plugin {
  return {
    name: 'duelo-un-solo-html',
    enforce: 'post',
    generateBundle(_, bundle) {
      const html = bundle['index.html'];
      if (html?.type !== 'asset') return;
      let s = String(html.source);
      for (const [f, x] of Object.entries(bundle)) {
        if (x === html) continue;
        if (x.type === 'chunk') {
          const js = x.code.replaceAll('</script', '<\\/script');
          s = s.replace(/<script type="module"[^>]*src="[^"]*"[^>]*><\/script>/, '');
          s = s.replace('</body>', () => `<script type="module">${js}</script>\n</body>`);
        } else if (f.endsWith('.css'))
          s = s.replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${String(x.source)}</style>`);
        delete bundle[f];
      }
      html.source = s;
    },
  };
}

export default defineConfig({
  root: resolve(import.meta.dirname, 'src/duelo'),
  base: './',
  publicDir: false,
  plugins: [preact(), textosVite(), unSolo()],
  define: { __VERSION__: JSON.stringify(version()) },
  build: {
    outDir: resolve(import.meta.dirname, 'dist/duelo'),
    emptyOutDir: true,
    // Letras e imágenes, dentro.
    assetsInlineLimit: 100_000_000,
    modulePreload: false,
    cssCodeSplit: false,
    chunkSizeWarningLimit: 3000,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
