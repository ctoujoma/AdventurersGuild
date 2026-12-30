/**
 * Modo prueba (oculto en Ajustes): atajos para ver lo que normalmente tarda días en llegar.
 * No forma parte de la partida normal ni del simulador.
 */
import { CHAINS, HISTORIAS } from '../data/chains';
import type { BossKind } from '../data/bosses';
import { INCIDENTS } from '../data/incidents';
import { nuevaBanda } from './raids';
import { DAY_SECONDS, DUSK, NIGHT_ROLL, rangoTope } from './balance';
import { activeChain, advanceChain, chainDef, fightRoster, offerChain } from './chains';
import { endDay, tick } from './game';
import { MESSENGER_EVENT } from './messenger';
import { startThief } from './thief';
import type { BossFight, GameState, Report } from './model';
import { Rng } from './rng';
import { ARBOLES } from './arboles';
import { PALOMAR_MAX, palomarDe } from './palomar';
import type { ClassId } from './party';
import { MORALE_LOW } from './party';
import { huntRooms } from './nightCat';
import { restless } from './nightmare';
import { active, maxOut, syncFac } from './rooms';
import { type Txt, msg, t } from '../textos';

export type Cheat =
  | 'oro'
  | 'fama'
  | 'curar'
  | 'obras'
  | 'asalto'
  | 'historia'
  | 'dias'
  | 'forastero'
  | 'ladron'
  | 'mensajero'
  | 'pesadilla'
  | 'gato'
  /** 4d: todo el árbol de cada clase, investigado (hasta que haya sala). */
  | 'arbol'
  /** El Palomar, un nivel más (del último, a la ruina otra vez). */
  | 'palomar';

/** Lleva el reloj a la hora de los sucesos de la noche (si aún no ha llegado) y da la noche por tirada. */
function toNight(s: GameState): GameState {
  const n = tick(s, NIGHT_ROLL * DAY_SECONDS);
  n.nights = { rolled: n.day, last: { ...(n.nights?.last ?? {}) } };
  return n;
}

/** Si el truco del ladrón saca al de día: si aún le da tiempo antes de que anochezca. */
const dayThief = (s: GameState) => (s.clock ?? 0) + INCIDENTS.ladron.secs < DUSK * DAY_SECONDS;

