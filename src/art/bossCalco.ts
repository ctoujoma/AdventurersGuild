/**
 * Jefes de los encargos con el dibujo calcado de las expediciones (usuario, 26 de noviembre): en
 * vez del jefe pintado de `bosses.ts`, el calco con sus animaciones (respira, carga, golpea,
 * recibe y muere). La bestia de Hondogrís sale como el huargo del bosque; el jabalí de ceniza y el Rey Ahogado, con su hoja; para pasar
 * otro, basta con añadirlo a `BOSS_CALCO`. Los golpes y lo que hace en la pelea siguen siendo los
 * de su jefe (`world/battle.ts`); solo cambia el dibujo.
 */
import type { BossKind } from '../data/bosses';
import { bossArt, type BossArt, type BossPose } from './bosses';
import { cenizaArt, dragonaArt, expFoeArt, reinaArt, reyArt, sierpeArt } from './expFoes';
import type { FoeArt } from './foes';
import { PixelBuffer } from './pixel';

/** Los jefes que ya salen de un calco (y de cuál). */
const BOSS_CALCO: Partial<Record<BossKind, () => FoeArt>> = {
  bestia: () => expFoeArt('bosque', 3).art,
  jabali: cenizaArt,
  ahogado: reyArt,
  sierpe: sierpeArt,
  reina: reinaArt,
  dragona: dragonaArt,
  // El gólem de piedra de las ruinas.
  archivero: () => expFoeArt('ruinas', 3).art,
};

/**
 * Los que alzan algo al lanzar sus conjuros (la pose `up`): la Reina de la Cripta alza el cetro
 * (su carga) en vez de encogerse como herida.
 */
const CALCO_CAST: readonly BossKind[] = ['reina'];

/** La fila del suelo de un dibujo (la de abajo con algo pintado) y su centro. */
function ground(b: PixelBuffer, x: number): { x: number; y: number } {
  for (let y = b.h - 1; y >= 0; y--)
    for (let i = 0; i < b.w; i++) if (b.get(i, y)) return { x, y: y + 1 };
  return { x, y: b.h };
}

/** Un `BossArt` hecho de un calco: sus poses y, en `seq`, los fotogramas de cada una. */
export function calcoBoss(f: FoeArt, cast = false): BossArt {
  const idle = f.poses.idle;
  const down = f.seq?.down?.at(-1) ?? f.poses.down;
  const reach = Math.max(4, idle.w - f.foot - 1);
  const foot = ground(idle, f.foot);
  // Los que echan aliento traen su boca (la del golpe, ya con la cabeza adelante); el resto, más o
  // menos por delante a la altura del pecho.
  const b = f.breath?.mouths.at(-1);
  const mouth = b ? { x: b.x - foot.x, y: b.y - foot.y } : { x: reach - 2, y: -(f.chest + 3) };
  const poses: Record<BossPose, PixelBuffer> = {
    ready: idle,
    windup: f.poses.windup,
    strike: f.poses.strike,
    up: cast ? f.poses.windup : f.poses.hurt,
    thrust: f.poses.strike,
    down,
  };
  const seq: Partial<Record<BossPose, readonly PixelBuffer[]>> = {
    ready: f.seq?.idle ?? [idle, f.poses.idle2],
    ...(f.seq?.windup ? { windup: f.seq.windup } : {}),
    ...(f.seq?.strike ? { strike: f.seq.strike, thrust: f.seq.strike } : {}),
    ...(cast && f.seq?.windup ? { up: f.seq.windup } : f.seq?.hurt ? { up: f.seq.hurt } : {}),
    ...(f.seq?.down ? { down: f.seq.down } : {}),
  };
  return {
    poses,
    seq,
    foot,
    downFoot: ground(down, f.foot),
    chest: f.chest,
    mouth: { ready: mouth, windup: mouth, strike: mouth, up: mouth, thrust: mouth, down: mouth },
    ...(f.breath && f.seq?.strike ? { mouths: { frames: f.seq.strike, at: f.breath.mouths } } : {}),
    reach,
  };
}

/**
 * Los calcados que, al morir, se hunden como su jefe de antes (usuario, 28 de noviembre: el cuerpo
 * del Rey Ahogado se lo traga la laguna): primero su caída y luego el cuerpo se hunde.
 */
const CALCO_SINK: readonly BossKind[] = ['ahogado'];

/** El calco de un jefe tal cual (`FoeArt`), para pintarlo en el visor (T3.4). */
export function bossFoeArt(kind: BossKind): FoeArt {
  return (BOSS_CALCO[kind] ?? BOSS_CALCO.bestia!)();
}

const cache = new Map<BossKind, BossArt>();

/** El dibujo de un jefe para la pelea: el calco, si lo tiene; si no, el de siempre. */
export function bossArtFor(kind: BossKind): BossArt {
  const make = BOSS_CALCO[kind];
  if (!make) return bossArt(kind);
  let a = cache.get(kind);
  if (!a) {
    a = calcoBoss(make(), CALCO_CAST.includes(kind));
    if (CALCO_SINK.includes(kind)) a.fall = 'sink';
    cache.set(kind, a);
  }
  return a;
}

/** El jefe quieto y en guardia, el de la pelea (los calcados respiran: el primero de su bucle). */
export function bossStill(kind: BossKind): PixelBuffer {
  const a = bossArtFor(kind);
  return a.seq?.ready?.[0] ?? a.poses.ready;
}

/** Dónde tiene la cabeza cada uno en su dibujo quieto (el medio). */
const CABEZA: Record<BossKind, readonly [number, number]> = {
  bestia: [48, 15],
  ahogado: [48, 13],
  sierpe: [63, 29],
  jabali: [70, 33],
  reina: [49, 15],
  dragona: [78, 16],
  archivero: [33, 15],
};
const caras = new Map<BossKind, PixelBuffer>();

/** La cara de un jefe, a su tamaño (28 × 26): su emblema en el mapa y en la hoja de su visita. */
export function bossCara(kind: BossKind): PixelBuffer {
  let b = caras.get(kind);
  if (!b) {
    const [x, y] = CABEZA[kind];
    b = new PixelBuffer(28, 26);
    b.blit(bossStill(kind), 14 - x, 13 - y);
    caras.set(kind, b);
  }
  return b;
}
