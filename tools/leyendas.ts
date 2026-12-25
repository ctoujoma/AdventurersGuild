/**
 * Los efectos de las armas legendarias (`src/world/visor/vfx-leyendas.ts`), en el visor
 * de verdad: un golpe normal y un crítico contra un saqueador. Saca los fotogramas en PNG por arma.
 * Los pone el juego (`gente.ts`): aquí solo se monta la escena.
 *
 *   node tools/textos/esbuild.mjs tools/leyendas.ts leyendas <carpeta> [dia|noche] [legendaria|modelo|hoy|todas]
 *   … hoja    una tira de momentos por arma (para mirarlas de una vez)
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { png } from './visor-png';
import { saqueadorArt } from '../src/art/expFoes';
import { PixelBuffer } from '../src/art/pixel';
import { ARMAS } from '../src/core/armas';
import type { ClassId } from '../src/core/party';
import { setBeta } from '../src/core/motor/beta';
import {
  HILOS,
  LEYENDAS,
  LEYENDA_IDS,
  type ArmaReal,
  type HiloId,
  type LeyendaId,
} from '../src/data/hilos';
import { MOVIL } from '../src/world/visor/encuadre';
import { Visor } from '../src/world/visor/escena';
import type { MarchNow } from '../src/world/visor/marcha';
import type { Script } from '../src/world/visor/replay';

setBeta(true);
const [dir = 'leyendas', hora = 'dia', cual = 'todas', modo = ''] = process.argv.slice(2);
export const FPS = Number(process.env.FPS ?? 15);
/** Cuándo pega (s): el normal y el crítico; y lo que dura la vuelta. */
const PEGA = [0.7, 2.2];
const T = 3.6;
const QUIEN: Record<ArmaReal, [ClassId, string, 'm' | 'f']> = {
  espada: ['guerrero', 'violante-7', 'f'],
  punal: ['picaro', 'toda-3', 'f'],
  hacha: ['guerrero', 'odo-11', 'm'],
  maza: ['clerigo', 'violante-7', 'f'],
  arco: ['explorador', 'toda-3', 'f'],
  baculo: ['mago', 'odo-11', 'm'],
  varita: ['mago', 'violante-7', 'f'],
};
/** Pega el último del grupo; quien va delante (con las armas de lejos), quieto. */
const guion = (n: number): Script => ({
  T,
  won: true,
  heroes: Array.from({ length: n }, (_, h) => ({
    acts:
      h < n - 1
        ? []
        : PEGA.map((at, i) => ({
            at,
            kind: 'golpe' as const,
            blows: [{ to: 0, amount: i ? 34 : 19, crit: !!i }],
          })),
    taken: [],
    downAt: Infinity,
  })),
  foes: [
    {
      acts: [],
      taken: PEGA.map((at, i) => ({ at, from: n - 1, amount: i ? 34 : 19, crit: !!i })),
      downAt: Infinity,
    },
  ],
});
interface Dentro {
  scriptOf(): Script;
}

/** Los fotogramas de un arma; sin `id`, como pega hoy. */
function fotogramas(arma: ArmaReal, id?: LeyendaId): PixelBuffer[] {
  const [cls, seed, sex] = QUIEN[arma];
  const m: MarchNow = {
    seed: 'leyendas',
    terrain: 'bosque',
    heading: 'bosque',
    crew: [
      ...(ARMAS[arma].lejos
        ? [
            {
              id: 'z',
              name: 'Z',
              seed: 'telmo-2',
              cls: 'guerrero' as const,
              sex: 'm' as const,
              fate: 'ok' as const,
            },
          ]
        : []),
      {
        id: 'a',
        name: 'A',
        seed,
        cls,
        sex,
        fate: 'ok',
        arma,
        ...(id ? { leyenda: id } : {}),
        ...(cual in HILOS ? { hilo: cual as HiloId, rareza: 1 as const } : {}),
      },
    ],
    mode: 'fight',
    night: hora === 'noche',
    home: false,
    foe: 'grande',
    wild: 0.5,
    hour: hora === 'noche' ? 23 : 11,
    weather: 'claro',
    day: 2,
    pace: 1,
    foes: [saqueadorArt()],
  };
  const v = new Visor(MOVIL);
  const g = (v as unknown as { gente: Dentro }).gente;
  g.scriptOf = () => guion(m.crew.length);
  v.frame(m, 0);
  return Array.from({ length: Math.round(T * FPS) }, (_, k) => {
    const b = v.frame(m, k / FPS);
    return recorta(b, 20, 40, 120, 80);
  });
}
function recorta(b: PixelBuffer, x0: number, y0: number, w: number, h: number): PixelBuffer {
  const o = new PixelBuffer(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) o.set(x, y, b.get(x0 + x, y0 + y));
  return o;
}

const pide: [string, ArmaReal, LeyendaId?][] = [
  ...(cual === 'todas' || cual === 'hoy'
    ? (Object.keys(QUIEN) as ArmaReal[]).map((a): [string, ArmaReal] => [`hoy-${a}`, a])
    : []),
  ...(cual in HILOS ? [[cual, HILOS[cual as HiloId].arma] as [string, ArmaReal]] : []),
  ...LEYENDA_IDS.filter((id) => cual === 'todas' || cual === id).map(
    (id): [string, ArmaReal, LeyendaId] => [id, LEYENDAS[id].arma, id],
  ),
];
mkdirSync(dir, { recursive: true });
if (modo === 'hoja') {
  const ks = [9, 10, 11, 13, 16, 32, 33, 34, 36, 39];
  const filas = pide.filter((x) => x[2]);
  const o = new PixelBuffer(ks.length * 122, filas.length * 82);
  filas.forEach(([, a, id], j) => {
    const fs = fotogramas(a, id);
    ks.forEach((k, i) => {
      const f = fs[k]!;
      for (let y = 0; y < f.h; y++)
        for (let x = 0; x < f.w; x++) o.set(i * 122 + x, j * 82 + y, f.get(x, y));
    });
  });
  writeFileSync(`${dir}/hoja-${hora}.png`, png(o, 2));
} else
  for (const [n, a, id] of pide) {
    mkdirSync(`${dir}/${n}-${hora}`, { recursive: true });
    fotogramas(a, id).forEach((f, k) =>
      writeFileSync(`${dir}/${n}-${hora}/${String(k).padStart(3, '0')}.png`, png(f, 3)),
    );
  }
