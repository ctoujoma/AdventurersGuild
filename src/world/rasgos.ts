/**
 * Los rasgos que saltan en la pelea (`core/rasgos.ts`), como se ven en las escenas (el visor y el
 * asalto): su palabra, su color y si llevan destello (los que se celebran).
 */
import type { TraitId } from '../core/party';
import { t } from '../textos';

export const RASGO_HEX: Partial<Record<TraitId, { hex: string; brilla?: boolean }>> = {
  afortunado: { hex: '#fee761', brilla: true },
  codicioso: { hex: '#fee761', brilla: true },
  gafe: { hex: '#d08bff', brilla: true },
  cobarde: { hex: '#c0cbdc', brilla: true },
  leal: { hex: '#feae34', brilla: true },
  velo: { hex: '#8be9fd', brilla: true },
  superviviente: { hex: '#63c74d', brilla: true },
  protector: { hex: '#7ab8ff', brilla: true },
  temerario: { hex: '#ff6b5e', brilla: true },
  fanfarron: { hex: '#feae34', brilla: true },
  quejica: { hex: '#f6a5b0' },
  envidioso: { hex: '#9be36b' },
  bebedor: { hex: '#e8b796' },
  supersticioso: { hex: '#d08bff' },
  aletargado: { hex: '#a9b4c8' },
  asmatico: { hex: '#a9b4c8' },
};

/** La palabra de un rasgo; al codicioso, lo que saca. */
export const dichoRasgo = (id: TraitId, oro?: number, mal?: boolean): string =>
  t(`rasgos.palabras.${mal ? 'resaca' : id}`, { oro: oro ?? 0 });