export function cheat(state: GameState, kind: Cheat): { state: GameState; note: string } {
  if (kind === 'dias') {
    let s = state;
    for (let i = 0; i < 3 && !s.over; i++) s = endDay(s);
    return { state: s, note: t('trucos.dias', { dia: s.day }) };
  }
  if (kind === 'ladron' && dayThief(state)) {
    // De día (si le da tiempo antes de que anochezca): el ladrón de la cámara, ahora mismo.
    if (state.incidents?.length) return { state, note: t('trucos.ya_incidente') };
    const vault = state.building.rooms.find((r) => r.type === 'tesoro' && active(r).level > 0);
    if (!vault) return { state, note: t('trucos.sin_camara') };
    const s = structuredClone(state);
    const from = s.clock ?? 0;
    const inc = { id: `inc${s.uid++}`, kind: 'ladron' as const, room: vault.id, from };
    s.incidents = [{ ...inc, until: from + INCIDENTS.ladron.secs }];
    return { state: s, note: t('trucos.ladron_dia') };
  }
  if (kind === 'ladron' || kind === 'mensajero') {
    // Ya de noche (a la hora del suceso, si aún es de día) y el suceso ahora mismo.
    const night = NIGHT_ROLL * DAY_SECONDS;
    const s = structuredClone((state.clock ?? 0) < night ? tick(state, night) : state);
    if (kind === 'mensajero') {
      if (s.messenger) return { state, note: t('trucos.ya_mensajero') };
      MESSENGER_EVENT.start(s, new Rng(`prueba-${s.day}-${s.uid}`));
      return { state: s, note: t('trucos.mensajero') };
    }
    if (s.incidents?.length) return { state, note: t('trucos.ya_incidente') };
    startThief(s);
    return { state: s, note: t('trucos.ladron') };
  }
  const s = structuredClone(state);
  const rng = new Rng(`prueba-${s.day}-${s.uid}`);
  switch (kind) {
    case 'oro':
      s.gold += 500;
      return { state: s, note: t('trucos.oro') };
    case 'fama':
      s.rep += 50;
      return { state: s, note: t('trucos.fama', { n: s.rep }) };
    case 'curar':
      for (const h of s.heroes)
        if (h.status === 'herido' || (h.hp ?? 1) < 1) {
          if (h.status === 'herido') h.status = 'ok';
          h.days = 0;
          h.hp = 1;
        }
      for (const h of s.heroes) if (h.status !== 'muerto') h.morale = 100;
      return { state: s, note: t('trucos.curar') };
    case 'obras':
      maxOut(s.building);
      syncFac(s);
      return { state: s, note: t('trucos.obras') };
    case 'asalto':
      s.raid = {
        day: s.day + 1,
        band: nuevaBanda(s, rng),
        strength: 8 + rangoTope(s.rep) * 5 + rng.int(0, 4),
        warned: true,
      };
      return { state: s, note: t('trucos.asalto') };
    case 'forastero': {
      // El forastero de la tormenta ahora mismo (sin esperar a la noche ni a la tormenta). Si no
      // hay caídos, cae el primero que esté en casa, para poder probarlo.
      if (!s.heroes.some((h) => h.status === 'muerto')) {
        const h = s.heroes.find((x) => x.status === 'ok');
        if (!h) return { state, note: t('trucos.sin_caidos') };
        h.status = 'muerto';
        delete h.worn;
        delete h.guard;
        delete h.job;
        s.fallen.unshift({
          id: h.id,
          name: h.name,
          epitaph: msg('trucos.epitafio', { dia: s.day }),
        });
      }
      s.stranger = { day: s.day, at: s.clock ?? 0 };
      return { state: s, note: t('trucos.forastero') };
    }
    case 'pesadilla': {
      // Si nadie está herido ni con la moral baja, se le baja al primero que duerma en casa.
      let h = restless(s)[0];
      if (!h) {
        const ok = s.heroes.find((x) => x.status === 'ok' && !x.guard);
        if (!ok) return { state, note: t('trucos.nadie_duerme') };
        ok.morale = Math.min(ok.morale, MORALE_LOW - 10);
        h = restless(s)[0];
        if (!h) return { state, note: t('trucos.sin_cama') };
      }
      const n = toNight(s);
      n.nightmare = { day: n.day, hero: h.id };
      return { state: n, note: t('trucos.pesadilla', { heroe: h.name }) };
    }
    case 'palomar': {
      const p = palomarDe(s);
      s.palomar = { ...p, abierto: true, nivel: (p.nivel + 1) % (PALOMAR_MAX + 1) };
      return { state: s, note: t('trucos.palomar', { n: s.palomar.nivel }) };
    }
    case 'arbol': {
      s.arbol = {
        pergaminos: s.arbol?.pergaminos ?? [],
        investigado: Object.fromEntries(
          (Object.keys(ARBOLES) as ClassId[]).map((c) => [c, ARBOLES[c].map((n) => n.id)]),
        ),
      };
      return { state: s, note: t('trucos.arbol') };
    }
    case 'gato': {
      const room = huntRooms(s)[0];
      if (!room) return { state, note: t('trucos.sin_despensa') };
      const n = toNight(s);
      n.nightCat = { day: n.day, room: room.id, n: 3 };
      return { state: n, note: t('trucos.gato') };
    }
    case 'historia': {
      const cs = activeChain(s);
      const events: { t: Txt }[] = [];
      if (!cs) {
        // La siguiente historia sin esperar a tener la fama.
        const next = CHAINS.find((c) => !(s.chains ?? []).some((x) => x.id === c.id));
        if (!next) return { state, note: t('trucos.sin_historias') };
        s.rep = Math.max(s.rep, next.rep);
        offerChain(s, rng, events);
        return { state: s, note: t('trucos.carta', { historia: next.name }) };
      }
      // Da por bueno el paso que está en el tablón y trae el siguiente.
      const q = s.quests.find((x) => x.chain?.id === cs.id);
      if (!q) return { state, note: t('trucos.en_camino') };
      s.quests = s.quests.filter((x) => x !== q);
      const r: Report = {
        id: `r${s.uid++}`,
        day: s.day,
        title: q.title,
        heroIds: [],
        who: msg('trucos.el_gremio'),
        outcome: 'Éxito',
        body: [msg('trucos.paso_bueno')],
        chips: [],
        read: true,
      };
      advanceChain(s, rng, q, r, events);
      const def = chainDef(cs.id);
      return {
        state: s,
        note:
          cs.status === 'hecha'
            ? t('trucos.terminada', { historia: def.name })
            : t('trucos.paso', { historia: def.name, n: cs.step + 1 }),
      };
    }
  }
}

/** Una pelea contra un jefe con los héroes que haya en casa, para verla sin esperar. */
export function testFight(s: GameState, boss: BossKind, won: boolean): BossFight | null {
  const heroes = s.heroes.filter((h) => h.status === 'ok').slice(0, 4);
  if (!heroes.length) return null;
  const chain = HISTORIAS.find((c) => c.steps.some((st) => st.boss === boss))!;
  const roster = fightRoster(heroes);
  if (!won && roster.length > 1) roster[roster.length - 1]!.fate = 'herido';
  return { boss, place: chain.steps.find((st) => st.boss === boss)!.place, won, heroes: roster };
}
