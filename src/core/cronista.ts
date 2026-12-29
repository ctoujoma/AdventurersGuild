/**
 * «Rescatar al cronista» (ver `docs/sala-arbol.md`, tanda 2): sin cronista, El Roble no investiga.
 * Con la sala arreglada sale la carta que fray Ovidio escribió a Fausto (al cerrar la nota del tío o,
 * si no se lee, al amanecer) y el primer paso va al tablón; el segundo
 * acaba con la pelea contra el Archivero. Si sale bien, el fraile se queda en El Roble; si un paso
 * sale mal, vuelve al tablón a los pocos días, igual de difícil (sin él la sala está parada).
 *
 * Va por las cadenas de siempre (`GameState.chains`, `chainQuest`), pero aparte de las de los
 * clientes: ni espera a la que esté en marcha ni la frena. Todo con Beta; sin ella no llega nada.
 */
import { CRONISTA } from '../data/chains';
import { clientLabelMsg } from '../data/quests';
import { CRONISTA_MANA, CRONISTA_VUELVE } from './balance';
import { chainQuest } from './chains';
import { emptyStats } from './feats';
import type { DawnEvent, GameState, Quest, Report } from './model';
import { isBeta } from './motor/beta';
import { nivelRoble, robleDe, type Cronista } from './roble';
import type { Rng } from './rng';
import { msg, t } from '../textos';

/** Quién es: siempre el mismo (no es un trabajador: ni cobra ni ocupa cama). */
const fray = (): Cronista => ({
  name: t('roble.cronista.nombre'),
  sex: 'm',
  seed: 'fray-ovidio',
  skill: CRONISTA_MANA,
});

export const esDelCronista = (q: Pick<Quest, 'chain'>) => q.chain?.id === CRONISTA.id;

/** El Roble está arreglado y sin cronista (lo que avisa la nota del tío y trae la carta). */
export const faltaCronista = (s: GameState): boolean =>
  isBeta() && nivelRoble(s) >= 1 && !robleDe(s).cronista;

/** La carta, la primera vez; tras salir mal, el paso otra vez cuando toca. */
export function offerCronista(s: GameState, rng: Rng, events: DawnEvent[]): void {
  if (!faltaCronista(s)) return;
  const cs = s.chains?.find((c) => c.id === CRONISTA.id);
  if (cs) {
    if (cs.vuelve === undefined || s.day < cs.vuelve) return;
    delete cs.vuelve;
    s.quests.push(chainQuest(s, rng, CRONISTA, cs.step, 0));
    events.push({
      t: msg('historias.cronista.vuelve', { titulo: CRONISTA.steps[cs.step]!.title }),
      k: 'good',
    });
    return;
  }
  (s.chains ??= []).push({ id: CRONISTA.id, step: 0, status: 'activa', twists: 0 });
  s.quests.push(chainQuest(s, rng, CRONISTA, 0, 0));
  const cliente = clientLabelMsg(CRONISTA.client);
  s.reports.unshift({
    id: `r${s.uid++}`,
    day: s.day,
    title: CRONISTA.name,
    heroIds: [],
    who: cliente,
    outcome: 'Éxito',
    heading: msg('historias.carta.titulo', { cliente }),
    body: [
      CRONISTA.intro,
      msg('historias.carta.primer_paso', { titulo: CRONISTA.steps[0]!.title }),
    ],
    chips: [
      { t: msg('historias.carta.chip_pasos', { n: CRONISTA.steps.length }), k: 'info' },
      { t: msg('historias.cronista.chip_premio'), k: 'good' },
    ],
    read: false,
  });
  events.push({
    t: msg('historias.carta.aviso', { cliente, historia: CRONISTA.name }),
    k: 'good',
  });
}

/** Tras volver de un paso: avanza, vuelve en unos días o trae al cronista. Muta `s`. */
export function advanceCronista(
  s: GameState,
  rng: Rng,
  q: Quest,
  r: Report,
  events: DawnEvent[],
): void {
  const cs = s.chains?.find((c) => c.id === CRONISTA.id);
  if (!cs || cs.status !== 'activa') return;
  const historia = CRONISTA.name;
  if (r.outcome === 'Fracaso' || r.outcome === 'Desastre') {
    cs.twists++;
    cs.vuelve = s.day + CRONISTA_VUELVE;
    r.body.push(msg('historias.cronista.mal', { dias: CRONISTA_VUELVE }));
    events.push({
      t: msg('historias.cronista.mal_aviso', { titulo: q.title, dias: CRONISTA_VUELVE }),
      k: 'bad',
    });
    return;
  }
  cs.step++;
  const next = CRONISTA.steps[cs.step];
  if (next) {
    s.quests.push(chainQuest(s, rng, CRONISTA, cs.step, 0));
    r.chips.push({
      t: msg('historias.paso.chip_avance', { historia, n: cs.step, de: CRONISTA.steps.length }),
      k: 'info',
    });
    events.push({ t: msg('historias.paso.avanza', { historia, titulo: next.title }), k: 'good' });
    return;
  }
  // El premio es él: ni oro, ni fama, ni planos aparte de la paga del encargo.
  cs.status = 'hecha';
  const stats = (s.stats ??= emptyStats());
  stats.chains = (stats.chains ?? 0) + 1;
  s.roble = { ...robleDe(s), cronista: fray() };
  r.heading = msg('historias.final.titulo');
  r.body.push(CRONISTA.ending);
  r.chips.push({ t: msg('historias.cronista.chip_final'), k: 'good' });
  events.push({ t: msg('historias.cronista.final'), k: 'good', big: true });
}
