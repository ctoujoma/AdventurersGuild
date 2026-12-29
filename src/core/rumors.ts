/**
 * Rumores de la barra: con el juego abierto, de vez en cuando se oye algo en el salón unos
 * segundos. Si se toca a tiempo, sale un encargo especial con mejor paga y botín bueno o
 * legendario; si no, se pierde y no pasa nada. Los textos están en `data/rumors.ts`.
 */
import { botin, clasesDe } from './hilos';
import { placeMsg } from '../data/places';
import { RUMORS } from '../data/rumors';
import {
  DAY_SECONDS,
  DUSK,
  RUMOR_EVERY,
  RUMOR_FROM_DAY,
  RUMOR_LEGEND,
  RUMOR_MIN_PAY,
  RUMOR_PAY,
  RUMOR_SECS,
  rangoEncargos,
} from './balance';
import { generateQuest, homeFight, homePower } from './generate';
import type { ChipKind, GameState, Quest } from './model';
import { Rng } from './rng';
import { active } from './rooms';
import { bump } from './feats';
import { idText, msg, type Txt } from '../textos';

/** Sala donde se oye (el salón en uso), si hay. */
export const rumorRoom = (s: GameState) =>
  s.building.rooms.find((r) => r.type === 'salon' && active(r).level > 0)?.id ?? null;

/**
 * Avanza los rumores del reloj `from` al `to`: el que no se ha tocado se pierde y, de vez en
 * cuando, se oye uno nuevo. Uno a la vez, y otro no mientras haya un encargo de rumor en el
 * tablón. Muta `s` (una copia).
 */
export function stepRumors(s: GameState, from: number, to: number): void {
  if (s.rumor && s.rumor.until <= to) s.rumor = undefined;
  if (s.rumor || s.over || s.day < RUMOR_FROM_DAY || !rumorRoom(s)) return;
  if (s.quests.some((q) => q.rumor)) return;
  if (to + RUMOR_SECS >= DUSK * DAY_SECONDS) return;
  const rng = new Rng(s.rng);
  if (rng.chance(Math.max(0, to - from) / RUMOR_EVERY)) {
    s.rumor = {
      id: `ru${s.uid++}`,
      text: msg(`rumores.rumores.${rng.int(0, RUMORS.length - 1)}`),
      from: to,
      until: to + RUMOR_SECS,
    };
  }
  s.rng = rng.save();
}

/** El encargo que sale de un rumor: en el sitio del que se habla, mejor pagado y con botín. */
export function rumorQuest(s: GameState, rng: Rng, text: Txt): Quest {
  const rank = rangoEncargos(s.rep);
  // Que no se llame igual que otro del tablón.
  const taken = new Set(s.quests.map((x) => idText(x.title)));
  const power = homePower(s.heroes, s.fac);
  const fight = homeFight(s.heroes, s.fac);
  const make = () =>
    generateQuest(
      rng,
      `q${s.uid++}`,
      rank,
      `i${s.uid++}`,
      s.mode === 'libre',
      undefined,
      power,
      fight,
      clasesDe(s),
    );
  let q = make();
  for (let i = 0; i < 8 && taken.has(idText(q.title)); i++) q = make();
  // Un raro, o (a veces) un épico o un legendario.
  const rarity = rng.chance(RUMOR_LEGEND) ? (rng.chance(0.5) ? 4 : 3) : 2;
  const base = botin(rng, rarity, clasesDe(s));
  return {
    ...q,
    text: msg('rumores.encargo', {
      rumor:
        typeof text === 'string'
          ? text.replace('{place}', q.place)
          : msg(text.k, { lugar: placeMsg(q.place) }),
      texto: q.text,
    }),
    reward: Math.max(
      RUMOR_MIN_PAY * (1 + Math.min(4, Math.floor(rank))),
      Math.round((q.reward * RUMOR_PAY) / 5) * 5,
    ),
    danger: Math.max(1, q.danger) as Quest['danger'],
    expires: 2,
    item: {
      id: q.item?.id ?? `i${s.uid++}`,
      ...base,
      value: Math.round(base.value * (1 + rank * 0.2)),
    },
    fresh: true,
    rumor: true,
  };
}

/** Tocar el rumor a tiempo: el encargo va al tablón. Muta `s` (una copia). */
export function takeRumor(s: GameState): { t: Txt; k: ChipKind } | null {
  const r = s.rumor;
  if (!r) return null;
  const rng = new Rng(s.rng);
  const q = rumorQuest(s, rng, r.text);
  s.rng = rng.save();
  s.quests = [...s.quests, q];
  s.rumor = undefined;
  bump(s, 'rumors');
  return {
    t: msg('rumores.apuntado', { titulo: q.title, objeto: q.item!.name }),
    k: 'good',
  };
}
