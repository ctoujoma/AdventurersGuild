/**
 * La ficha de combate tal como la ve el jugador (T2.3, con Beta): las cifras de `combatStats` sin
 * los rasgos ocultos, de dónde sale cada una, lo que cambia al ponerse una pieza y el consejo del
 * arcón por la ficha (según el papel de cada clase).
 *
 * No rehace la cuenta de la ficha: «de dónde sale» se saca preguntándole a `combatStats` paso a
 * paso (la clase sola, luego con cada atributo, el nivel, los rasgos y la moral, la armería y cada
 * pieza), así que lo que cambie T2.2 en la ficha sale aquí solo y las partes siempre suman la cifra.
 */
import { combatStats, type Ficha, type FichaCtx } from './ficha';
import { ARMAS_DE, armaDeObjeto, serieDe, type ConArma } from './armas';
import { PAUSA_GOLPE, RITMO, VIDA } from './combat';
import { ATAQUES, RESPUESTA } from './clases';
import { DESPIERTA } from './despertar';
import { CRIT_MULT, DEF_SCALE, MISS, mejoraDe, recargaDe, type AbilityId } from './fight';
import { SLOTS, slotOf, type Gear, type Slot } from './gear';
import type { Hero, Item, ItemPerk } from './model';
import { attr, type AttrId, type ClassId, type Member, type TraitId } from './party';
import { rasgoMult, rasgoSuma } from './rasgos';
import { PODER_MAS, poderFicha } from './poder';

/** Las cifras que se enseñan (en este orden). `mind` es la habilidad (recarga y fuerza). */
export const CIFRAS = ['max', 'atk', 'def', 'every', 'dodge', 'crit', 'mind', 'cool'] as const;
export type Cifra = (typeof CIFRAS)[number];

type Quien = Member & { worn?: Gear } & ConArma;

/** El héroe con lo que el jugador sabe de él (sin los rasgos ocultos, como las habilidades). */
export const visible = <T extends Member>(h: T): T => ({
  ...h,
  traits: h.traits.filter((t) => !t.hidden),
});

/** La ficha que se enseña: la de verdad sin los rasgos ocultos (que no la delaten). */
export const fichaVisible = (h: Quien, worn: Gear | undefined = h.worn, ctx: FichaCtx = {}) =>
  combatStats(visible(h), worn, ctx);

/**
 * El Poder que se enseña (usuario, 28 dic): lo fuerte que es en la pelea, con todo lo que lleva
 * (`poderFicha`, por diez y sin decimales). Sano siempre, que no baile con cada herida, y sin los
 * rasgos ocultos. Cuenta también lo que `poderFicha` deja fuera: los críticos, el efecto de la
 * maestría, las mejoras y el segundo especial (`PODER_MAS`).
 */
export function poderDe(h: Quien, ctx: FichaCtx = {}, worn: Gear | undefined = h.worn): number {
  const f = fichaVisible(h, worn, ctx);
  const mejoras = [f.ability, f.ability2, f.response].filter((x) => x && f.mejoras.includes(x));
  const mas =
    PODER_MAS.critico * azarDe(h, f) +
    (f.efecto ? PODER_MAS.efecto : 0) +
    PODER_MAS.mejora * mejoras.length +
    (f.ability2 ? PODER_MAS.segundo : 0);
  return Math.round(10 * poderFicha({ ...visible(h), worn }, ctx, 1) * (1 + mas));
}

/** La parte de sus golpes normales que entran críticos: su arma, sus piezas y sus rasgos. */
export const azarDe = (h: Quien, f: Ficha): number =>
  f.azar +
  rasgoSuma(
    visible(h).traits.map((x) => x.id),
    'critico',
  );

