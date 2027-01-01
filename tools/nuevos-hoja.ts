// Hojas de los enemigos nuevos (`src/art/guardianesNuevos.ts`, `bichosNuevos.ts` y `nuevos/`):
// `node tools/textos/esbuild.mjs tools/nuevos-hoja.ts nuevos <carpeta> [cuáles] [aumento]`.
// Una fila por acción; los ataques de más, cada uno con su carga y su golpe en la misma fila. De paso
// dice lo que tarda en dibujarse cada uno, lo que mide y los pasos que se cortan por un borde.
import { mkdirSync, writeFileSync } from 'node:fs';
import { png } from './visor-png';
import { alpha, PixelBuffer } from '../src/art/pixel';
import type { FoeArt, FoeSeq } from '../src/art/foes';
import { BICHOS_NUEVOS } from '../src/art/bichosNuevos';
import { TODOS_NUEVOS } from '../src/art/nuevos';
import { GUARDIANES_NUEVOS } from '../src/art/guardianesNuevos';
import { GUARDIANES_JUEGO } from '../src/art/ataquesGuardianes';

const [dir = '.', cuales, aumento = '2'] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const TODOS: [string, () => FoeArt][] = [
  ...Object.entries(GUARDIANES_NUEVOS),
  ...Object.entries(GUARDIANES_JUEGO),
  ...Object.entries({ ...BICHOS_NUEVOS, ...TODOS_NUEVOS }).flatMap(([n, [f, k]]) =>
    Array.from({ length: k }, (_, i): [string, () => FoeArt] => [i ? n + i : n, () => f(i)]),
  ),
];
/** Por dónde se corta un fotograma (I, D, A), o nada. */
const corte = (b: PixelBuffer): string => {
  const en = (x: number, y: number) => alpha(b.get(x, y)) > 0;
  const lado = (f: (i: number) => boolean, n: number) =>
    Array.from({ length: n }, (_, i) => f(i)).some(Boolean);
  return (
    (lado((y) => en(0, y), b.h) ? 'I' : '') +
    (lado((y) => en(b.w - 1, y), b.h) ? 'D' : '') +
    (lado((x) => en(x, 0), b.w) ? 'A' : '')
  );
};
const ORDEN: FoeSeq[] = ['idle', 'windup', 'strike', 'hurt', 'down'];
for (const [n, hace] of TODOS) {
  if (cuales && !cuales.split(',').includes(n)) continue;
  const t0 = performance.now();
  const a = hace();
  const ms = Math.round(performance.now() - t0);
  const { w, h } = a.poses.idle;
  const filas: PixelBuffer[][] = [
    ...ORDEN.map((s) => [...(a.seq?.[s] ?? [a.poses[s]])].slice(0, s === 'idle' ? 4 : 8)),
    ...(a.ataques ?? []).map((q) => [...q.windup, ...q.strike]),
  ];
  const cortes = filas
    .flatMap((f, j) => f.map((b, i) => `${ORDEN[j] ?? a.ataques![j - 5]!.que}${i}:${corte(b)}`))
    .filter((c) => !c.endsWith(':'));
  const alto =
    h -
    Array.from({ length: h }, (_, y) => y).find((y) =>
      Array.from({ length: w }, (_, x) => x).some((x) => alpha(a.poses.idle.get(x, y)) > 0),
    )!;
  console.log(
    n,
    `${w}×${h}`,
    `alto ${alto}`,
    `${ms} ms`,
    `${filas.flat().length} pasos`,
    cortes.join(' '),
  );
  const cols = Math.max(...filas.map((f) => f.length));
  const out = new PixelBuffer((w + 2) * cols, (h + 2) * filas.length);
  out.rect(0, 0, out.w, out.h, '#8a9482');
  filas.forEach((f, j) => f.forEach((b, i) => out.blit(b, i * (w + 2), j * (h + 2))));
  writeFileSync(`${dir}/${n}.png`, png(out, +aumento));
  const uno = new PixelBuffer(w, h);
  uno.rect(0, 0, w, h, '#8a9482');
  uno.blit(a.poses.idle, 0, 0);
  writeFileSync(`${dir}/${n}-1.png`, png(uno, 7));
}
