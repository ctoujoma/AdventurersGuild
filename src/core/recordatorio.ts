/**
 * Recordatorios de las historias a medias: su encargo no caduca, pero en el tablón se olvida (y la
 * siguiente historia no llega hasta acabarla). Tras unos días sin mandar a nadie, el cliente vuelve
 * a escribir; la carta se abre sola como las demás (`core/cartas.ts`).
 *
 * Para no agobiar: una al día como mucho y ninguna con otra carta por leer, sin nadie libre en casa
 * o con la historia callada desde la carta. No gasta dados.
 */
import { CRONISTA } from '../data/chains';
import { clientLabelMsg } from '../data/quests';
import { RECUERDA_CADA, RECUERDA_TRAS } from './balance';
import { cartaPorAbrir, esRecordatorio, historiaDe } from './cartas';
import { CHAIN_EXPIRES, chainDef } from './chains';
import type { DawnEvent, GameState, Quest } from './model';
import { isBeta } from './motor/beta';
import { tutorialOn } from './tutorial';
import { msg } from '../textos';

/** Días que lleva un paso en el tablón (descuenta uno cada noche, también en partidas viejas). */
const espera = (q: Quest) => CHAIN_EXPIRES - q.expires;

function toca(s: GameState, q: Quest): boolean {
  if (!q.chain || (q.chain.id === CRONISTA.id && !isBeta())) return false;
  const cs = s.chains?.find((c) => c.id === q.chain!.id);
  if (cs?.status !== 'activa' || cs.callada) return false;
  return q.recordado === undefined
    ? espera(q) >= RECUERDA_TRAS
    : s.day - q.recordado >= RECUERDA_CADA;
}

/** Al amanecer: si alguna historia lleva días parada, su recordatorio. Muta `s`. */
export function recuerdaHistorias(s: GameState, events: DawnEvent[]): void {
  if (tutorialOn(s) || cartaPorAbrir(s)) return;
  if (!s.heroes.some((h) => h.status === 'ok' && !h.guard)) return;
  // La que más tiempo lleva sin que se hable de ella.
  const callan = (q: Quest) => (q.recordado === undefined ? espera(q) : s.day - q.recordado);
  const q = s.quests.filter((x) => toca(s, x)).sort((a, b) => callan(b) - callan(a))[0];
  if (!q) return;
  q.recordado = s.day;
  const def = chainDef(q.chain!.id);
  const cliente = clientLabelMsg(def.client);
  // Uno por historia: el de antes sobra.
  s.reports = s.reports.filter((r) => !(esRecordatorio(r) && historiaDe(r)?.id === def.id));
  s.reports.unshift({
    id: `r${s.uid++}`,
    day: s.day,
    title: def.name,
    heroIds: [],
    who: cliente,
    outcome: 'Éxito',
    heading: msg('historias.recordatorio.titulo', { cliente }),
    body: [
      msg(`historias.recordatorio.cartas.${def.id}`),
      msg('historias.recordatorio.paso', { titulo: q.title }),
    ],
    chips: [
      {
        t: msg('historias.paso.chip_avance', {
          historia: def.name,
          n: q.chain!.step,
          de: def.steps.length,
        }),
        k: 'info',
      },
    ],
    read: false,
  });
  events.push({ t: msg('historias.recordatorio.aviso', { cliente, titulo: q.title }) });
}