/** Las cifras de un especial suyo, con todo lo que lo mueve (las mismas cuentas que la pelea). */
export interface CifrasEspecial {
  /** Segundos de verdad entre uno y otro. */
  recarga: number;
  /** Lo que quita cada golpe, y lo que quita luego el veneno, la sangre o el fuego. */
  golpe?: number;
  dot?: number;
  /** Parte de la vida que cura, que cubre la barrera o con que levanta. */
  cura?: number;
  barrera?: number;
  levanta?: number;
}
export function especialDe(h: Quien, f: Ficha, id: AbilityId): CifrasEspecial {
  const rasgos = visible(h).traits.map((x) => x.id);
  const quien = { mejoras: f.mejoras, conArma: f.conArma, rasgos };
  const k = ATAQUES[id];
  const fuerza = f.mind * mejoraDe(quien, id) * rasgoMult(rasgos, 'especial');
  const botas = f.despierta.includes('botas_de_siete_leguas')
    ? 1 + DESPIERTA.botas_de_siete_leguas.n
    : 1;
  const cuida = rasgoMult(rasgos, 'cuida');
  return {
    recarga: (recargaDe(quien, id, k.every) / f.mind / botas) * RITMO,
    ...(k.golpe ? { golpe: f.atk * k.golpe * fuerza } : {}),
    ...(k.dot ? { dot: f.atk * k.dot * fuerza } : {}),
    // (La vida de todos va multiplicada en la pelea: la parte que curan, dividida.)
    ...(k.cura ? { cura: (k.cura * fuerza * f.care * cuida) / VIDA } : {}),
    ...(k.barrera ? { barrera: (k.barrera * fuerza * cuida) / VIDA } : {}),
    ...(k.levanta ? { levanta: k.levanta * mejoraDe(quien, id) } : {}),
  };
}

/** De dónde sale una parte de una cifra. */
export type Fuente =
  | { k: 'clase' }
  | { k: 'attr'; a: AttrId; n: number }
  | { k: 'nivel'; n: number }
  /** Lo que suma cada rasgo (de los que se ven), y la moral. */
  | { k: 'rasgo'; id: TraitId }
  | { k: 'moral' }
  | { k: 'armeria' }
  /** El manejo de su arma (`core/maestrias.ts`) y lo demás del árbol. */
  | { k: 'maestria' }
  | { k: 'pieza'; slot: Slot; item: Item };

export interface Parte {
  fuente: Fuente;
  v: number;
}

/**
 * Desde dónde se cuenta cada cifra: las que crecen desde cero con el atributo (vida, golpe,
 * defensa, esquiva, crítico) parten de 0 en todo; las que la ficha mide desde la media (el ritmo,
 * la Mente y el primer golpe, iguales a los de la clase con 5), de 5 en todo, para que «de
 * clase» sea lo de la clase y el atributo diga lo que suma o resta.
 */
const DESDE: Record<Cifra, 0 | 5> = {
  max: 0,
  atk: 0,
  def: 0,
  dodge: 0,
  crit: 0,
  every: 5,
  mind: 5,
  cool: 5,
};

/**
 * De dónde sale cada cifra de la ficha que se enseña: una lista de partes (la clase, cada atributo,
 * el nivel, rasgos y moral, la armería y cada pieza) que suman la cifra. Las partes que no dan
 * nada no salen.
 */
export function desglose(
  h: Quien,
  worn: Gear | undefined = h.worn,
  ctx: FichaCtx = {},
): Record<Cifra, Parte[]> {
  const hv = visible(h);
  const out = Object.fromEntries(CIFRAS.map((c) => [c, [] as Parte[]])) as Record<Cifra, Parte[]>;
  for (const desde of [0, 5] as const) {
    const cifras = CIFRAS.filter((c) => DESDE[c] === desde);
    // Cada atributo como lo enseña la ficha (con los rasgos que se ven: el bebedor, uno menos).
    const ef = (a: AttrId) => attr(hv, a);
    const base: Quien = {
      cls: h.cls,
      serie: serieDe(h),
      ...(h.sinArma ? { sinArma: true } : {}),
      lvl: 1,
      attrs: { F: desde, D: desde, M: desde },
      traits: [],
    };
    const pasos: { fuente: Fuente; m: Quien; worn: Gear; ctx: FichaCtx }[] = [];
    let m = base;
    const add = (fuente: Fuente, next: Quien, w: Gear = {}, c: FichaCtx = {}) => {
      pasos.push({ fuente, m: next, worn: w, ctx: c });
      m = next;
    };
    add({ k: 'clase' }, base);
    for (const a of ['F', 'D', 'M'] as const)
      add({ k: 'attr', a, n: ef(a) }, { ...m, attrs: { ...m.attrs, [a]: ef(a) } });
    add({ k: 'nivel', n: h.lvl }, { ...m, lvl: h.lvl });
    // Cada rasgo, sin contar otra vez lo que le hace a los atributos (ya van como se enseñan).
    hv.traits.forEach((x, i) => {
      const traits = hv.traits.slice(0, i + 1);
      const de = (a: AttrId) => hv.attrs[a] + ef(a) - attr({ ...hv, traits }, a);
      add(
        { k: 'rasgo', id: x.id },
        { ...m, attrs: { F: de('F'), D: de('D'), M: de('M') }, traits },
      );
    });
    add({ k: 'moral' }, { ...m, attrs: hv.attrs, traits: hv.traits, morale: h.morale });
    const sinArbol: FichaCtx = { ...ctx, arbol: undefined };
    add({ k: 'armeria' }, m, {}, sinArbol);
    let w: Gear = {};
    for (const slot of SLOTS) {
      const item = worn?.[slot];
      if (!item) continue;
      w = { ...w, [slot]: item };
      add({ k: 'pieza', slot, item }, m, w, sinArbol);
    }
    // Y con su rama y lo investigado: el manejo de su arma.
    add({ k: 'maestria' }, hv, w, ctx);
    let prev: Ficha | null = null;
    for (const p of pasos) {
      const f = combatStats(p.m, p.worn, p.ctx);
      for (const c of cifras) {
        const v = prev ? num(f, c) - num(prev, c) : num(f, c);
        if (Math.abs(v) > 1e-9) out[c].push({ fuente: p.fuente, v });
      }
      prev = f;
    }
  }
  return out;
}

