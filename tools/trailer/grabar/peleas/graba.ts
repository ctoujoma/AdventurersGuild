// Graba el trozo de una pelea por capas (de atrás adelante, una debajo de otra) a FFV1 con alfa.
// Lo llama peleas.mjs: <salida.mkv> <pelea de specs.ts> <W> <H> <claves «fotograma:segundo,…»> [semilla]
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { Camara, encuadre, juega, type Spec } from './pelea';
import { SPECS } from './specs';
const GRUPO: Record<string, number> = {
  cielo: 0,
  lejos: 1,
  sierra: 1,
  medio: 2,
  cerca: 2,
  suelo: 3,
  gente: 4,
  delante: 5,
  aire: 5,
};
const N = 6;
const [salida, name, ws, hs, claves, seed] = process.argv.slice(2);
const W = Number(ws),
  H = Number(hs);
const K = claves!.split(',').map((x) => x.split(':').map(Number) as [number, number]);
const at = (f: number) => {
  for (let i = 1; i < K.length; i++)
    if (f <= K[i]![0]) {
      const [a, x] = K[i - 1]!,
        [b, y] = K[i]!;
      return x + ((y - x) * (f - a)) / (b - a);
    }
  return K.at(-1)![1];
};
const sp = { ...(SPECS[name!] as Spec), ...(seed ? { seed } : {}) };
const j = juega(sp);
const cam = new Camara(j, encuadre(W, H, 0.5, 0.66));
const n = K.at(-1)![0] + 1;
const ff = spawn(
  'ffmpeg',
  [
    '-y',
    '-loglevel',
    'error',
    '-f',
    'rawvideo',
    '-pix_fmt',
    'rgba',
    '-s',
    `${W}x${H * N}`,
    '-r',
    '60',
    '-i',
    '-',
    '-c:v',
    'ffv1',
    '-level',
    '3',
    '-g',
    '1',
    '-slices',
    '4',
    '-pix_fmt',
    'bgra',
    salida!,
  ],
  { stdio: ['pipe', 'inherit', 'inherit'] },
);
const antes = new Uint32Array(W * H),
  capas = Array.from({ length: N }, () => new Uint32Array(W * H));
let primero = true;
/** Lo que los retoques de rodaje (parches.mjs) dejan a mano al pintar. */
const G = globalThis as unknown as {
  window?: unknown;
  __temblor?: number;
  __corte?: (capa: string, b: { data: Uint32Array }) => void;
};
G.window ??= globalThis;
G.__corte = (nm, b) => {
  const c = capas[GRUPO[nm]!]!,
    d = b.data;
  if (primero) {
    c.set(d);
    for (let i = 0; i < c.length; i++) c[i] = c[i]! | 0xff000000;
    primero = false;
  } else for (let i = 0; i < d.length; i++) if (d[i] !== antes[i]) c[i] = d[i]! | 0xff000000;
  antes.set(d);
};
const tiembla: number[] = [];
// (Un par de segundos antes, para que nubes, lluvia y efectos lleguen como en el juego.)
for (let t = K[0]![1] - 1.5; t < K[0]![1]; t += 0.05) {
  cam.cuadro(t, t + 60);
}
let last = K[0]![1];
for (let f = 0; f < n; f++) {
  const t = at(f);
  for (let u = last + 0.034; u < t; u += 0.034) cam.cuadro(u, u + 60);
  for (const c of capas) c.fill(0);
  primero = true;
  G.__temblor = 0;
  cam.cuadro(t, Math.max(t, last) + 60 + f * 1e-4);
  last = t;
  tiembla.push(G.__temblor ?? 0);
  const o = Buffer.allocUnsafe(W * H * N * 4);
  capas.forEach((c, i) => Buffer.from(c.buffer, c.byteOffset, c.byteLength).copy(o, i * W * H * 4));
  if (!ff.stdin.write(o)) await once(ff.stdin, 'drain');
}
ff.stdin.end();
await once(ff, 'close');
console.log(
  JSON.stringify({
    salida,
    n,
    T: j.T,
    won: j.won,
    eventos: j.eventos
      .filter((e) => e.t >= K[0]![1] - 0.5 && e.t <= K.at(-1)![1] + 0.5)
      .map((e) => [e.t, e.s.split(' ').slice(0, 3).join(' ')]),
  }),
);
