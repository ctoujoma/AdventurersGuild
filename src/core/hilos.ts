/**
 * Las armas por hilos (`data/hilos.ts`; solo con Beta): cómo es un arma según su hilo y su calidad,
 * qué arma sale en el botín y en qué se convierten las de antes.
 *
 * - **Calidad:** cada una da un punto más que la anterior (común 1 … épica 4; la legendaria, 5 y su
 *   ventaja). Un hilo de golpe los pone todos en golpe; los demás, la mitad (hacia arriba) en lo suyo.
 * - **Las de antes** se convierten en el hilo que más se les parece, sin perder puntos ni mejoras.
 * - **El resto del equipo** (`data/piezas.ts`), igual, con dos modelos por pieza (`dePieza`).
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
import {
  PIEZA_IDS,
  RELIQUIAS,
  RELIQUIA_IDS,
  PIEZAS,
  datosPieza,
  esModelo,
  type PiezaDa,
  type PiezaId,
  type ReliquiaId,
} from '../data/piezas';
import { msg, type Txt } from '../textos';
import { ARMAS_DE, armaDeObjeto } from './armas';
import { isBeta } from './motor/beta';
import type { GameState, Item, ItemIcon, ItemKind, Rarity } from './model';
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

/** En los encargos: a qué habilidad suma lo de cada pieza. */
const HABILIDAD_PIEZA: Readonly<Record<PiezaDa, SkillId>> = {
  defensa: 'Combate',
  golpe: 'Combate',
  vida: 'Supervivencia',
  esquiva: 'Supervivencia',
  ritmo: 'Supervivencia',
  critico: 'Trampas',
  mente: 'Arcano',
};
/** Y cuánto, por calidad (como las de antes; en la pelea cuenta `puntosPieza`). */
const BONO_PIEZA = [1, 2, 2, 3, 5] as const;
const clavePieza = (id: PiezaId | ReliquiaId) =>
  esModelo(id) ? `recetas.recetas.${id}.common` : `objetos.equipo.${id}`;

/** Una pieza de ese modelo (de común a épica; la ventaja, desde rara) o esa legendaria. */
export function dePieza(id: PiezaId | ReliquiaId, rarity: Rarity = 4): GearBase {
  const { icon, da, perk } = datosPieza(id);
  return {
    name: msg(`${clavePieza(id)}.nombre`),
    desc: msg(`${clavePieza(id)}.desc`),
    value: VALOR[rarity]!,
    kind: esModelo(id) ? KIND_PIEZA[icon]! : RELIQUIAS[id as ReliquiaId].kind,
    rarity,
    icon,
    pieza: id,
    bonus: { [HABILIDAD_PIEZA[da]]: BONO_PIEZA[rarity] },
    ...(rarity >= 2 ? { perk } : {}),
  };
}
const KIND_PIEZA: Partial<Record<ItemIcon, ItemKind>> = {
  coraza: 'armadura',
  escudo: 'armadura',
  capa: 'herramienta',
  botas: 'herramienta',
  ganzua: 'herramienta',
  amuleto: 'amuleto',
};

/** Si es de las nuevas: un arma de un hilo o legendaria, o una pieza con modelo. */
export const esNueva = (it: Pick<Item, 'hilo' | 'leyenda' | 'pieza'>): boolean =>
  !!it.hilo || !!it.leyenda || !!it.pieza;

// ---------- El botín ----------

/** De cada tres piezas de equipo, una es un arma (como antes de los hilos: 11 de 32). */
export const BOTIN_ARMA = 1 / 3;
/** La mitad de las armas del botín son de las que usa alguien de los tuyos. */
export const BOTIN_TUYA = 0.5;

/** Las clases del gremio (los vivos). */
export const clasesDe = (s: Pick<GameState, 'heroes'>): ClassId[] =>
  s.heroes.filter((h) => h.status !== 'muerto').map((h) => h.cls);

/**
 * Una pieza de equipo del botín de esa calidad. Sin Beta, la de siempre. Con Beta, primero si es un
 * arma; luego cuál (la mitad de las veces, de las que usan `clases`: el grupo o el gremio).
 */