/**
 * Una cifra de la ficha tal como se ve en la pelea (Armas): el golpe, con lo que multiplican el arma
 * y la clase; el ritmo y el primer golpe, en segundos de verdad (el reloj de la pelea va más lento).
 */
export const num = (f: Ficha, c: Cifra): number =>
  c === 'atk'
    ? f.atk * f.golpe
    : c === 'every'
      ? f.every * f.lento * PAUSA_GOLPE * RITMO
      : c === 'cool'
        ? f.cool * RITMO
        : (f[c] as number);

/** Parte del daño de cada golpe que quita una defensa. */
export const quitaDe = (def: number) => 1 - DEF_SCALE / (DEF_SCALE + def);

/**
 * Parte de sus golpes que son críticos de reacción (Esquivar, Paso atrás; 4c), a ojo: el crítico ya
 * no sale al azar, sube esos golpes (`RESPUESTA.critico` más el crítico de su ficha).
 */
export const CONTRA_PARTE = 0.15;

/**
 * Cuánto pega por segundo, de media: el golpe entre el ritmo, sin los fallos y con sus
 * contragolpes. Para comparar, no para enseñar.
 */
export const pegadaDe = (f: Ficha) =>
  ((f.atk * f.golpe * (1 - MISS)) / (f.every * f.lento)) *
  (1 + CONTRA_PARTE * (RESPUESTA.critico - 1 + f.crit)) *
  (1 + f.azar * (CRIT_MULT - 1));

/** Cuánto aguanta: su vida entre lo que le entra de cada golpe (defensa, bloqueo, fallos y esquiva). */
export const aguanteDe = (f: Ficha) =>
  f.max / ((1 - quitaDe(f.def)) * (1 - f.guard) * Math.max(0.05, 1 - MISS - f.dodge));

/** Lo que cambia una cifra al ponerse una pieza (para la comparación). */
export interface Cambio {
  c: Cifra;
  antes: number;
  despues: number;
}

export interface Comparacion {
  /** Cuánto más aguanta y pega (0,22 = un 22 % más; negativo, menos). */
  aguante: number;
  pegada: number;
  /** Las cifras que cambian (con el redondeo con que se enseñan). */
  cambios: Cambio[];
  /** Las ventajas que gana y las que pierde. */
  gana: ItemPerk[];
  pierde: ItemPerk[];
}

/** Cómo se redondea cada cifra al enseñarla (para no dar por cambio lo que no se ve). */
export const REDONDEO: Record<Cifra, number> = {
  max: 1,
  atk: 0.1,
  def: 0.1,
  every: 0.01,
  dodge: 0.01,
  crit: 0.01,
  mind: 0.01,
  cool: 0.1,
};
const redondea = (c: Cifra, v: number) => Math.round(v / REDONDEO[c]) * REDONDEO[c];

