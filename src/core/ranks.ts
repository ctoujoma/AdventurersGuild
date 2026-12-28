/**
 * Los rangos del gremio y sus escalones, por fama: lo que abre cada rango (plantas nuevas y niveles
 * de sala, ver `FLOORS_BY_RANK` y `LEVEL_RANK` en `balance.ts`), el aviso del amanecer al subir y
 * los premios (usuario, 25 dic): al entrar en un rango, una pieza a elegir entre tres; en el
 * escalón II, una bolsa de oro; en el III, otra mayor y unos planos.
 */
import { GOALS } from '../data/goals';
import type { RoomType } from '../data/rooms';
import {
  BOLSA_GRADO,
  FAMA_ESTRENO,
  FLOORS_BY_RANK,
  LEVEL_RANK,
  QUIET_AFTER,
  PIEZA_RANGO,
  QUIET_FAME,
  RANGOS_ANTES,
  RANKS,
  WING_RANK,
  gradoDe,
  gradoMsg,
  gradoPaso,
  gradoRango,
  rankIndex,
  rankMsg,
} from './balance';
import { learnRecipe } from './crafting';
import { goalMsg } from './goals';
import { botin, clasesDe } from './hilos';
import type { DawnEvent, GameState, Item } from './model';
import { vezDe, versionDe } from './revanchas';
import { Rng } from './rng';
import { type Msg, idText, msg, t } from '../textos';

/** Lo que abre el rango `r`, dicho para el jugador: «la planta 5», «nivel 3 de la capilla»… */
export function rankOpens(r: number): Msg[] {
  const out: Msg[] = [];
  const floors = FLOORS_BY_RANK[r] ?? 0;
  const before = FLOORS_BY_RANK[r - 1] ?? floors;
  for (let f = before + 1; f <= floors; f++) out.push(msg('rangos.planta', { n: f }));
  for (const [type, levels] of Object.entries(LEVEL_RANK) as [RoomType, Record<number, number>][])
    for (const [level, need] of Object.entries(levels))
      if (need === r)
        out.push(msg('rangos.nivel', { n: level, sala: msg(`salas.salas.${type}.nombre`) }));
  if (r === WING_RANK) out.push(msg('rangos.patio'));
  // Los jefes vencidos, una versión más fuertes en sus guaridas.
  const vez = vezDe(RANKS[r]!.at);
  if (vez) out.push(msg('rangos.jefes', { n: versionDe(vez) }));
  return out;
}

/** Lo mismo, escrito (para la interfaz). */
export const rankUnlocks = (r: number): string[] => rankOpens(r).map((m) => t(m.k, m.p));

/** Lo que da un escalón: la pieza a elegir (I) o la bolsa, con planos o sin ellos (II, III…). */
export function premioDe(g: number): { pieza: true } | { oro: number; planos: boolean } {
  const paso = gradoPaso(g);
  if (paso === 1) return { pieza: true };
  return { oro: BOLSA_GRADO[gradoRango(g)]![paso === 2 ? 0 : 1], planos: paso >= 3 };
}

/** Tres piezas distintas de la calidad del rango. */
function tresPiezas(s: GameState, rango: number, rng: Rng): Item[] {
  const out: Item[] = [];
  const vistas = new Set<string>();
  for (let i = 0; i < 60 && out.length < 3; i++) {
    const g = botin(rng, PIEZA_RANGO[rango]!, clasesDe(s));
    const n = idText(g.name);
    if (vistas.has(n)) continue;
    vistas.add(n);
    out.push({ ...g, id: `i${s.uid++}` });
  }
  return out;
}

/** El premio de un escalón nuevo: la bolsa va a la caja; las piezas esperan a que se elija. */
function premia(s: GameState, g: number, rng: Rng, events: DawnEvent[]): void {
  const p = premioDe(g);
  if ('pieza' in p) {
    const rango = gradoRango(g);
    (s.premios ??= []).push({ rango, piezas: tresPiezas(s, rango, rng) });
    return;
  }
  s.gold += p.oro;
  const plan = p.planos ? learnRecipe(s, rng) : null;
  events.push({
    t: msg('rangos.escalon', {
      grado: gradoMsg(g),
      oro: p.oro,
      hay: !!plan,
      receta: plan ? msg(`recetas.recetas.${plan}.many`) : '',
    }),
    k: 'good',
    big: true,
  });
}

