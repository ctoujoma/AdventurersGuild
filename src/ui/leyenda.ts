/**
 * La leyenda «Qué para qué» y las notas de la primera vez (T3.3, segunda parte; maquetas aprobadas
 * en `docs/maquetas/combate-intenciones/`, láminas g y g2): qué intenciones hay por familia (su
 * color), qué botón de los héroes para cada una y cuál lleva el grupo. Todo sale de los datos
 * (`MOVES`, `RESPUESTAS`, `CLASES`): un movimiento o una respuesta nueva entra sola. Solo con Beta.
 *
 * **Notas de la primera vez:** una por familia (el color, que es lo que se aprende), salvo la
 * barrera, que va aparte porque no se para: se rompe (con la Bola de fuego). Se recuerda en este
 * navegador cuáles ha visto (`jarro:combate-visto`), como los ajustes; Ajustes › «Repetir
 * tutoriales» › «Combate» las vuelve a enseñar.
 */
import { ATK_ICON, FAMILY_HEX, RESP_ICON, intentIcon, type IconId } from '../art/intenciones';
import { CLASES, type AtaqueId, type RespuestaId } from '../core/clases';
import type { FightUnit } from '../core/fight';
import { MOVES, type Counter, type MoveFamily, type MoveId } from '../core/movimientos';
import type { ClassId } from '../core/party';
import { t } from '../textos';

/** Las familias de la leyenda, en su orden (el golpe de siempre no avisa: no va). */
export const LEGEND_FAMS: readonly MoveFamily[] = [
  'uno',
  'area',
  'corte',
  'veneno',
  'botin',
  'furia',
];

/** Un botón de los héroes que para algo: una respuesta o un ataque que también responde. */
export interface Boton {
  kind: 'respuesta' | 'ataque';
  id: RespuestaId | AtaqueId;
}

/** Qué botón es cada gancho de `MOVES` (`marcar` es el Tiro certero contra el que huye). */
const COUNTER_BTN: Readonly<Record<Counter, Boton>> = {
  interponerse: { kind: 'respuesta', id: 'interponerse' },
  esquivar: { kind: 'respuesta', id: 'esquivar' },
  escudo_arcano: { kind: 'respuesta', id: 'escudo_arcano' },
  purificar: { kind: 'respuesta', id: 'purificar' },
  tiro_certero: { kind: 'respuesta', id: 'tiro_certero' },
  marcar: { kind: 'respuesta', id: 'tiro_certero' },
  punalada: { kind: 'ataque', id: 'punalada' },
  bola: { kind: 'ataque', id: 'bola' },
};

const ALL_MOVES = Object.keys(MOVES) as MoveId[];

/** Los movimientos de una familia (en el orden del repertorio). */
export const movesOf = (fam: MoveFamily): MoveId[] =>
  ALL_MOVES.filter((m) => MOVES[m].family === fam);

/** Los botones que paran, cortan o rompen un movimiento (sin repetir). */
export function botonesDe(move: MoveId): Boton[] {
  const m = MOVES[move];
  const out: Boton[] = [];
  for (const c of [...m.para, ...m.corta, ...m.rompe]) {
    const b = COUNTER_BTN[c];
    if (!out.some((x) => x.id === b.id)) out.push(b);
  }
  return out;
}

/** Los botones que paran algo de una familia (de todos sus movimientos, sin repetir). */
export function botonesFam(fam: MoveFamily): Boton[] {
  const out: Boton[] = [];
  for (const m of movesOf(fam))
    for (const b of botonesDe(m)) if (!out.some((x) => x.id === b.id)) out.push(b);
  return out;
}

/** La clase que lleva un botón (la primera que lo tiene en su abanico). */
export function claseDe(b: Boton): ClassId | undefined {
  return (Object.keys(CLASES) as ClassId[]).find((c) =>
    b.kind === 'respuesta'
      ? CLASES[c].respuestas.some((r) => r.id === b.id)
      : CLASES[c].ataques.some((a) => a.id === b.id),
  );
}

/** El nombre y el icono de un botón. */
export function botonVista(b: Boton): { name: string; icon: IconId } {
  return b.kind === 'respuesta'
    ? {
        name: t(`peleas.respuestas.${b.id}.nombre`),
        icon: RESP_ICON[b.id as RespuestaId],
      }
    : { name: t(`peleas.habilidades.${b.id}.nombre`), icon: ATK_ICON[b.id as AtaqueId] };
}

