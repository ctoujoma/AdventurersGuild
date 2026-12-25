/**
 * Las armas por hilos (`data/hilos.ts`; solo con Beta): cómo es un arma según su hilo y su calidad,
 * qué arma sale en el botín y en qué se convierten las de antes.
 *
 * - **Calidad:** cada una da un punto más que la anterior (común 1 … épica 4; la legendaria, 5 y su
 *   ventaja). Un hilo de golpe los pone todos en golpe; los demás, la mitad (hacia arriba) en lo suyo.
 * - **Las de antes** se convierten en el hilo que más se les parece, sin perder puntos ni mejoras.
 */
import {
  HILOS,
  HILO_IDS,
  LEYENDAS,
  LEYENDA_IDS,
  PUNTOS_LEYENDA,
  hilosDe,
  puntos,
  type ArmaReal,
  type Caracter,
  type HiloId,
  type LeyendaId,
} from '../data/hilos';
import { GEAR, type GearBase } from '../data/items';
import { msg, type Txt } from '../textos';
import { ARMAS_DE, armaDeObjeto } from './armas';
import { isBeta } from './motor/beta';
import type { GameState, Item, ItemIcon, Rarity } from './model';
import type { ClassId, SkillId } from './party';
import type { Rng } from './rng';

/** El dibujo de siempre que más se parece (de él salen el taller que la mejora y su precio). */
const ICONO: Readonly<Record<ArmaReal, ItemIcon>> = {
  espada: 'espada',
  punal: 'espada',
  arco: 'espada',
  hacha: 'hacha',
  maza: 'hacha',
  baculo: 'varita',
  varita: 'varita',
};
const esMagica = (a: ArmaReal) => a === 'baculo' || a === 'varita';

/** En los encargos: el golpe suma a Combate (o Arcano, las mágicas); lo suyo, a su habilidad. */
const HABILIDAD: Readonly<Record<Exclude<Caracter, 'golpe'>, SkillId>> = {
  vida: 'Supervivencia',
  critico: 'Trampas',
  mente: 'Arcano',
};

function bonos(arma: ArmaReal, da: Caracter, rarity: number): Partial<Record<SkillId, number>> {
  const { golpe, suyo } = puntos(da, rarity);
  const out: Partial<Record<SkillId, number>> = {};
  const add = (k: SkillId, n: number) => n && (out[k] = (out[k] ?? 0) + n);
  add(esMagica(arma) ? 'Arcano' : 'Combate', golpe);
  if (da !== 'golpe') add(HABILIDAD[da], suyo);
  return out;
}

const VALOR = [20, 32, 48, 85, 120] as const;

/** Un arma de ese hilo y esa calidad (de común a épica). */
export function deHilo(id: HiloId, rarity: Rarity): GearBase {
  const { arma, da } = HILOS[id];
  return {
    name: msg(`recetas.recetas.${id}.nombre`),
    desc: msg(`recetas.recetas.${id}.desc`),
    value: VALOR[rarity]!,
    kind: 'arma',
    rarity,
    icon: ICONO[arma],
    arma,
    hilo: id,
    bonus: bonos(arma, da, rarity),
  };
}

export function deLeyenda(id: LeyendaId): GearBase {
  const { arma, perk } = LEYENDAS[id];
  return {
    name: msg(`objetos.equipo.${id}.nombre`),
    desc: msg(`objetos.equipo.${id}.desc`),
    value: VALOR[4],
    kind: 'arma',
    rarity: 4,
    icon: ICONO[arma],
    arma,
    leyenda: id,
    bonus: {
      [esMagica(arma) ? 'Arcano' : 'Combate']: PUNTOS_LEYENDA.golpe,
      [HABILIDAD.critico]: PUNTOS_LEYENDA.critico,
    },
    perk,
  };
}

/** Si es un arma de las nuevas (de un hilo o legendaria). */
export const esNueva = (it: Pick<Item, 'hilo' | 'leyenda'>): boolean => !!it.hilo || !!it.leyenda;

// ---------- El botín ----------

/** De cada tres piezas de equipo, una es un arma (como antes de los hilos: 11 de 32). */
export const BOTIN_ARMA = 1 / 3;
/** La mitad de las armas del botín son de las que usa alguien de los tuyos. */
export const BOTIN_TUYA = 0.5;

/** Las clases del gremio (los vivos). */
export const clasesDe = (s: Pick<GameState, 'heroes'>): ClassId[] =>
  s.heroes.filter((h) => h.status !== 'muerto').map((h) => h.cls);

const esArma = (g: GearBase) => armaDeObjeto(g) !== null;

/**
 * Una pieza de equipo del botín de esa calidad. Sin Beta, la de siempre. Con Beta, primero si es un
 * arma; luego cuál (la mitad de las veces, de las que usan `clases`: el grupo o el gremio).
 */