/** Se queda con una de las piezas del primer premio que espera. */
export function elegirPremio(s: GameState, i: number): void {
  const pieza = s.premios?.[0]?.piezas[i];
  if (!pieza) return;
  s.inventory.push(pieza);
  s.premios = s.premios!.slice(1);
}

/**
 * Las partidas de antes de la curva del 28 de diciembre, una vez, al cargarlas (usuario): al
 * principio del rango en el que estaban, sin perder nada de lo abierto; los premios de los escalones
 * ya cobrados (`grado`) no se repiten. Las de Cobre, cuya curva no cambia, se quedan como están.
 */
export function estrenaCurva(s: GameState): void {
  if (s.famaCurva) return;
  s.famaCurva = true;
  const r = RANGOS_ANTES.filter((at) => s.rep >= at).length - 1;
  if (r > 0) s.rep = RANKS[r]!.at;
  // Los objetivos de llegar a un rango piden lo nuevo.
  for (const g of s.goals?.active ?? []) {
    const d = GOALS.find((x) => x.id === g.id);
    if (d && 'have' in d && d.have === 'rep') Object.assign(g, { target: d.n, text: goalMsg(d) });
  }
}

/**
 * Las partidas de antes de los escalones, una vez, al cargarlas (usuario, 25 dic): la fama de más de
 * `FAMA_ESTRENO` baja hasta ahí (la de antes queda apuntada), y una carta cuenta los escalones, con
 * una sola pieza a elegir. Las de Cobre no han pasado ninguno: empiezan sin carta.
 */
export function estrenaGrados(s: GameState): void {
  if (s.grado !== undefined) return;
  const antes = s.rep;
  estrenaCurva(s);
  if (s.rep > FAMA_ESTRENO) {
    s.famaAntes = antes;
    s.rep = FAMA_ESTRENO;
  }
  s.grado = Math.max(gradoDe(s.rep), (s.rankSeen ?? 0) * 3);
  const rango = gradoRango(s.grado);
  if (s.over || rango === 0) return;
  s.premios = [
    {
      rango,
      piezas: tresPiezas(s, rango, new Rng(`escalones-${s.seed}`)),
      estreno: antes > s.rep ? { antes } : {},
    },
  ];
}

/**
 * Al amanecer, si el gremio ha subido de rango, lo cuenta con lo que se abre; y cada escalón nuevo
 * da su premio. Las partidas de antes, que no lo apuntaban, empiezan con el que tengan sin aviso.
 */
export function checkRank(s: GameState, events: DawnEvent[], rng: Rng): void {
  const r = rankIndex(s.rep);
  const g = gradoDe(s.rep);
  if (s.rankLost !== undefined && r >= s.rankLost) {
    events.push({
      t: msg('rangos.recupera', { rango: rankMsg(s.rankLost) }),
      k: 'good',
    });
    delete s.rankLost;
  }
  s.rankSeen ??= r;
  s.grado ??= g;
  if (r > s.rankSeen) {
    s.rankSeen = r;
    const opens = rankOpens(r);
    events.push({
      t: msg('rangos.sube', { rango: rankMsg(r), abre: opens, hay: opens.length > 0 }),
      k: 'good',
      big: true,
    });
  }
  while (s.grado < g) premia(s, ++s.grado, rng, events);
}

/**
 * Si pasan días sin nadie fuera de encargo, la comarca se olvida del gremio: la fama baja un poco
 * cada noche, sin caer más allá del rango de debajo del más alto alcanzado. Lo construido se
 * queda; lo nuevo de un rango perdido no se puede construir hasta recuperarlo (lo pide el rango).
 * Solo jugando: con el juego cerrado no pasa (lo decide quien llama).
 */
export function fadeFame(s: GameState, events: DawnEvent[]): void {
  const quiet = s.quiet ?? 0;
  if (quiet <= QUIET_AFTER) return;
  const before = rankIndex(s.rep);
  const floor = RANKS[Math.max(0, (s.rankSeen ?? before) - 1)]!.at;
  if (s.rep <= floor) return;
  if (quiet === QUIET_AFTER + 1)
    events.push({
      t: msg('rangos.olvido'),
      k: 'warn',
    });
  s.rep = Math.max(floor, s.rep - Math.max(1, Math.round(s.rep * QUIET_FAME)));
  const after = rankIndex(s.rep);
  if (after < before) {
    s.rankLost = Math.max(s.rankLost ?? 0, before);
    events.push({
      t: msg('rangos.baja', { rango: rankMsg(after), antes: rankMsg(before) }),
      k: 'bad',
    });
  }
}
