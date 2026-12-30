/**
 * La ficha de combate de un héroe para el duelo «con todo» (`core/duelo.ts`): su nivel, atributos,
 * rasgos y equipo de verdad, con la armería y el árbol de su taberna. Cada uno calcula la de los
 * suyos con la cuenta de siempre (`heroUnit`) y la manda ya hecha: el otro no necesita saber nada de
 * su partida. Al llegar se mira campo a campo. (Quien quiera trucarla, puede: esto es entre amigos.)
 */
import { ARMAS, ARMAS_DE, armaDe, type ArmaId } from './armas';
import { LIBRE, type ArbolState } from './arboles';
import { grupoMano } from './campo';
import { ATAQUES, RESPUESTAS } from './clases';
import type { Elegido } from './duelo';
import { heroUnit } from './ficha';
import { poderDe } from './fichaVista';
import type { Unit } from './fight';
import { EFECTOS } from './maestrias';
import type { GameState, Hero } from './model';
import type { ClassId } from './party';
import { equip } from './resolve';

export interface FichaDuelo {
  lvl: number;
  arma: ArmaId;
  /** Su Poder, el de su ficha en la taberna (para compararse; no cambia la pelea). */
  poder?: number;
  /** Su unidad, entera de vida y sin `id`, lado ni nombre (los pone el duelo). */
  u: Omit<Unit, 'id' | 'side' | 'name'>;
}

/** Lo que hace falta de la partida de un jugador. */
export type Casa = Pick<GameState, 'heroes' | 'fac'> & { arbol?: ArbolState };

/** El nivel de los de prueba y el rival de prácticas, a la altura de esos (sin nadie, el de serie). */
export const nivelMedio = (niveles: readonly number[], serie: number): number =>
  niveles.length ? Math.round(niveles.reduce((a, b) => a + b, 0) / niveles.length) : serie;

/** El equipo con la ficha de cada uno: los de la partida, la suya; los de prueba, a `nivel`. */
export function conFichas(equipo: readonly Elegido[], casa: Casa | null, nivel: number): Elegido[] {
  const suyo = (e: Elegido) => casa?.heroes.find((h) => h.id === e.quien?.id);
  const grupo = equip(
    equipo.map((e, i): Hero => {
      const h = suyo(e);
      if (h) return h;
      const mano = { cls: e.cls, lvl: nivel, ataque: e.ataque, respuesta: e.respuesta };
      return { ...grupoMano([{ ...mano, arma: e.arma }])[0]!, id: `prueba-${i}` };
    }),
    casa?.fac,
  );
  return equipo.map((e, i) => {
    const h = grupo[i]!;
    const arbol = suyo(e) ? casa?.arbol : LIBRE;
    const u = heroUnit(h, { ...(casa ? { fac: casa.fac } : {}), party: grupo, arbol }, 2);
    // Su hermano de armas, por su sitio en el equipo (si va).
    const su = u.hermano ? equipo.findIndex((x) => x.quien?.id === u.hermano) : -1;
    const arma = armaDe(h, h.worn?.arma).arma;
    const poder = poderDe(h, {
      ...(casa ? { fac: casa.fac } : {}),
      arbol,
    });
    const lista = { lvl: h.lvl, arma, poder, u: { ...u, hermano: String(su) } };
    // Pasa por el mismo filtro que la del otro: así es idéntica en los dos ordenadores.
    const ficha = fichaValida(lista, e.cls);
    return { ...e, ...(ficha ? { ficha } : {}) };
  });
}

const NUMEROS = [
  ...['max', 'hp', 'atk', 'def', 'every', 'cool', 'charge', 'charge2', 'rcharge', 'golpe'],
  ...['lento', 'dodge', 'crit', 'azar', 'shield', 'brace', 'mind', 'luck', 'miss', 'reflejo'],
  ...['splash', 'care', 'row'],
];
const SI_NO = ['escudo', 'ranged', 'sure', 'forward', 'vuelve'];
const LISTAS = ['despierta', 'mejoras', 'conArma', 'rasgos'];
const TOPE = 100_000;

/** La ficha que manda el otro, si está bien: solo los campos que se conocen, y con sentido. */
export function fichaValida(x: unknown, cls: ClassId): FichaDuelo | null {
  const f = x as {
    lvl?: unknown;
    arma?: unknown;
    poder?: unknown;
    u?: Record<string, unknown>;
  } | null;
  const u = f?.u;
  if (!f || !u || typeof u !== 'object' || typeof f.lvl !== 'number') return null;
  const arma = f.arma as ArmaId;
  if (arma !== 'punos' && !ARMAS_DE[cls].includes(arma)) return null;
  const out: Record<string, unknown> = { kind: cls };
  for (const k of NUMEROS) {
    const n = u[k];
    if (n === undefined) continue;
    if (typeof n !== 'number' || !Number.isFinite(n) || Math.abs(n) > TOPE) return null;
    out[k] = n;
  }
  for (const k of SI_NO) if (typeof u[k] === 'boolean') out[k] = u[k];
  for (const k of LISTAS) {
    const xs = u[k];
    if (xs === undefined) continue;
    if (!Array.isArray(xs) || xs.length > 60) return null;
    if (!xs.every((s) => typeof s === 'string' && s.length < 40)) return null;
    out[k] = xs;
  }
  if (typeof u.ability !== 'string' || !Object.hasOwn(ATAQUES, u.ability)) return null;
  if (typeof u.response !== 'string' || !Object.hasOwn(RESPUESTAS, u.response)) return null;
  out.ability = u.ability;
  out.response = u.response;
  if (u.ability2 !== undefined) {
    if (typeof u.ability2 !== 'string' || !Object.hasOwn(ATAQUES, u.ability2)) return null;
    out.ability2 = u.ability2;
  }
  if (u.efecto !== undefined) {
    if (typeof u.efecto !== 'string' || !Object.hasOwn(EFECTOS, u.efecto)) return null;
    out.efecto = u.efecto;
  }
  const tipo = ARMAS[arma].tipo;
  if (u.tipo !== undefined && tipo) out.tipo = tipo;
  if (typeof u.hermano === 'string' && /^[0-3]$/.test(u.hermano)) out.hermano = u.hermano;
  const [max, atk, def, every] = [out.max, out.atk, out.def, out.every] as (number | undefined)[];
  if (!(max! >= 1) || !(every! >= 0.1) || atk === undefined || def === undefined) return null;
  if (out.row !== 0 && out.row !== 1) return null;
  const { poder } = f;
  return {
    lvl: Math.max(1, Math.min(99, Math.round(f.lvl))),
    arma,
    ...(typeof poder === 'number' && poder >= 0 && poder <= TOPE
      ? { poder: Math.round(poder) }
      : {}),
    u: { ...out, hp: max, cool: out.cool ?? 0 } as FichaDuelo['u'],
  };
}