export function botin(rng: Rng, rarity: number, clases: readonly ClassId[] = []): GearBase {
  const todo = GEAR.filter((g) => g.rarity === rarity);
  if (!isBeta()) return rng.pick(todo.length ? todo : GEAR);
  if (!rng.chance(BOTIN_ARMA)) return rng.pick(todo.filter((g) => !esArma(g)));
  const suyas = [...new Set(clases.flatMap((c) => ARMAS_DE[c]))] as ArmaReal[];
  const todas = [...new Set(LEYENDA_IDS.map((id) => LEYENDAS[id].arma))];
  const arma = rng.pick(suyas.length && rng.chance(BOTIN_TUYA) ? suyas : todas);
  if (rarity >= 4)
    return deLeyenda(rng.pick(LEYENDA_IDS.filter((id) => LEYENDAS[id].arma === arma)));
  return deHilo(rng.pick(hilosDe(arma)), rarity as Rarity);
}

/** Todo lo que puede salir en el botín (con Beta, las armas por hilos): las herramientas de medir. */
export const catalogo = (): readonly GearBase[] =>
  isBeta()
    ? [
        ...GEAR.filter((g) => !esArma(g)),
        ...HILO_IDS.flatMap((id) => ([0, 1, 2, 3] as const).map((r) => deHilo(id, r))),
        ...LEYENDA_IDS.map(deLeyenda),
      ]
    : GEAR;

// ---------- Las armas de antes ----------

const clave = (n: Txt) => (typeof n === 'string' ? '' : n.k);

/** En qué hilo se convierten las que tenían nombre propio. */
const EN_HILO: Readonly<Record<string, HiloId>> = {
  'objetos.equipo.vara_de_avellano.nombre': 'baculo_avellano',
  'objetos.equipo.hacha_de_lenador_enano.nombre': 'hacha_lenador',
  'recetas.recetas.varitaCristal.common.nombre': 'varita_cristal',
  'recetas.recetas.varitaCristal.good.nombre': 'varita_cristal',
};

/** Lo que es ahora un arma de antes (la misma si ya es de las nuevas o no es un arma). */
export function convertida<T extends Item | GearBase>(it: T): T {
  if (esNueva(it) || !it.kind || it.kind === 'tesoro') return it;
  const arma = armaDeObjeto(it) as ArmaReal | null;
  if (!arma) return it;
  const k = clave(it.name);
  const ley = LEYENDA_IDS.find((id) => k === `objetos.equipo.${id}.nombre`);
  const suma = Object.values(it.bonus ?? {}).reduce((a, b) => a + (b ?? 0), 0);
  // La calidad que tenía o, si daba más puntos, la que los da.
  const r = Math.min(3, Math.max(it.rarity ?? 0, suma - 1)) as Rarity;
  const base = ley ? deLeyenda(ley) : deHilo(EN_HILO[k] ?? hilosDe(arma)[0]!, r);
  const { id, plus } = it as Item;
  return { ...base, ...(id ? { id } : {}), ...(plus ? { plus } : {}) } as T;
}

/** Los sitios de la partida donde puede haber un arma. */
function* sitios(s: GameState): Generator<[() => Item | undefined, (it: Item) => void]> {
  const lista = function* (xs: Item[] | undefined) {
    for (let i = 0; i < (xs?.length ?? 0); i++)
      yield [() => xs![i], (it: Item) => void (xs![i] = it)] as [
        () => Item | undefined,
        (it: Item) => void,
      ];
  };
  const de = (o: { item?: Item }): [() => Item | undefined, (it: Item) => void] => [
    () => o.item,
    (it) => void (o.item = it),
  ];
  yield* lista(s.inventory);
  for (const h of [...s.heroes, ...s.candidates]) {
    const w = h.worn;
    if (w?.arma) yield [() => w.arma, (it) => void (w.arma = it)];
  }
  for (const q of s.quests) yield de(q);
  for (const m of s.missions) yield de(m.quest);
  for (const e of s.expeditions ?? []) yield* lista(e.bag.items);
  for (const c of s.crafts ?? []) {
    yield de(c);
    yield [() => c.con, (it) => void (c.con = it)];
    yield [() => c.queda, (it) => void (c.queda = it)];
  }
}

const vieja = (it: Item | undefined): it is Item => !!it && convertida(it) !== it;

/** Cuántas armas de antes tiene el gremio (en el arcón o puestas). */
export const armasViejas = (s: GameState): number =>
  [...s.inventory, ...s.heroes.map((h) => h.worn?.arma)].filter(vieja).length;

/** Si a esta partida le falta pasar a los hilos (alguna arma o las recetas). */
export function faltanHilos(s: GameState): boolean {
  if (!isBeta()) return false;
  if (!s.hilos) return true;
  for (const [get] of sitios(s)) if (vieja(get())) return true;
  return false;
}

/** Las recetas buenas que antes se sabían de serie: quien ya jugaba no las pierde. */
const SABIDAS: readonly HiloId[] = ['espada_guardia', 'hacha_lenador', 'varita_cristal'];

/** Convierte las armas de antes, estén donde estén. Cambia `s`; devuelve cuántas eran. */
export function pasaAHilos(s: GameState): number {
  let n = 0;
  for (const [get, set] of sitios(s)) {
    const it = get();
    if (vieja(it)) {
      set(convertida(it));
      n++;
    }
  }
  if (!s.hilos) {
    s.hilos = true;
    s.recipes = [...new Set([...(s.recipes ?? []), ...SABIDAS])];
  }
  return n;
}