/** Las ventajas que lleva puestas (una de cada basta). */
export function ventajas(worn: Gear | undefined): { perk: ItemPerk; slot: Slot; item: Item }[] {
  const out: { perk: ItemPerk; slot: Slot; item: Item }[] = [];
  for (const slot of SLOTS) {
    const item = worn?.[slot];
    if (item?.perk && slotOf(item) && !out.some((x) => x.perk === item.perk))
      out.push({ perk: item.perk, slot, item });
  }
  return out;
}

/** Una pieza nueva cuyo efecto ya le da otra que lleva (dos del mismo efecto no se suman). */
export interface Repetido {
  perk: ItemPerk;
  /** La pieza nueva. */
  item: Item;
  /** La que ya le daba el efecto (en otra ranura). */
  ya: Item;
}

/**
 * Las piezas que entran al pasar de `antes` a `despues` y cuyo efecto ya le da otra pieza de
 * `despues` (T2.4): uno de cada basta, así que esa pieza no le da su efecto otra vez.
 */
export function repetidos(antes: Gear | undefined, despues: Gear | undefined): Repetido[] {
  const out: Repetido[] = [];
  for (const slot of SLOTS) {
    const item = despues?.[slot];
    if (!item?.perk || antes?.[slot] === item) continue;
    const ya = SLOTS.filter((s) => s !== slot)
      .map((s) => despues?.[s])
      .find((x) => x?.perk === item.perk && !out.some((r) => r.item === x));
    if (ya) out.push({ perk: item.perk, item, ya });
  }
  return out;
}

/** Lo que cambia en la pelea al pasar de `antes` a `despues` (lo que lleva puesto). */
export function comparar(
  h: Quien,
  antes: Gear | undefined,
  despues: Gear | undefined,
  ctx: FichaCtx = {},
): Comparacion {
  const a = fichaVisible(h, antes, ctx);
  const d = fichaVisible(h, despues, ctx);
  const va = new Set(ventajas(antes).map((x) => x.perk));
  const vd = new Set(ventajas(despues).map((x) => x.perk));
  return {
    aguante: aguanteDe(d) / aguanteDe(a) - 1,
    pegada: pegadaDe(d) / pegadaDe(a) - 1,
    cambios: CIFRAS.filter((c) => redondea(c, num(a, c)) !== redondea(c, num(d, c))).map((c) => ({
      c,
      antes: num(a, c),
      despues: num(d, c),
    })),
    gana: [...vd].filter((p) => !va.has(p)),
    pierde: [...va].filter((p) => !vd.has(p)),
  };
}

/**
 * El papel de cada clase en el consejo del arcón (decisión del usuario, duda 4 de las maquetas):
 * lo que pesa aguantar frente a pegar. Los de delante (guerrero, clérigo) cuentan más el aguantar;
 * los de detrás, el pegar. Así el escudo va al guerrero y no a la maga.
 */
export const PAPEL: Record<ClassId, number> = {
  guerrero: 0.7,
  clerigo: 0.55,
  picaro: 0.35,
  explorador: 0.35,
  mago: 0.3,
};

/** Desde cuánto se avisa (no por una minucia): un 5 % de lo que vale en la pelea por su papel. */
export const CONSEJO_MIN = 0.05;

/** Lo que vale en la pelea un héroe con lo que lleva, por su papel. */
export function valorPapel(h: Quien, worn: Gear | undefined, ctx: FichaCtx = {}): number {
  const f = fichaVisible(h, worn, ctx);
  const w = PAPEL[h.cls];
  return pegadaDe(f) ** (1 - w) * aguanteDe(f) ** w;
}

/** Una pieza del arcón que le conviene, con lo que gana. */
export interface Consejo {
  slot: Slot;
  item: Item;
  /** Lo que gana por su papel (0,05 = un 5 %). */
  gain: number;
}

/**
 * El consejo del arcón por la ficha (con Beta): cada pieza guardada, solo a quien más gana con ella
 * por su papel, y a cada uno, como mucho una por ranura; solo si gana un 5 % o más. Las ventajas
 * que no se cuentan en cifras (Alerta, Amparo) no cuentan aquí.
 */
