/**
 * El arcón del gremio: lo que se guarda y no lleva puesto nadie, en dos baldas (el equipo y los
 * tesoros), cada una con su tope. La armería lo amplía: cada hueco, según su nivel
 * (`ARCON_STORE`; también mientras se amplía o se mueve); sin ella, cabe poco (`ARCON_BASE`). Lo que no cabe se vende al anochecer, lo
 * que menos vale primero (con el oro, al tope de la cámara como siempre). Lo que lleva candado, lo
 * último: solo si con lo demás no basta (si no, con candados cabría todo sin ampliar).
 */
import { ARCON_BASE, ARCON_STORE, byLevel } from './balance';
import { priceOf } from './gear';
import type { Building, DawnEvent, GameState, Item } from './model';
import { earn } from './vault';
import { msg } from '../textos';

export type Shelf = 'equipo' | 'tesoro';
export const SHELVES: readonly Shelf[] = ['equipo', 'tesoro'];

/** En qué balda va: lo que solo se vende (o sin tipo, de partidas viejas), con los tesoros. */
export const shelfOf = (it: Item): Shelf =>
  !it.kind || it.kind === 'tesoro' ? 'tesoro' : 'equipo';

/** Lo que cabe en una balda: lo de siempre más lo de cada hueco de la armería. */
export function arconCap(b: Building, shelf: Shelf): number {
  let n: number = ARCON_BASE[shelf];
  for (const r of b.rooms) {
    // Lo guardado no se pierde por mover la sala: solo no cuenta la que aún se está levantando.
    if (r.type !== 'armeria' || r.works?.kind === 'build') continue;
    const size = r.works?.from ?? r;
    n += size.w * size.h * byLevel(ARCON_STORE[shelf], r.level);
  }
  return n;
}

/** Lo que hay en una balda. */
export const arconUse = (s: GameState, shelf: Shelf) =>
  s.inventory.filter((it) => shelfOf(it) === shelf).length;

/** Lo que sobra en cada balda: lo que menos vale primero (lo que se vendería esta noche). */
export function arconExtra(s: GameState): Item[] {
  const out: Item[] = [];
  for (const shelf of SHELVES) {
    const list = s.inventory.filter((it) => shelfOf(it) === shelf);
    const extra = list.length - arconCap(s.building, shelf);
    if (extra <= 0) continue;
    out.push(
      ...[...list]
        .sort((a, b) => Number(!!a.candado) - Number(!!b.candado) || priceOf(a) - priceOf(b))
        .slice(0, extra),
    );
  }
  return out;
}

/** Al anochecer: lo que no cabe se vende (con su aviso en la carta). Muta `s`. */
export function stepArcon(s: GameState, events: DawnEvent[]): void {
  const extra = arconExtra(s);
  if (!extra.length) return;
  const ids = new Set(extra.map((it) => it.id));
  const gold = extra.reduce((a, it) => a + priceOf(it), 0);
  s.inventory = s.inventory.filter((it) => !ids.has(it.id));
  earn(s, gold);
  events.push({
    t: msg('partida.noche.arcon', {
      n: extra.length,
      oro: gold,
    }),
    k: 'warn',
  });
}
