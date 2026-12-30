// La copia de rodaje: el mismo juego con los retoques de parches.mjs. Va a OBRA/dist; el repo no se toca.
import { build, loadConfigFromFile } from 'vite';
import { JUEGO, obra } from '../rutas.mjs';
import { PARCHES } from './parches.mjs';

const { config } = await loadConfigFromFile(
  { command: 'build', mode: 'production' },
  JUEGO + '/vite.config.ts',
);
const retoques = {
  name: 'rodaje',
  enforce: 'pre',
  transform(code, id) {
    const k = Object.keys(PARCHES).find((p) => id === JUEGO + p);
    return k ? PARCHES[k](code, k) : null;
  },
};
await build({
  ...config,
  configFile: false,
  root: JUEGO,
  logLevel: 'error',
  plugins: [retoques, ...(config.plugins ?? [])],
  build: {
    ...config.build,
    outDir: obra('dist'),
    emptyOutDir: true,
    sourcemap: false,
    minify: false,
  },
});
console.log('Copia de rodaje lista en', obra('dist'));