export function consejoFicha(
  heroes: readonly (Pick<Hero, 'id'> & Quien)[],
  stock: readonly Item[],
  ctx: FichaCtx = {},
): Map<string, Consejo[]> {
  const pairs: (Consejo & { hero: string })[] = [];
  for (const h of heroes) {
    const now = valorPapel(h, h.worn, ctx);
    for (const it of stock) {
      if (!it.kind || it.kind === 'tesoro') continue;
      const slot = slotOf(it);
      if (!slot) continue;
      const gain = valorPapel(h, { ...h.worn, [slot]: it }, ctx) / now - 1;
      if (gain >= CONSEJO_MIN) pairs.push({ hero: h.id, slot, item: it, gain });
    }
  }
  pairs.sort((a, b) => b.gain - a.gain || a.hero.localeCompare(b.hero));
  const out = new Map<string, Consejo[]>();
  const used = new Set<string>();
  const filled = new Set<string>();
  for (const p of pairs) {
    if (used.has(p.item.id) || filled.has(`${p.hero}:${p.slot}`)) continue;
    used.add(p.item.id);
    filled.add(`${p.hero}:${p.slot}`);
    out.set(p.hero, [...(out.get(p.hero) ?? []), { slot: p.slot, item: p.item, gain: p.gain }]);
  }
  return out;
}

/**
 * Lo que da una pieza en la pelea, en su ranura, a quien mejor le va (el arcón no sabe quién se la
 * pondrá): lo que cambia cada cifra de un héroe de nivel 1 con 5 en todo al ponérsela.
 */
export function piezaDa(it: Item): Readonly<Partial<Record<Cifra, number>>> {
  let da = DA.get(it);
  if (!da) {
    da = cuentaPieza(it);
    DA.set(it, da);
  }
  return da;
}

/**
 * Lo ya contado de cada pieza (no cambia: la partida no toca un objeto, pone otro). Son unas veinte
 * fichas enteras por pieza, y el arcón las pedía varias veces por casilla.
 */
const DA = new WeakMap<Item, Readonly<Partial<Record<Cifra, number>>>>();

function cuentaPieza(it: Item): Partial<Record<Cifra, number>> {
  const slot = slotOf(it);
  const out: Partial<Record<Cifra, number>> = {};
  if (!slot) return out;
  // Un arma, solo a quien la puede llevar y frente a la misma sin bonos (lo suyo va aparte).
  const arma = armaDeObjeto(it);
  for (const cls of Object.keys(PAPEL) as ClassId[]) {
    if (arma && !ARMAS_DE[cls].includes(arma)) continue;
    const ref: Quien = {
      cls,
      serie: arma ?? ARMAS_DE[cls][0]!,
      lvl: 1,
      attrs: { F: 5, D: 5, M: 5 },
      traits: [],
    };
    const sin = combatStats(ref, {});
    const con = combatStats(ref, { [slot]: it });
    for (const c of CIFRAS) {
      const v = num(con, c) - num(sin, c);
      if (Math.abs(v) > 1e-9 && Math.abs(v) > Math.abs(out[c] ?? 0)) out[c] = v;
    }
  }
  return out;
}

/**
 * Para qué sirve cada atributo en la pelea, según la clase (las cifras que mueve): se pregunta a
 * la ficha con un héroe de 8 en todo (lejos de la media y de los topes).
 */
export function atributoSirve(cls: ClassId): Record<AttrId, Cifra[]> {
  const d = desglose({ cls, lvl: 1, attrs: { F: 8, D: 8, M: 8 }, traits: [] }, {});
  const de = (a: AttrId) =>
    CIFRAS.filter((c) => d[c].some((p) => p.fuente.k === 'attr' && p.fuente.a === a));
  return { F: de('F'), D: de('D'), M: de('M') };
}

/** Lo que cambia en la pelea un punto más de un atributo (el entreno). */
export function subeEnPelea(
  h: Quien,
  a: AttrId,
  ctx: FichaCtx = {},
): Partial<Record<Cifra, number>> {
  const antes = fichaVisible(h, h.worn, ctx);
  const up = { ...h, attrs: { ...h.attrs, [a]: h.attrs[a] + 1 } };
  const despues = fichaVisible(up, h.worn, ctx);
  const out: Partial<Record<Cifra, number>> = {};
  for (const c of CIFRAS) {
    const v = num(despues, c) - num(antes, c);
    if (Math.abs(v) >= REDONDEO[c] / 2) out[c] = v;
  }
  return out;
}
