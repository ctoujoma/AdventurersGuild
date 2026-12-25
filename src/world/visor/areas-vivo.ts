/**
 * Lo que dejan en cada héroe los ataques de área de los enemigos (Beta; `AREA` en
 * `core/movimientos.ts`, maqueta en `tools/areas.html`): las brasas bajo sus pies, las piedras del
 * granizo que le caen, la escarcha del aterido y del que pega flojo, y el arrastre de la ola. El
 * efecto del ataque en sí, en `jefe-vivo.ts`. Aquí no se pinta nada.
 */
import type { Deja } from '../../core/fight';
import type { Track } from './replay';
import type { Fx } from './vfx';
import type { Spr } from './vfx-util';

const tramo = (s: number, a: number, b: number) => Math.max(0, Math.min(1, (s - a) / (b - a)));

/** Lo que avisa el aro antes de que caiga cada piedra (s). */
const AVISA = 0.5;
/** Lo que arrastra la ola (px) y lo que tarda en llevárselo (s). */
const ARRASTRE = 34;
const SE_LO_LLEVA = 0.5;

const ESTADOS = [
  ['aturdido', 'aturdido'],
  ['maldito', 'maldito'],
  ['sangra', 'sangrado'],
] as const;

/** Lo que tiene en `ct` de lo que dejan (lo último que le dejaron de cada cosa). */
const lleva = (tr: Track | undefined, ct: number, que: Deja) =>
  tr?.deja?.filter((d) => d.que === que && d.at <= ct && ct < d.at + d.s).at(-1);

/** Arrastrado por la ola: cuánto está fuera de su sitio (px) y si ya vuelve andando. */
export function arrastrado(tr: Track | undefined, ct: number): { dx: number; vuelve: boolean } {
  const d = lleva(tr, ct, 'arrastre');
  if (!d) return { dx: 0, vuelve: false };
  const s = ct - d.at;
  const vuelta = tramo(s, d.s / 2, d.s);
  const ida = 1 - (1 - tramo(s, 0, SE_LO_LLEVA)) ** 2;
  return { dx: Math.round(ida * (1 - vuelta) * ARRASTRE), vuelve: vuelta > 0 };
}

/** Lo que va en el suelo, bajo él: el aro de cada piedra antes de caer. */
export function areaSuelo(tr: Track | undefined, ct: number, x: number, floor: number): Fx[] {
  return (tr?.piedras ?? [])
    .filter((p) => ct >= p.at - AVISA && ct < p.at)
    .map((p) => ({
      k: 'firma',
      x,
      floor,
      rx: 7,
      color: 'azul',
      a: (ct - p.at + AVISA) / AVISA,
    }));
}

/** Lo que va con él o por encima. `seed`: el suyo. */
export function areaFx(tr: Track | undefined, ct: number, spr: Spr, seed: number): Fx[] {
  const out: Fx[] = [];
  const { x, feet } = spr;
  for (const p of tr?.piedras ?? []) {
    const s = ct - p.at;
    if (s < -0.35 || s > 1) continue;
    const suyo = Math.round(p.at * 10) + seed;
    out.push({ k: 'granizo', x0: x - 9, x1: x + 9, floor: feet, a: (s + 0.35) / 1.3, seed: suyo });
    if (s >= 0)
      out.push({ k: 'golpe', x: x + 4, y: feet - 20, color: 'azul', a: s / 0.4, seed: suyo });
  }
  const b = tr?.brasas?.find((q) => ct >= q.from && ct < q.to);
  if (b)
    out.push({
      k: 'brasas',
      x,
      y: feet - 3,
      w: 20,
      h: 5,
      a: 0.15 + ((ct * 0.5) % 0.6),
      seed: seed + 3,
      n: 14,
    });
  for (const que of ['aterido', 'flojo'] as const) {
    const d = lleva(tr, ct, que);
    if (d)
      out.push({
        k: 'escarcha',
        x,
        feet,
        a: (ct - d.at) / d.s,
        seed: seed + 5,
        spr,
        ...(que === 'flojo' ? { tono: 'violeta' } : {}),
      });
  }
  // Lo que dejan el Pisotón, la Maldición y el Desgarro.
  for (const [que, estado] of ESTADOS) {
    const d = lleva(tr, ct, que);
    if (d) out.push({ k: 'estado', estado, spr, t: ct - d.at, seed: seed + 7 });
  }
  return out;
}
