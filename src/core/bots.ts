/**
 * Los BOT de la Comarca (`docs/palomar.md`): gremios de los pueblos del juego que acompañan en el tablón
 * mientras hay poca gente. Las cifras salen solo del mes y del día (en hora universal): son iguales para
 * todos, sin servidor. No ocupan puesto ni se llevan copa. Los nombres y su historia, en `tablon.bots`.
 */
import { hashString } from './rng';
import type { Cifras, Cual } from './temporada';
import type { CrestSymbol } from '../data/custom';

export interface Bot {
  id: string;
  simbolo: CrestSymbol;
  /** Lo que suele llevar al acabar el mes: el más alto, menos que un buen mes de verdad. */
  mes: Cifras;
}

const bot = (
  id: string,
  simbolo: CrestSymbol,
  fama: number,
  jefes: number,
  asaltos: number,
  encargos: number,
): Bot => ({ id, simbolo, mes: { fama, jefes, asaltos, encargos } });

/** En escalera, para que quien empieza adelante a alguien el primer día y arriba quede uno que cuesta. */
export const BOTS = {
  sierra: bot('sierra', 'espada', 1500, 4, 7, 120),
  valdeloro: bot('valdeloro', 'llave', 1080, 1, 12, 142),
  penalta: bot('penalta', 'estrella', 780, 6, 2, 60),
  faroleros: bot('faroleros', 'luna', 560, 2, 9, 71),
  salineros: bot('salineros', 'llave', 400, 1, 5, 46),
  carbonera: bot('carbonera', 'dragon', 285, 3, 3, 28),
  juncal: bot('juncal', 'luna', 200, 2, 1, 33),
  barqueras: bot('barqueras', 'estrella', 140, 0, 10, 19),
  sanvela: bot('sanvela', 'jarra', 95, 1, 4, 9),
  hondogris: bot('hondogris', 'dragon', 62, 1, 6, 12),
  nevaza: bot('nevaza', 'espada', 38, 0, 1, 6),
  ranas: bot('ranas', 'jarra', 20, 0, 2, 4),
} as const satisfies Record<string, Bot>;
export type BotId = keyof typeof BOTS;

/** Quién sale antes si no hacen falta todos: repartidos por la escalera. */
const TURNO: readonly BotId[] = [
  ...(['faroleros', 'ranas', 'sierra', 'juncal', 'carbonera', 'barqueras'] as const),
  ...(['valdeloro', 'hondogris', 'penalta', 'sanvela', 'salineros', 'nevaza'] as const),
];
/** Las filas que se llenan entre todos. */
export const FILAS = 12;

const DIA = 86_400_000;
/** De 0 a 1, siempre el mismo para el mismo texto. */
const azar = (s: string) => (Math.imul(hashString(s), 0x9e3779b1) >>> 0) / 2 ** 32;

/** Lo que lleva un BOT en lo que va de mes: un poco más cada día, unos días más que otros. */
export function llevaBot(id: BotId, cual: Cual, ahora: number): number {
  const d = new Date(ahora);
  const mes = d.toISOString().slice(0, 7);
  const [de, hasta] = [
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth()),
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1),
  ];
  const dias = Math.round((hasta - de) / DIA);
  let [va, todo] = [0, 0];
  for (let i = 1; i <= dias; i++) {
    const x = 0.4 + 1.2 * azar(`${id} ${cual} ${mes} ${i}`);
    todo += x;
    if (i <= d.getUTCDate()) va += x;
  }
  // (Y unos meses mejor que otros.)
  const meta = BOTS[id].mes[cual] * (0.88 + 0.24 * azar(`${id} ${mes}`));
  return Math.round((meta * va) / todo);
}

/** Los BOT que faltan para llenar la lista, con lo que llevan (los que aún no llevan nada no salen). */
export function botsPara(
  cual: Cual,
  deVerdad: number,
  ahora: number,
): { id: BotId; valor: number }[] {
  return TURNO.map((id) => ({ id, valor: llevaBot(id, cual, ahora) }))
    .filter((b) => b.valor > 0)
    .slice(0, Math.max(0, FILAS - deVerdad))
    .sort((a, b) => b.valor - a.valor);
}
