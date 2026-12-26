// Las seis bandas de los asaltos, cada una con su aspecto (propuesta, 26 de diciembre): en fila, de
// noche y en el camino, con los dibujos del juego. `node tools/textos/esbuild.mjs tools/bandas.ts bandas <carpeta>`
import { mkdirSync, writeFileSync } from 'node:fs';
import { FEET_Y, fightSprites } from '../src/art/heroes/hero';
import { generateLook, type HeroLook, type HeroMarks } from '../src/art/heroes/look';
import type { PixelBuffer } from '../src/art/pixel';
import type { TintId } from '../src/data/custom';
import { banditLook } from '../src/world/battle';
import { WEAPONS, type WeaponId } from '../src/world/weapons';
import { encuadre } from '../src/world/visor/encuadre';
import { HAND } from '../src/art/heroes/hero';
import { SWING } from '../src/world/visor/gente';
import { putRot } from '../src/world/visor/pintar';
import { Visor } from '../src/world/visor/escena';
import { escenaDe } from '../src/world/visor/galeria';
import type { MarchNow } from '../src/world/visor/marcha';
import { png } from './visor-png';

type Oficio = 'cabecilla' | 'maton' | 'arquero' | 'ganzua' | 'degollador';
type Quien = { look: HeroLook; marks: HeroMarks; o?: Oficio };
const ARMA: Record<Oficio, WeaponId> = {
  cabecilla: 'espada',
  maton: 'garrote',
  arquero: 'arco',
  ganzua: 'daga',
  degollador: 'cuchillo',
};
/** Las que van más oscuras que su tinte. */
const OSCURA: Record<string, number> = { cuervo: 0.5, mano: 0.42 };
const TRAJE = {
  cabecilla: 'guerrero',
  maton: 'guerrero',
  arquero: 'explorador',
  ganzua: 'picaro',
  degollador: 'picaro',
} as const;
/** Lo de su oficio, y encima lo de su banda. */
function uno(
  banda: string,
  o: Oficio,
  i: number,
  dye: TintId,
  mas: Partial<HeroLook> = {},
  marks: HeroMarks = {},
): Quien {
  const look = generateLook(`${banda}-${i}`, TRAJE[o], i % 3 === 2 ? 'f' : 'm');
  return { look: { ...look, headgear: null, dye, ...mas }, marks, o };
}
const BANDAS: Record<string, Quien[]> = {
  hoy: (['bruto', 'navajero', 'arquero', 'incendiario', 'bruto', 'navajero'] as const).map(
    (s, i) => ({
      ...banditLook(s, i),
      o: (['maton', 'ganzua', 'arquero', 'ganzua', 'maton', 'ganzua'] as const)[i],
    }),
  ),
  tuerto: (['cabecilla', 'maton', 'arquero', 'ganzua', 'maton', 'arquero'] as const).map((o, i) =>
    uno(
      'tuerto',
      o,
      i,
      'vino',
      i ? { headgear: i % 2 ? null : 'gorra' } : { headgear: 'sombrero', beard: true, sex: 'm' },
      { eyepatch: i === 0 || i === 3 },
    ),
  ),
  cuervo: (['cabecilla', 'arquero', 'arquero', 'arquero', 'maton', 'ganzua'] as const).map((o, i) =>
    uno('cuervo', o, i, 'ceniza', { headgear: 'capucha', garment: 'capa', hairColor: 0 }),
  ),
  ratas: (['cabecilla', 'ganzua', 'ganzua', 'ganzua', 'arquero', 'ganzua'] as const).map((o, i) =>
    uno('ratas', o, i, 'lino', {
      headgear: i % 2 ? 'gorra' : i ? 'paja' : 'gorra',
      garment: 'bufanda',
    }),
  ),
  compania: (['cabecilla', 'maton', 'maton', 'arquero', 'maton', 'degollador'] as const).map(
    (o, i) =>
      uno('compania', o, i, 'mar', {
        headgear: o === 'degollador' ? 'capucha' : 'casco',
        garment: o === 'degollador' ? undefined : 'tabardo',
        ...(o === 'degollador' ? { dye: 'morado' as const } : {}),
      }),
  ),
  lobos: (['cabecilla', 'maton', 'maton', 'maton', 'degollador', 'arquero'] as const).map((o, i) =>
    uno('lobos', o, i, o === 'degollador' ? 'morado' : 'bosque', {
      headgear: o === 'degollador' ? 'capucha' : null,
      sex: 'm',
      beard: true,
      hairStyle: 'largo',
      garment: 'capa',
    }),
  ),
  mano: (['cabecilla', 'arquero', 'degollador', 'ganzua', 'degollador', 'arquero'] as const).map(
    (o, i) => uno('mano', o, i, 'morado', { headgear: 'velo', garment: 'faja' }),
  ),
};

const dir = process.argv[2]!;
mkdirSync(dir, { recursive: true });
const E = encuadre(216, 72, 0.3, 0.5, 0.84);
for (const [id, gente] of Object.entries(BANDAS)) {
  const v = new Visor(E);
  const b: PixelBuffer = v.frame(
    {
      ...escenaDe({ heading: 'bosque', hour: 20 }),
      mode: 'march',
      crew: [],
    } as unknown as MarchNow,
    1,
  );
  const suelo = E.feet;
  gente.forEach((q, i) => {
    const p = fightSprites(q.look, q.marks).ready.clone();
    const k = q.o === 'degollador' ? 0.45 : OSCURA[id];
    // (Solo la ropa: de los ojos para abajo o la capucha; la piel y el oro se quedan.)
    if (k)
      for (let n = 0; n < p.data.length; n++) {
        const c = p.data[n]!;
        const [r, g, a] = [c & 255, (c >> 8) & 255, (c >> 16) & 255];
        if (!(c >>> 24) || a < r * 0.62) continue;
        p.data[n] = ((255 << 24) | ((a * k) << 16) | ((g * k) << 8) | (r * k)) >>> 0;
      }
    const x = 14 + (5 - i) * 34;
    const y = suelo + (i % 2 ? 5 : 0);
    b.blit(p, x, y - FEET_Y);
    const w = WEAPONS[ARMA[q.o ?? 'maton']];
    const h = HAND.ready;
    putRot(b, w.img, x + h.x, y - FEET_Y + h.y, w.px, w.py, q.o === 'arquero' ? 0 : SWING.ready);
  });
  writeFileSync(`${dir}/${id}.png`, png(b, 4));
}
