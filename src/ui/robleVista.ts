/**
 * Lo que enseña la ventana de El Roble (`RobleVentana.tsx`), sin pintarlo: cómo está cada nodo para
 * la sala, por qué está parada, por dónde va la historia del cronista y lo que tarda la cola. Las
 * reglas son de `core/roble.ts`; aquí solo se leen.
 */
import { ARBOLES, investigado, llegado, visible, type Nodo, type RamaId } from '../core/arboles';
import { ROBLE_COLA } from '../core/balance';
import { esDelCronista } from '../core/cronista';
import type { GameState } from '../core/model';
import type { ClassId } from '../core/party';
import { nivelRoble, plantaDe, precioDe, quedan, ritmo, robleDe } from '../core/roble';
import { CRONISTA } from '../data/chains';
import { t, type Txt } from '../textos';
import type { Ranura } from './HeroHabilidades';

/**
 * Cómo se abre: la clase y, si se quiere, la rama y el nodo ya elegido. Con `vuelve` (se viene de la
 * ficha de un héroe), una flecha con su cara lleva a su ficha, con esa ranura marcada.
 */
export interface RobleEntrada {
  cls: ClassId;
  rama?: RamaId;
  /** Id del nodo (`core/arboles.ts`). */
  nodo?: string;
  vuelve?: { heroId: string; ranura?: Ranura };
}

/**
 * Cómo está un nodo para la sala. `oculto`: nadie de la clase ha llegado a su nivel; `secreto`:
 * falta su pergamino; `planta`: pide El Roble a más nivel; `puede`: se puede investigar (si hay
 * cronista, sitio en la cola y con qué pagarlo: eso lo dice `porQueNo`).
 */
export type EstadoRoble =
  'hecho' | 'curso' | 'cola' | 'puede' | 'planta' | 'oculto' | 'secreto' | 'pronto';

/** El mismo manejo en la otra rama: se investiga una vez. */
const gemeloDe = (n: Nodo) => (n.k === 'maestria' ? n.gemelo : undefined);

export function estadoRoble(s: GameState, n: Nodo): EstadoRoble {
  if (n.k === 'pronto') return 'pronto';
  if (!n.requisitos.some((r) => r.k === 'investigado') || investigado(n, s.arbol)) return 'hecho';
  const i = robleDe(s).cola.findIndex((x) => x.id === n.id || x.id === gemeloDe(n));
  if (i >= 0) return i ? 'cola' : 'curso';
  if (!llegado(n, s.arbol ?? VACIO)) return 'oculto';
  if (!visible(n, s.arbol)) return 'secreto';
  return nivelRoble(s) < plantaDe(n) ? 'planta' : 'puede';
}

/** Sin árbol guardado nadie ha llegado a nada (`llegado` sin estado diría que sí: es de pruebas). */
const VACIO = { investigado: {}, pergaminos: [] };

/** Los nodos que investiga la sala (sin los de salida ni los que aún no existen). */
export const deSala = (cls: ClassId, rama?: RamaId): Nodo[] =>
  ARBOLES[cls].filter((n) => n.rama && n.k !== 'pronto' && (!rama || n.rama === rama));

/** Cuántos lleva investigados, de cuántos. */
export function cuenta(s: GameState, cls: ClassId, rama?: RamaId): { n: number; de: number } {
  // (De toda la clase, un manejo repetido cuenta una vez.)
  const xs = deSala(cls, rama).filter(
    (n, i, ys) => rama || !ys.slice(0, i).some((y) => y.id === gemeloDe(n)),
  );
  return { n: xs.filter((x) => investigado(x, s.arbol)).length, de: xs.length };
}

/** Por dónde va «Rescatar al cronista», para llevar a ella. */
export type Historia =
  | { k: 'carta' }
  | { k: 'tablon'; quest: string; titulo: Txt }
  | { k: 'fuera'; mission: string; titulo: Txt }
  | { k: 'vuelve'; dias: number };

export function historiaCronista(s: GameState): Historia {
  const q = s.quests.find(esDelCronista);
  if (q) return { k: 'tablon', quest: q.id, titulo: q.title };
  const m = s.missions.find((x) => esDelCronista(x.quest));
  if (m) return { k: 'fuera', mission: m.id, titulo: m.quest.title };
  const cs = s.chains?.find((c) => c.id === CRONISTA.id);
  if (cs?.vuelve !== undefined) return { k: 'vuelve', dias: Math.max(1, cs.vuelve - s.day) };
  return { k: 'carta' };
}

/** Por qué la sala no investiga nada (null: en marcha o lista). */
export type Parada = { k: 'ruina' } | { k: 'cronista'; historia: Historia };

export function parada(s: GameState): Parada | null {
  if (nivelRoble(s) < 1) return { k: 'ruina' };
  if (!robleDe(s).cronista) return { k: 'cronista', historia: historiaCronista(s) };
  return null;
}

/** Los días que tardaría un nodo al ritmo de ahora (sin cronista, a ritmo normal). */
export const diasDe = (s: GameState, n: Pick<Nodo, 'nivel' | 'k'>): number =>
  precioDe(n).need / (ritmo(s) || 1);

/** Los días que faltan para acabar cada una de la cola, en orden (null: parada). */
export function esperas(s: GameState): (number | null)[] {
  const v = ritmo(s);
  let total = quedan(s) ?? 0;
  return robleDe(s).cola.map((x, i) => {
    if (v <= 0) return null;
    if (i) total += x.need / v;
    return total;
  });
}

/** Lo hecho de la que se investiga (0–1). */
export function hecho(s: GameState): number {
  const r = robleDe(s);
  const x = r.cola[0];
  return x ? Math.min(1, r.hecho / x.need) : 0;
}

/** Cuántas esperan y cuántas caben. */
export const enEspera = (s: GameState) => ({
  n: Math.max(0, robleDe(s).cola.length - 1),
  de: ROBLE_COLA,
});

/** «Medio día», «1 día», «2 días y medio»: de medio en medio día, hacia arriba. */
export function diasTexto(d: number): string {
  const medios = Math.max(1, Math.ceil(d * 2 - 1e-6));
  if (medios === 1) return t('roble.ventana.medio_dia');
  return t('roble.ventana.dias', { n: Math.floor(medios / 2), medio: medios % 2 === 1 });
}

/** Con qué se abre desde la sala: la clase de lo que se investiga o, si no, la primera con algo. */
export function entradaDeSala(s: GameState): RobleEntrada {
  const clases = Object.keys(ARBOLES) as ClassId[];
  const id = robleDe(s).cola[0]?.id;
  const curso = id && clases.flatMap((c) => ARBOLES[c]).find((n) => n.id === id);
  if (curso) return { cls: curso.cls, ...(curso.rama ? { rama: curso.rama } : {}) };
  for (const cls of clases) {
    const n = deSala(cls).find((x) => estadoRoble(s, x) === 'puede');
    if (n) return { cls, rama: n.rama! };
  }
  return { cls: clases[0]! };
}
