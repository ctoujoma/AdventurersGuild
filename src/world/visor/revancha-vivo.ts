/**
 * Los golpes de las revanchas en la pelea del visor (`core/revanchas.ts`): qué efectos van con cada
 * uno, cuánto mueve a cada héroe y por dónde pasan los jabatos. Aquí no se pinta nada
 * (`vfx-revancha.ts`). Los tiempos, en segundos de verdad desde que lo suelta, los del motor.
 */
import { PixelBuffer } from '../../art/pixel';
import { SALTO, TUNEL } from '../../core/filas';
import type { Deja } from '../../core/fight';
import { REVANCHA } from '../../core/revanchas';
import type { Act, Track } from './replay';
import type { Fx } from './vfx';
import type { Spr } from './vfx-util';

const tramo = (s: number, a: number, b: number) => Math.max(0, Math.min(1, (s - a) / (b - a)));
const suave = (k: number) => k * k * (3 - 2 * k);
const at = (s: number, t0: number, d: number) => (s - t0) / d;

/** Lo que tarda el mazazo en dar en el suelo desde que lo suelta. */
const MAZAZO = 0.04;
/** Lo que vuela el que escupe la sierpe y lo que tarda en crecer el hielo. */
export const ESCUPE = 0.6;
export const CRECE_HIELO = 0.4;

/** Lo último que le dejaron de esa clase, si aún le dura. */
export const dejado = (tr: Track | undefined, ct: number, que: Deja) =>
  tr?.deja?.filter((d) => d.que === que && d.at <= ct && ct < d.at + d.s).at(-1);
/** Los segundos que hace que se libró de eso (o nada). */
export const librado = (tr: Track | undefined, ct: number, que: Deja): number | undefined => {
  const x = tr?.libras?.filter((v) => v.que === que && v.at <= ct).at(-1);
  return x && ct - x.at;
};

/** Traído delante por el remolino: cuánto (0–1) y si ya vuelve andando. */
export function traido(tr: Track | undefined, ct: number): { k: number; vuelve: boolean } {
  const d = dejado(tr, ct, 'remolino');
  if (!d) return { k: 0, vuelve: false };
  const s = ct - d.at;
  const vuelta = tramo(s, d.s - 0.6, d.s);
  return { k: suave(tramo(s, 0.05, 0.75)) - suave(vuelta), vuelve: vuelta > 0 };
}

/** El hechizado que pega a uno de los suyos: a quién y cuánto se ha acercado (0–1). */
export function titere(
  tr: Track | undefined,
  ct: number,
): { to: number; at: number; k: number } | null {
  const h = tr?.hilos?.filter((x) => x.at - 0.25 <= ct && ct < x.at + 0.75).at(-1);
  if (!h) return null;
  const s = ct - h.at;
  return { ...h, k: suave(tramo(s, -0.25, 0)) - suave(tramo(s, 0.4, 0.75)) };
}

/** De qué color va mientras le dura (y cuánto). */
export function tono(
  tr: Track | undefined,
  ct: number,
): [[number, number, number], number] | undefined {
  if (dejado(tr, ct, 'hielo')) return [[150, 210, 245], 0.5];
  if (dejado(tr, ct, 'hilos')) return [[181, 80, 136], 0.35];
  if (dejado(tr, ct, 'remolino')) return [[60, 140, 170], 0.3];
  if (dejado(tr, ct, 'callado')) return [[150, 130, 170], 0.25];
  const s = librado(tr, ct, 'tragado');
  return s !== undefined && s < 2 ? [[90, 190, 90], 0.4 * (1 - s / 2)] : undefined;
}

/** El dibujo pasado a ese color (el contorno oscuro se queda). */
export function tenido(
  src: PixelBuffer,
  [r1, g1, b1]: [number, number, number],
  k: number,
): PixelBuffer {
  const o = src.clone();
  const m = (v: number, a: number) => Math.round(v + (a - v) * k);
  for (let i = 0; i < o.data.length; i++) {
    const c = o.data[i]!;
    const [r, g, b] = [c & 255, (c >> 8) & 255, (c >> 16) & 255];
    if (!(c >>> 24) || r + g + b < 150) continue;
    o.data[i] = ((c >>> 24) << 24) | (m(b, b1) << 16) | (m(g, g1) << 8) | m(r, r1);
  }
  return o;
}

