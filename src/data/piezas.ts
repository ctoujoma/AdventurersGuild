import type { Item, ItemIcon, ItemKind, ItemPerk } from '../core/model';
import { puntos as reparto } from './hilos';

/**
 * Los modelos del resto del equipo (solo con Beta): dos por pieza, los de las dos recetas que ya
 * había (el id es el de su receta). Cada uno da siempre lo mismo (`da`) y, desde raro, su ventaja
 * (`perk`; `docs/combate-rumbo.md`, «El resto del equipo»).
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

export const PIEZAS: Readonly<Record<PiezaId, { icon: ItemIcon; da: PiezaDa; perk: ItemPerk }>> = {
  coraza: { icon: 'coraza', da: 'defensa', perk: 'guard' },
  cota: { icon: 'coraza', da: 'vida', perk: 'ward' },
  escudo: { icon: 'escudo', da: 'defensa', perk: 'guard' },
  escudoTachonado: { icon: 'escudo', da: 'golpe', perk: 'luck' },
  capa: { icon: 'capa', da: 'esquiva', perk: 'ambush' },
  capaForrada: { icon: 'capa', da: 'vida', perk: 'ward' },
  botas: { icon: 'botas', da: 'esquiva', perk: 'luck' },
  botasCuero: { icon: 'botas', da: 'ritmo', perk: 'ambush' },
  ganzuas: { icon: 'ganzua', da: 'critico', perk: 'ambush' },
  ganzuasTempladas: { icon: 'ganzua', da: 'golpe', perk: 'luck' },
  amuleto: { icon: 'amuleto', da: 'mente', perk: 'ward' },
  amuletoHierbas: { icon: 'amuleto', da: 'vida', perk: 'luck' },
};
export const PIEZA_IDS = Object.keys(PIEZAS) as PiezaId[];

/** Las legendarias del resto del equipo; su nombre, en `objetos.equipo.<id>`. */
const reliquias = <K extends string>(
  x: Record<K, { icon: ItemIcon; kind: ItemKind; da: PiezaDa; perk: ItemPerk }>,
) => x;
export const RELIQUIAS = reliquias({
  capa_elfica: { icon: 'capa', kind: 'herramienta', da: 'esquiva', perk: 'ambush' },
  capa_de_piel_de_ceniza: { icon: 'capa', kind: 'armadura', da: 'vida', perk: 'ward' },
  coraza_de_escamas_de_sierpe: { icon: 'coraza', kind: 'armadura', da: 'vida', perk: 'guard' },
  escudo_de_escama_blanca: { icon: 'escudo', kind: 'armadura', da: 'defensa', perk: 'guard' },
  botas_de_siete_leguas: { icon: 'botas', kind: 'herramienta', da: 'ritmo', perk: 'ambush' },
  corona_del_rey_ahogado: { icon: 'amuleto', kind: 'amuleto', da: 'mente', perk: 'ward' },
});
export type ReliquiaId = keyof typeof RELIQUIAS;
export const RELIQUIA_IDS = Object.keys(RELIQUIAS) as ReliquiaId[];

const CUERPO: readonly ItemIcon[] = ['coraza', 'escudo', 'capa'];
export const esModelo = (id: PiezaId | ReliquiaId): id is PiezaId => id in PIEZAS;
export const datosPieza = (id: PiezaId | ReliquiaId) =>
  esModelo(id) ? PIEZAS[id] : RELIQUIAS[id as ReliquiaId];

/** Los puntos que dan de más las legendarias. */
const DE_LEYENDA = 3;

/**
 * Lo que da una pieza en la pelea (`core/ficha.ts`), en puntos: los mismos que un arma de su
 * calidad (común 1 … épica 4; las legendarias, 8) y sus mejoras. Las del cuerpo los reparten entre
 * defensa y lo suyo, como las armas entre golpe y lo suyo (y las mejoras, a turnos); los
 * complementos los ponen todos en lo suyo (el crítico, la mitad por mejora: que no salgan
 * demasiados).
 */
export function puntosPieza(
  it: Pick<Item, 'pieza' | 'rarity' | 'plus'>,
): Partial<Record<PiezaDa, number>> {
  const { da, icon } = datosPieza(it.pieza!);
  // Las legendarias destacan: tres puntos más que uno sobre la épica (usuario, 25 dic).
  const r = it.rarity === 4 ? 4 + DE_LEYENDA : (it.rarity ?? 0);
  const plus = it.plus ?? 0;
  if (da === 'critico') return { critico: r + 1 + plus / 2 };
  if (!CUERPO.includes(icon) || da === 'defensa') return { [da]: r + 1 + plus };
  const { golpe, suyo } = reparto('vida', r);
  const suyas = Math.floor(plus / 2);
  return { defensa: golpe + plus - suyas, [da]: suyo + suyas };
}
