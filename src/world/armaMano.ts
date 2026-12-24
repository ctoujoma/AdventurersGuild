/** El dibujo que lleva en la mano cada arma (`core/armas.ts`); los puños, ninguno. */
import type { ArmaId } from '../core/armas';
import type { ClassId } from '../core/party';
import type { WeaponId } from './weapons';

export const ARMA_MANO: Readonly<Record<ArmaId, WeaponId | null>> = {
  espada: 'espada',
  punal: 'daga',
  hacha: 'hacha',
  maza: 'maza',
  arco: 'arco',
  baculo: 'baston',
  varita: 'varita',
  punos: null,
};

/** La de siempre de cada clase (sin Beta y donde no se sabe con qué va). */
export const MANO_DE_CLASE: Readonly<Record<ClassId, WeaponId>> = {
  guerrero: 'espada',
  picaro: 'daga',
  mago: 'baston',
  clerigo: 'maza',
  explorador: 'arco',
};

/** Lo que lleva en la mano: su arma, si se sabe (`arma`); si no, la de su clase. */
export const manoDe = (h: { cls: string; arma?: ArmaId }): WeaponId | null =>
  h.arma ? ARMA_MANO[h.arma] : ((MANO_DE_CLASE as Record<string, WeaponId>)[h.cls] ?? 'espada');
