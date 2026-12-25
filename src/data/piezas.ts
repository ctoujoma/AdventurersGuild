import type { ItemIcon } from '../core/model';

/**
 * Los modelos del resto del equipo (solo con Beta): dos por pieza, los de las dos recetas que ya
 * había (el id es el de su receta). Cada uno da siempre lo mismo (`da`) y, desde raro, su ventaja.
 */
export type PiezaId =
  | 'coraza'
  | 'cota'
  | 'escudo'
  | 'escudoTachonado'
  | 'capa'
  | 'capaForrada'
  | 'botas'
  | 'botasCuero'
  | 'ganzuas'
  | 'ganzuasTempladas'
  | 'amuleto'
  | 'amuletoHierbas';

export type PiezaDa = 'defensa' | 'vida' | 'golpe' | 'esquiva' | 'ritmo' | 'critico' | 'mente';

export const PIEZAS: Readonly<Record<PiezaId, { icon: ItemIcon; da: PiezaDa }>> = {
  coraza: { icon: 'coraza', da: 'defensa' },
  cota: { icon: 'coraza', da: 'vida' },
  escudo: { icon: 'escudo', da: 'defensa' },
  escudoTachonado: { icon: 'escudo', da: 'golpe' },
  capa: { icon: 'capa', da: 'esquiva' },
  capaForrada: { icon: 'capa', da: 'vida' },
  botas: { icon: 'botas', da: 'esquiva' },
  botasCuero: { icon: 'botas', da: 'ritmo' },
  ganzuas: { icon: 'ganzua', da: 'critico' },
  ganzuasTempladas: { icon: 'ganzua', da: 'golpe' },
  amuleto: { icon: 'amuleto', da: 'mente' },
  amuletoHierbas: { icon: 'amuleto', da: 'vida' },
};
export const PIEZA_IDS = Object.keys(PIEZAS) as PiezaId[];