export function botin(rng: Rng, rarity: number, clases: readonly ClassId[] = []): GearBase {
  const todo = GEAR.filter((g) => g.rarity === rarity);
  if (!isBeta()) return rng.pick(todo.length ? todo : GEAR);
  if (!rng.chance(BOTIN_ARMA))
    return rarity >= 4
      ? dePieza(rng.pick(RELIQUIA_IDS))
      : dePieza(rng.pick(PIEZA_IDS), rarity as Rarity);
  const suyas = [...new Set(clases.flatMap((c) => ARMAS_DE[c]))] as ArmaReal[];
  const todas = [...new Set(LEYENDA_IDS.map((id) => LEYENDAS[id].arma))];
  const arma = rng.pick(suyas.length && rng.chance(BOTIN_TUYA) ? suyas : todas);
  if (rarity >= 4)
    return deLeyenda(rng.pick(LEYENDA_IDS.filter((id) => LEYENDAS[id].arma === arma)));
  return deHilo(rng.pick(hilosDe(arma)), rarity as Rarity);
}

/** Todo lo que puede salir en el botín (con Beta, por modelos): las herramientas de medir. */
export const catalogo = (): readonly GearBase[] =>
  isBeta()
    ? [
        ...PIEZA_IDS.flatMap((id) => ([0, 1, 2, 3] as const).map((r) => dePieza(id, r))),
        ...RELIQUIA_IDS.map((id) => dePieza(id)),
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

/** Y las piezas de antes que no van al primer modelo de su dibujo. */
const EN_PIEZA: Readonly<Record<string, PiezaId>> = {
  'objetos.equipo.cota_de_anillas.nombre': 'cota',
  'objetos.equipo.ganzuas_de_laton.nombre': 'ganzuasTempladas',
};
/** El modelo de una pieza de antes: el de su receta, el suyo o el primero de su dibujo. */
function modeloDe(k: string, icon: ItemIcon): PiezaId {
  const receta = /^recetas\.recetas\.(\w+)\./.exec(k)?.[1];
  if (receta && receta in PIEZAS) return receta as PiezaId;
  return EN_PIEZA[k] ?? PIEZA_IDS.find((id) => PIEZAS[id].icon === icon)!;
}

/** Lo que es ahora una pieza de antes (la misma si ya es de las nuevas o no se equipa). */
export function convertida<T extends Item | GearBase>(it: T): T {
  if (esNueva(it) || !it.kind || it.kind === 'tesoro') return it;
  const arma = armaDeObjeto(it) as ArmaReal | null;
  const k = clave(it.name);
  const { id, plus } = it as Item;
  const suyo = { ...(id ? { id } : {}), ...(plus ? { plus } : {}) };
  if (!arma) {
    if (!it.icon) return it;
    const rel = RELIQUIA_IDS.find((x) => k === `objetos.equipo.${x}.nombre`);
    const r = Math.min(3, it.rarity ?? 0) as Rarity;
    return { ...(rel ? dePieza(rel) : dePieza(modeloDe(k, it.icon), r)), ...suyo } as T;
  }
  const ley = LEYENDA_IDS.find((id) => k === `objetos.equipo.${id}.nombre`);
  const suma = Object.values(it.bonus ?? {}).reduce((a, b) => a + (b ?? 0), 0);
  // La calidad que tenía o, si daba más puntos, la que los da.
  const r = Math.min(3, Math.max(it.rarity ?? 0, suma - 1)) as Rarity;
  const base = ley ? deLeyenda(ley) : deHilo(EN_HILO[k] ?? hilosDe(arma)[0]!, r);
  return { ...base, ...suyo } as T;
}

/** Los sitios de la partida donde puede haber equipo. */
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
    for (const k of ['arma', 'cuerpo', 'complemento'] as const)
      if (w?.[k]) yield [() => w[k], (it) => void (w[k] = it)];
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

/** Cuántas piezas de antes tiene el gremio (en el arcón o puestas). */
export const armasViejas = (s: GameState): number =>
  [...s.inventory, ...s.heroes.flatMap((h) => Object.values(h.worn ?? {}))].filter(vieja).length;

/** Si a esta partida le falta pasar a los modelos (alguna pieza o las recetas). */
export function faltanHilos(s: GameState): boolean {
  if (!isBeta()) return false;
  if (!s.hilos) return true;
  for (const [get] of sitios(s)) if (vieja(get())) return true;
  return false;
}

/** Las recetas buenas que antes se sabían de serie: quien ya jugaba no las pierde. */
const SABIDAS: readonly HiloId[] = ['espada_guardia', 'hacha_lenador', 'varita_cristal'];

/** Convierte el equipo de antes, esté donde esté. Cambia `s`; devuelve cuántas piezas eran. */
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
