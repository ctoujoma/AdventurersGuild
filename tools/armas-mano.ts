/**
 * Las armas en la mano, en las tres poses de la pelea: una fila por arma.
 * `node tools/textos/esbuild.mjs tools/armas-mano.ts armasmano salida.json [ids]`.
 */
import { writeFileSync } from 'node:fs';
import { FEET_Y, HAND, fightSprites, type FightPose } from '../src/art/heroes/hero';
import { itemIcon } from '../src/art/items';
import { PixelBuffer, alpha, toHex } from '../src/art/pixel';
import { ARMAS_DE } from '../src/core/armas';
import type { ClassId } from '../src/core/party';
import { HILOS, HILO_IDS, LEYENDAS, LEYENDA_IDS, type ArmaReal } from '../src/data/hilos';
import { ARMA_MANO } from '../src/world/armaMano';
import { setBeta } from '../src/core/motor/beta';
import { giroDe, pegaMano, tiroDe, type ConMano } from '../src/world/enMano';
import { SWING, heroOf } from '../src/world/visor/gente';
import { put } from '../src/world/visor/pintar';

const claseDe = (a: ArmaReal) =>
  (Object.keys(ARMAS_DE) as ClassId[]).find((c) => ARMAS_DE[c].includes(a))!;
setBeta(true);
const W = 46;
const H = 46;
const celda = (
  cls: ClassId,
  arma: ArmaReal,
  m: Partial<ConMano> | null,
  pose: FightPose,
  deg?: number,
  tensa = 0,
) => {
  const h = heroOf({ id: `g-${cls}`, name: '', seed: `galeria-${cls}`, cls, sex: 'f', fate: 'ok' });
  const b = new PixelBuffer(W, H);
  put(b, fightSprites(h.look, h.marks)[pose], 18, 42, 9, FEET_Y, false);
  const hd = HAND[pose];
  const img = fightSprites(h.look, h.marks)[pose];
  if (m)
    pegaMano(
      b,
      { cls, arma, ...m },
      9 + hd.x,
      42 - FEET_Y + hd.y,
      deg ?? giroDe(ARMA_MANO[arma]!, pose, SWING),
      false,
      undefined,
      tiroDe(img, tensa),
    );
  return Array.from(b.data, (c) => (alpha(c) ? toHex(c) : null));
};
/** Un golpe entero, a 30 por segundo: la pose y el ángulo, a saltos (`salta`) o seguido (`gira`). */
const golpe = (arma: ArmaReal, id: (typeof HILO_IDS)[number]) =>
  Array.from({ length: 48 }, (_, i) => {
    const s = i / 30;
    const pose: FightPose = s < 0.5 ? 'ready' : s < 0.8 ? 'windup' : s < 1.15 ? 'strike' : 'ready';
    const entre = (a: number, z: number, u: number) => a + (z - a) * Math.max(0, Math.min(1, u));
    const deg =
      s < 0.75
        ? entre(SWING.ready, SWING.windup, (s - 0.45) / 0.2)
        : s < 1.15
          ? entre(SWING.windup, SWING.strike, (s - 0.75) / 0.12)
          : entre(SWING.strike, SWING.ready, (s - 1.15) / 0.25);
    const m = { hilo: id, rareza: 1 } as const;
    const hd = HAND[pose];
    return {
      deg,
      mano: [9 + hd.x, 42 - FEET_Y + hd.y],
      salta: celda(claseDe(arma), arma, m, pose),
      gira: celda(claseDe(arma), arma, m, pose, deg),
      sin: celda(claseDe(arma), arma, null, pose),
    };
  });
const icono = (id: (typeof HILO_IDS)[number]) =>
  Array.from(itemIcon(id, 1).data, (c) => (alpha(c) ? toHex(c) : null));
const POSES: FightPose[] = ['ready', 'windup', 'strike'];
const fila = (id: string, arma: ArmaReal, m: Partial<ConMano>) => ({
  id,
  px:
    arma === 'arco'
      ? [
          celda(claseDe(arma), arma, m, 'ready'),
          celda(claseDe(arma), arma, m, 'thrust', undefined, 1),
          celda(claseDe(arma), arma, m, 'thrust'),
        ]
      : POSES.map((p) => celda(claseDe(arma), arma, m, p)),
});
writeFileSync(
  process.argv[2]!,
  JSON.stringify({
    w: W,
    h: H,
    golpes: (['espada_soldado', 'baculo_cristal'] as const).map((id) => ({
      id,
      icono: icono(id),
      f: golpe(HILOS[id].arma, id),
    })),
    filas: [
      ...(['espada', 'baculo'] as const).map((a) => fila(`hoy-${a}`, a, {})),
      ...HILO_IDS.map((id) => fila(id, HILOS[id].arma, { hilo: id, rareza: 1 })),
      ...LEYENDA_IDS.map((id) => fila(id, LEYENDAS[id].arma, { leyenda: id })),
    ],
  }),
);
