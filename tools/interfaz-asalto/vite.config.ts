/**
 * La maqueta «Los asaltos, en la escena»: el juego de verdad, con una taberna de prueba y un asalto
 * en marcha, y otras maneras de mandarlo encima. Un solo HTML:
 * `npx vite build -c tools/interfaz-asalto/vite.config.ts`.
 */
import { resolve } from 'node:path';
import { mergeConfig } from 'vite';
import type { Plugin } from 'vite';
import duelo from '../../vite.duelo.config';

/** El juego se deja leer desde fuera (`__game`, `__scene`) solo con `#debug`: aquí, siempre. */
const abierta: Plugin = {
  name: 'maqueta-asalto-abierta',
  enforce: 'pre',
  // Las imágenes de los avisos y la portada no salen aquí: fuera, que pesan más que el juego.
  load: (id) =>
    /\/assets\/(novedades\/.*\.jpg|splash\.webp)/.test(id)
      ? "export default 'data:image/gif;base64,R0lGODlhAQABAAAAACw='"
      : undefined,
  transform(code, id) {
    // De aquí no sale nada.
    if (/platform\/telemetry\.ts$/.test(id)) return code.replace(/https:[^']*/, 'data:,');
    if (!/ui\/(App|SceneView)\.tsx$/.test(id)) return undefined;
    return (
      code
        // Una banda más numerosa, para que dé tiempo a probarlo.
        .replace('fuerzaPosible(copia),', 'fuerzaPosible(copia) * 1.7,')
        .replaceAll('location.hash', "('#debug' as string)")
        .replace('get: () => gameRef.current,', 'get: () => gameRef.current, asalto: pruebaAsalto,')
    );
  },
};

export default mergeConfig(duelo, {
  root: import.meta.dirname,
  plugins: [abierta],
  build: { outDir: resolve(import.meta.dirname, '../../dist/interfaz-asalto') },
});
