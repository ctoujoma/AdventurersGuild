/**
 * El aspecto de las seis bandas de los asaltos (decidido con el usuario, 26 dic): cada una se
 * reconoce de un vistazo, y dentro, cada uno lleva la ropa y el arma de su oficio. Su gente y su
 * dureza, en `core/bandas.ts`; se dibujan todas con `tools/bandas.ts`.
 */
import type { ArmaId } from '../core/armas';
import { generateLook, type HeroLook, type HeroMarks } from './heroes/look';

export interface Bandido {
  look: HeroLook;
  marks: HeroMarks;
  arma: ArmaId;
}

type Oficio = 'cabecilla' | 'maton' | 'arquero' | 'ganzua' | 'degollador';

const DE: Record<Oficio, { traje: HeroLook['outfit']; arma: ArmaId }> = {
  cabecilla: { traje: 'guerrero', arma: 'espada' },
  maton: { traje: 'guerrero', arma: 'maza' },
  arquero: { traje: 'explorador', arma: 'arco' },
  ganzua: { traje: 'picaro', arma: 'punal' },
  degollador: { traje: 'picaro', arma: 'punal' },
};

interface Aire {
  id: string;
  look(o: Oficio, i: number): Partial<HeroLook>;
  marks?(i: number): HeroMarks;
}

/** El degollador que va encapuchado aparte de los suyos: morado oscuro. */
const EMBOZADO: Partial<HeroLook> = { dye: 'morado', headgear: 'capucha', sombra: 0.45 };

/** Lo de cada banda, en el orden de `asaltos.bandas`. */
const AIRES: readonly Aire[] = [
  {
    id: 'tuerto',
    look: (_, i) =>
      i
        ? { dye: 'vino', headgear: i % 2 ? null : 'gorra' }
        : { dye: 'vino', headgear: 'sombrero', beard: true, sex: 'm' },
    marks: (i) => ({ eyepatch: i === 0 || i === 3 }),
  },
  {
    id: 'cuervo',
    look: () => ({
      dye: 'ceniza',
      headgear: 'capucha',
      garment: 'capa',
      hairColor: 0,
      sombra: 0.5,
    }),
  },
  {
    id: 'ratas',
    look: (_, i) => ({
      dye: 'lino',
      headgear: i && i % 2 === 0 ? 'paja' : 'gorra',
      garment: 'bufanda',
    }),
  },
  {
    id: 'compania',
    look: (o) =>
      o === 'degollador' ? EMBOZADO : { dye: 'mar', headgear: 'casco', garment: 'tabardo' },
  },
  {
    id: 'lobos',
    look: (o) => ({
      dye: 'bosque',
      headgear: null,
      sex: 'm',
      beard: true,
      hairStyle: 'largo',
      garment: 'capa',
      ...(o === 'degollador' ? EMBOZADO : {}),
    }),
  },
  {
    id: 'mano',
    look: () => ({ dye: 'morado', headgear: 'velo', garment: 'faja', sombra: 0.42 }),
  },
];

/** El bandido `i` de una banda, por su tipo (`banditType`). */
export function bandido(banda: number, foe: string, i: number): Bandido {
  const a = AIRES[banda] ?? AIRES[0]!;
  const o: Oficio = foe in DE ? (foe as Oficio) : 'maton';
  const base = generateLook(`${a.id}-${i}`, DE[o].traje, i % 3 === 2 ? 'f' : 'm');
  return {
    look: { ...base, headgear: null, ...a.look(o, i) },
    marks: a.marks?.(i) ?? {},
    arma: DE[o].arma,
  };
}
