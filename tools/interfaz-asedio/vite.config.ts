/**
 * La maqueta de «asaltar una base»: el juego de verdad con una base de prueba y los bandidos en sus salas.
 * Un solo HTML: `npx vite build -c tools/interfaz-asedio/vite.config.ts`; las capturas,
 * `node tools/interfaz-asedio/fotos.mjs <carpeta>`.
 */
import { resolve } from 'node:path';
import { mergeConfig } from 'vite';
import type { Plugin } from 'vite';
import duelo from '../../vite.duelo.config';

const abierta: Plugin = {
  name: 'maqueta-asedio-abierta',
  enforce: 'pre',
  load: (id) =>
    /\/assets\/(novedades\/.*\.jpg|splash\.webp)/.test(id)
      ? "export default 'data:image/gif;base64,R0lGODlhAQABAAAAACw='"
      : undefined,
  transform(code, id) {
    // De aquí no sale nada.
    if (/platform\/telemetry\.ts$/.test(id)) return code.replace(/https:[^']*/, 'data:,');
    // Una base no tiene Palomar.
    if (/ui\/view\.ts$/.test(id))
      return code.replace('palomar: isBeta() ? palomarScene(s) : undefined', 'palomar: undefined');
    if (!/ui\/(App|SceneView)\.tsx$/.test(id)) return undefined;
    return code
      .replace('const fight = newAssault(', 'const fight = (window as any).__monta(')
      .replace(
        'bandaDe(copia.raid?.band ?? nuevaBanda(copia, rng))',
        '(window as any).__banda ?? 0',
      )
      .replace('fuerzaPosible(copia),', '(window as any).__fuerza ?? 36,')
      .replaceAll('location.hash', "('#debug' as string)")
      .replace('get: () => gameRef.current,', 'get: () => gameRef.current, asalto: pruebaAsalto,');
  },
};

export default mergeConfig(duelo, {
  root: import.meta.dirname,
  plugins: [abierta],
  build: { outDir: resolve(import.meta.dirname, '../../dist/interfaz-asedio') },
});
