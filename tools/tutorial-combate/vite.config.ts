/**
 * La maqueta del tutorial del combate (29 dic; `docs/encargos/tutorial-combate.md`): la pelea de verdad del
 * juego con las notas de Fausto, y la guía para releer. Un solo HTML:
 * `npx vite build -c tools/tutorial-combate/vite.config.ts`.
 */
import { resolve } from 'node:path';
import { mergeConfig } from 'vite';
import type { Plugin } from 'vite';
import duelo from '../../vite.duelo.config';

/** La pelea se deja leer desde fuera (`__combat`, `__impact`) solo con `#debug`: aquí, siempre. */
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
  build: { outDir: resolve(import.meta.dirname, '../../dist/tutorial-combate') },
});