/** Bajo tierra, a los `s` segundos de un viaje de `go`: lo que asoma (0–1) y lo recorrido (0–1). */
export function bajoTierra(s: number, go: number): { fuera: number; k: number } {
  const { hunde, asoma } = TUNEL;
  return {
    fuera: s < go / 2 ? 1 - tramo(s, 0, hunde) : tramo(s, go - asoma, go),
    k: suave(tramo(s, hunde * 0.8, go - asoma)),
  };
}

/** Lo que corren los jabatos (px/s). */
const CORREN = 190;
/** Dónde está cada jabato, uno tras otro (`x`: por donde andan los de delante, a los que llega antes). */
export function jabatos(s: number, x: number, dir: number): number[] {
  const { delante, cada } = REVANCHA.piara;
  if (s < 0 || s > 3.5) return [];
  return [0, 1, 2].map((i) => x - dir * (s - delante - i * cada) * CORREN);
}

/** Bajo la gente. `centro`: el frente, donde se juntan los de cuerpo a cuerpo. */
export function revanchaSuelo(
  a: Act,
  s: number,
  x: number,
  floor: number,
  dir: number,
  centro: number,
): Fx[] {
  if (a.move === 'calla') {
    const g = { k: 'rv' as const, x: x - dir * 18, floor, dir, u: s - MAZAZO };
    return [
      { ...g, que: 'grietas' },
      { ...g, que: 'oleada' },
    ];
  }
  if (a.move === 'remolino') {
    const f = Math.min(tramo(s, -0.3, 0.3), tramo(REVANCHA.remolino.s + 0.2 - s, 0, 0.6));
    return [{ k: 'rv', que: 'espiral', x: centro - dir * 18, floor, f, t: s }];
  }
  return [];
}

/** Lo que va por encima al soltarlo. */
export function revanchaFx(
  a: Act,
  s: number,
  boss: Spr,
  heroes: readonly (Spr | null)[],
  floor: number,
  dir: number,
  centro: number,
): Fx[] {
  const to = (a.aim ?? []).map((i) => heroes[i]).filter((h): h is Spr => !!h);
  const h = to[0];
  switch (a.move) {
    case 'espalda':
      return h
        ? [SALTO, SALTO + REVANCHA.espalda.otra].map((t): Fx => ({
            k: 'claw',
            x: h.x + dir * 2,
            y: floor - 14,
            dir,
            a: at(s, t, 0.45),
          }))
        : [];
    case 'calla': {
      const x = boss.x - dir * 18;
      return [
        { k: 'dust', x, y: floor, a: at(s, MAZAZO, 0.8), w: 34 },
        ...[0, 1, 2, 3, 4, 5].map((i): Fx => ({
          k: 'dust',
          x: x - dir * (32 + i * 32),
          y: floor,
          a: at(s, 0.18 + i * 0.15, 0.6),
          w: 18,
        })),
        { k: 'rv', que: 'cascotes', x, floor, dir, u: s - MAZAZO },
      ];
    }
    case 'remolino': {
      if (!to.length) return [];
      const x0 = to.reduce((x, p) => (dir * p.x < dir * x ? p.x : x), to[0]!.x) - dir * 12;
      const f = tramo(s, 0, 0.2) * tramo(1.1 - s, 0, 0.3);
      return [{ k: 'rv', que: 'corriente', x0, x1: centro - dir * 18, floor, f, t: s }];
    }
    case 'engulle': {
      const x = h?.x ?? centro;
      return [
        { k: 'mordisco', x, y: floor - 16, dir: -dir, a: at(s, 0, 0.4) },
        { k: 'dust', x, y: floor, a: at(s, 0.05, 0.6), w: 22 },
      ];
    }
    case 'piara':
      return s > 0.6 && s < 3
        ? [
            {
              k: 'brasas',
              x: centro - dir * 60,
              y: floor - 3,
              w: 120,
              h: 5,
              a: 0.15 + ((s * 0.5) % 0.6),
              seed: 4,
              n: 22,
            },
          ]
        : [];
    default:
      return [];
  }
}