/** Los botones que lleva el grupo (ids de ataques y respuestas de los que siguen en pie). */
export function botonesDelGrupo(heroes: readonly FightUnit[]): Set<string> {
  const out = new Set<string>();
  for (const h of heroes) {
    if (h.hp <= 0) continue;
    if (h.ability) out.add(h.ability);
    if (h.response) out.add(h.response);
  }
  return out;
}

/** La nota de la primera vez de un movimiento: la de su familia, o la suya (la barrera). */
export const leccionDe = (move: MoveId): string =>
  move === 'barrera' ? 'barrera' : MOVES[move].family;

/** Las notas que hay (para Ajustes y los tests). */
export const LECCIONES: readonly string[] = [
  ...new Set(ALL_MOVES.filter((m) => MOVES[m].family !== 'golpe').map(leccionDe)),
];

/** El color de una nota (el de su familia). */
export const colorLeccion = (k: string): string =>
  FAMILY_HEX[k === 'barrera' ? 'area' : (k as MoveFamily)];

// ---------- Lo visto (en este navegador) ----------

const KEY = 'jarro:combate-visto';

/** Las notas de la primera vez que ya ha visto. */
export function leccionesVistas(): Set<string> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown;
    return new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

/** Apunta una nota como vista. */
export function verLeccion(k: string): void {
  const s = leccionesVistas();
  if (s.has(k)) return;
  s.add(k);
  try {
    localStorage.setItem(KEY, JSON.stringify([...s]));
  } catch {
    /* sin almacenamiento: se vuelve a ver la próxima vez */
  }
}

/** Ajustes › «Repetir tutoriales» › «Combate»: las notas vuelven a salir. */
export function olvidarLecciones(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nada */
  }
}

/** Una nota de la primera vez, lista para pintarla: la intención que la ha hecho saltar. */
export interface Leccion {
  key: string;
  move: MoveId;
  /** Su nombre propio, si lo tiene (el aliento de la dragona). */
  name?: string;
  /** Quién la lanza (para el texto). */
  from: string;
}

/**
 * La primera intención de los enemigos cuya nota aún no se ha visto (o nada). `seen`: las vistas.
 * Se mira a cada fotograma: barato (unos pocos enemigos).
 */
export function leccionNueva(
  foes: readonly FightUnit[],
  seen: ReadonlySet<string>,
): Leccion | null {
  for (const f of foes) {
    const i = f.intent;
    if (!i || f.hp <= 0 || MOVES[i.move].family === 'golpe') continue;
    const key = leccionDe(i.move);
    if (!seen.has(key))
      return { key, move: i.move, ...(i.name ? { name: i.name } : {}), from: f.id };
  }
  return null;
}

/** El icono de la intención de una nota. */
export const iconLeccion = (l: Pick<Leccion, 'move' | 'name'>): IconId => intentIcon(l);

// ---------- Las intenciones vistas (el Bestiario: en sombra hasta haberlas visto) ----------

const SEEN_KEY = 'jarro:intenciones-vistas';
let vistas: Set<string> | null = null;

/**
 * Las intenciones que ha visto en una pelea (en este navegador): `<ficha>:<movimiento>` por
 * enemigo y `*:<movimiento>` las de cualquiera.
 */
export function intencionesVistas(): Set<string> {
  if (vistas) return vistas;
  try {
    const v = JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]') as unknown;
    vistas = new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    vistas = new Set();
  }
  return vistas;
}

/** Apunta las intenciones que se ven ahora (a cada fotograma: solo escribe si hay alguna nueva). */
export function apuntarIntenciones(foes: readonly FightUnit[]): void {
  const s = intencionesVistas();
  let nuevo = false;
  for (const f of foes) {
    const m = f.intent?.move;
    if (!m || MOVES[m].family === 'golpe') continue;
    for (const k of [`*:${m}`, ...(f.foe ? [`${f.foe}:${m}`] : [])])
      if (!s.has(k)) {
        s.add(k);
        nuevo = true;
      }
  }
  if (!nuevo) return;
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify([...s]));
  } catch {
    /* sin almacenamiento */
  }
}
