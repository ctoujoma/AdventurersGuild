/**
 * La maqueta «Los ojos en la pelea»: la pelea de verdad del juego con otras maneras de mandarla
 * encima. Un solo HTML: `npx vite build -c tools/interfaz-pelea/vite.config.ts`.
 */
import { resolve } from 'node:path';
import { mergeConfig } from 'vite';
import type { Plugin } from 'vite';
import duelo from '../../vite.duelo.config';

/** La pelea se deja leer desde fuera (`__combat`, `__escena`) solo con `#debug`: aquí, siempre. */
const abierta: Plugin = {
  name: 'maqueta-pelea-abierta',
  enforce: 'pre',
  transform: (code, id) =>
    id.endsWith('ui/BossFight.tsx')
      ? code.replace("location.hash === '#debug'", 'true as boolean')
      : undefined,
};

export default mergeConfig(duelo, {
  root: import.meta.dirname,
  plugins: [abierta],
  build: { outDir: resolve(import.meta.dirname, '../../dist/interfaz-pelea') },
});
