import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { audio, type Sfx } from '../audio/audio';
import { inDraft, planIssue, tryWorks, type Action } from '../core/game';
import { laxly } from '../core/rooms';
import { obrasOn, tutorialStep } from '../core/tutorial';
import { obrasVeto } from '../core/tutorialObras';
import type { GameState, Room } from '../core/model';
import type { GardenLook } from '../data/custom';
import { ROOMS } from '../data/rooms';
import { targetsFor, type Pick, type Target } from '../world/rooms/works';
import { t, tr } from '../textos';

/** El principio de «Te faltan {n} monedas.», para reconocer que lo que falta es oro. */
export const NO_GOLD = tr('partida.error.faltan').split('{')[0]!;

/**
 * El modo obras desde la interfaz. Es un borrador: todo lo que se hace en él se apunta (con su
 * coste sumado), se ve en la escena como quedaría y se paga junto al final; mientras falte algo
 * (salas sin paso, una obligatoria quitada o el oro), no se puede pagar.
 */
export interface Works {
  /** El gremio tal como se enseña: el borrador, si se está en el modo obras. */
  view: GameState;
  planning: boolean;
  steps: Action[];
  /** Un aviso corto abajo (por qué no se puede algo). */
  toast: (text: string) => void;
  /** El patio trasero ya está pagado: el jardín se puede adornar desde aquí. */
  gardenOpen: boolean;
  /** Lo que cuesta el borrador hasta ahora (negativo si se recupera oro). */
  planCost: number;
  /** Lo que impide pagar el borrador (salas sin paso, una que falta, el oro…). */
  issue: string | null;
  /** Obra elegida en la cinta (construir una sala, una escalera…): sus sitios brillan. */
  pick: Pick | null;
  /** Sala elegida en el modo obras: se ve su menú y las casillas para ampliarla. */
  selected: string | null;
  /** Lo que se marca en la escena: lo elegido, la sala elegida o excavar y solares. */
  active: Pick | null;
  targets: Target[];
  /** Apunta una obra en el borrador. Devuelve si se ha podido. */
  work: (a: Action) => boolean;
  /** Cambia el suelo, el borde o los faroles del jardín (gratis, al momento). */
  garden: (patch: GardenLook) => void;
  startPick: (p: Pick) => void;
  /** Toca una casilla marcada en la escena. */
  choose: (id: string) => void;
  /** Una sala del cajón que se arrastra a la escena: su silueta bajo el dedo (null, se quita). */
  carry: (id: string | null, x?: number, y?: number) => void;
  /** Suelta lo que se arrastraba del cajón en un punto de la página: si hay casilla, se coloca. */
  dropAt: (x: number, y: number) => boolean;
  cancelPick: () => void;
  select: (id: string | null) => void;
  startPlan: () => void;
  undo: () => void;
  pay: () => void;
  discard: () => void;
  /** Sale guardando el borrador para luego (se recupera al volver al modo obras). */
  keep: () => void;
}

interface Deps {
  game: GameState;
  dispatch: (a: Action) => GameState;
  toast: (text: string) => void;
  /** Mira a una sala de la escena (la que se acaba de tocar), o a una de la lista, si no se ve ya. */
  focus: (id: string | string[]) => void;
  /** Levanta en la escena las salas recién hechas (andamio y polvo). */
  raise: (ids: string[]) => void;
  /** Enseña en la escena lo que cuesta la obra apuntada (sobre su sala o donde se tocó). */
  price: (id: string | null, cost: number) => void;
  /** Las salas que acaban de ir al cajón: una tarjetita vuela de su sitio al cajón. */
  fly?: (rooms: Room[]) => void;
  /** La silueta de una sala del cajón bajo el dedo, en la escena (null, se quita). */
  carry?: (room: Room | null, x: number, y: number) => void;
  /** La casilla marcada bajo un punto de la página, si la hay. */
  targetAt?: (x: number, y: number) => string | null;
}

/** Sala a la que mirar tras una obra, si la hay. */
function roomOf(before: GameState, after: GameState, a: Action): string | null {
  if (a.type === 'move' || a.type === 'extend' || a.type === 'upgradeRoom') return a.id;
  if (a.type === 'build') {
    const r = after.building.rooms.find((x) => !before.building.rooms.some((y) => y.id === x.id));
    return r?.id ?? null;
  }
  return null;
}

/** Salas nuevas o cambiadas (sitio, tamaño o nivel) entre dos estados, de abajo arriba. */
export function touchedRooms(before: GameState, after: GameState): string[] {
  const key = (r: Room) => [r.type, r.col, r.floor, r.w, r.h, r.level].join(' ');
  const old = new Map(before.building.rooms.map((r) => [r.id, key(r)]));
  return after.building.rooms
    .filter((r) => old.get(r.id) !== key(r))
    .sort((a, b) => a.floor - b.floor || a.col - b.col)
    .map((r) => r.id);
}

/** Sonido de cada obra al apuntarla (con su vibración en el móvil). */
const SOUND: Partial<Record<Action['type'], Sfx>> = {
  build: 'build',
  extend: 'hammer',
  upgradeRoom: 'build',
  upgrade: 'build',
  move: 'select',
  demolish: 'thud',
  stash: 'select',
  shrink: 'thud',
  dig: 'thud',
  addStair: 'creak',
  removeStair: 'thud',
  buyPlot: 'coin',
  buyWing: 'coin',
};

export function useWorks({
  game,
  dispatch,
  toast,
  focus,
  raise,
  price,
  fly,
  carry,
  targetAt,
}: Deps): Works {
  const [steps, setSteps] = useState<Action[] | null>(null);
  const [pick, setPick] = useState<Pick | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  // El borrador se rehace desde la partida y la lista de obras: así deshacer es quitar la última.
  const draft = useMemo(() => {
    if (!steps) return null;
    const d = tryWorks(game, steps);
    return 'error' in d ? game : d;
  }, [game, steps]);
  const view = draft ?? game;
  const room = selected && view.building.rooms.some((r) => r.id === selected) ? selected : null;
  const active: Pick | null = !steps
    ? null
    : (pick ?? (room ? { kind: 'grow', id: room } : { kind: 'expand' }));
  // Las casillas se calculan dentro del borrador: lo ampliado en él devuelve lo que costó al
  // encogerlo y la mudanza ya pagada no se cobra otra vez.
  const targets = useMemo(
    () => (active ? inDraft(game, steps ?? [], (v) => targetsFor(v, active)) : []),
    [view, JSON.stringify(active)],
  );

  // Tutorial de obras: el cuaderno sigue el borrador (y sabe si el modo obras está abierto).
  const teaching = obrasOn(game);
  useEffect(() => {
    if (!teaching) return;
    const was = game.tutorial?.plan;
    if (!steps && was === null) return;
    dispatch({ type: 'tutorialWorks', steps });
  }, [teaching, JSON.stringify(steps)]);

  const work = (a: Action): boolean => {
    // En el tutorial de obras, solo la obra del paso (y se dice por qué).
    const st = teaching && !game.tutorial?.wait ? tutorialStep(game) : null;
    const veto = st ? obrasVeto(game, st, a) : null;
    if (veto) {
      toast(veto);
      audio.play('deselect');
      return false;
    }
    // Fuera del modo obras, una obra lo abre con ella ya apuntada.
    const list = [...(steps ?? []), a];
    const next = tryWorks(game, list);
    if ('error' in next) {
      toast(next.error);
      return false;
    }
    // Lo que va al cajón (guardarla, o empujada al ampliar o mover) vuela hacia él.
    const had = new Set((view.building.stash ?? []).map((r) => r.id));
    const went = (next.building.stash ?? []).filter((r) => !had.has(r.id));
    audio.play(SOUND[a.type] ?? 'build');
    const id = roomOf(view, next, a);
    const cost = view.gold - next.gold;
    const commit = () => {
      // (Si entre medias se ha deshecho algo o se ha salido, manda eso.)
      setSteps((now) => (now === steps ? list : now));
      if (id) focus(id);
      if (cost)
        price(
          a.type === 'demolish' || a.type === 'removeStair' || a.type === 'shrink' ? null : id,
          cost,
        );
    };
    if (went.length && fly) {
      // Primero echa a volar (dos fotogramas) y luego se rehace la escena, que ocupa al móvil un
      // momento: la tarjeta ya va sola (`flyCard.ts`).
      fly(went);
      requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(commit)));
    } else commit();
    if (a.type === 'demolish' || a.type === 'stash') setSelected(null);
    return true;
  };

  const endPick = () => setPick(null);

  const choose = (id: string) => {
    const tg = targets.find((x) => x.id === id);
    if (!tg) return;
    // Una sala en el aire (en rojo): se elige, y su tarjeta dice qué hacer.
    if (tg.blocked && tg.action.type === 'stash') {
      setPick(null);
      setSelected(tg.action.id);
      audio.play('select', 0.6);
      return;
    }
    if (tg.blocked) {
      toast(tg.blocked);
      audio.play('deselect');
      return;
    }
    // El jardín no va en el borrador: es gratis y se pone al momento (y sigue marcado).
    if (tg.action.type === 'gardenLook') {
      if (!game.building.wing) return toast(t('barra.works.primero_paga_el_patio'));
      dispatch(tg.action);
      audio.play('build', 0.7);
      return;
    }
    // Excavar, ampliar y la escalera siguen marcados (se encadenan); lo demás acaba al hacerlo.
    if (work(tg.action) && pick && pick.kind !== 'expand' && pick.kind !== 'stair') {
      endPick();
      // Al encoger se vuelve a la sala, con su tarjeta.
      if (pick.kind === 'shrink') setSelected(pick.id);
    }
  };
  const latest = useRef(choose);
  latest.current = choose;

  return {
    view,
    toast,
    gardenOpen: !!game.building.wing,
    planning: !!steps,
    steps: steps ?? [],
    planCost: game.gold - view.gold,
    issue: steps?.length ? planIssue(view) : null,
    pick,
    selected: room,
    active,
    targets,
    work,
    garden: (patch) => {
      dispatch({ type: 'gardenLook', patch });
      audio.play('build', 0.7);
    },
    startPick: (p) => {
      setPick(p);
      setSelected(null);
      if (!laxly(() => targetsFor(view, p)).length) toast(t('barra.works.no_queda_ningun_sitio'));
    },
    choose,
    carry: (id, x = 0, y = 0) => {
      const r = id ? view.building.stash?.find((o) => o.id === id) : undefined;
      carry?.(r ?? null, x, y);
    },
    dropAt: (x, y) => {
      carry?.(null, 0, 0);
      const id = targetAt?.(x, y);
      if (!id) return false;
      // Quien arrastra se quedó con las obras de cuando empezó: se elige con las de ahora.
      latest.current(id);
      return true;
    },
    cancelPick: () => {
      endPick();
      audio.play('close');
    },
    select: (id) => {
      setPick(null);
      setSelected(id);
      if (id) audio.play('select', 0.6);
    },
    startPlan: () => {
      // Si hay un borrador guardado, se sigue donde se dejó (si aún cuadra con la taberna).
      const saved = (game.worksDraft ?? []) as Action[];
      if (saved.length) {
        const d = tryWorks(game, saved);
        if ('error' in d) {
          dispatch({ type: 'worksDraft', steps: null });
          toast(t('barra.works.el_borrador_guardado_ya'));
          setSteps([]);
        } else {
          setSteps(saved);
          toast(t('barra.works.borrador_recuperado', { n: saved.length }));
        }
      } else setSteps([]);
      setSelected(null);
      // El aviso de qué hacer ya está en la cinta de abajo: sin otro arriba.
    },
    undo: () => {
      if (!steps?.length) return;
      setSteps(steps.slice(0, -1));
      audio.play('deselect');
    },
    pay: () => {
      if (!steps?.length) return;
      const issue = planIssue(view);
      if (issue) {
        toast(t('barra.works.antes_de_pagar', { issue }));
        return;
      }
      const before = game;
      const after = dispatch({ type: 'works', steps });
      if (after === before) {
        toast(t('barra.works.las_obras_ya_no'));
        return;
      }
      const ids = touchedRooms(before, after);
      focus(ids);
      raise(ids);
      audio.play('coin');
      toast(t('barra.works.obras_pagadas', { n: steps.length }));
      setSteps(null);
      setSelected(null);
      endPick();
    },
    discard: () => {
      if (game.worksDraft) dispatch({ type: 'worksDraft', steps: null });
      setSteps(null);
      setSelected(null);
      endPick();
      audio.play('close');
    },
    keep: () => {
      if (steps?.length) dispatch({ type: 'worksDraft', steps });
      setSteps(null);
      setSelected(null);
      endPick();
      audio.play('close');
      if (steps?.length) toast(t('barra.works.borrador_guardado_al_volver'));
    },
  };
}

/** Nombre corto de una sala para los botones y avisos. */
export const roomName = (s: GameState, id: string) => {
  const r = s.building.rooms.find((x) => x.id === id);
  return r ? ROOMS[r.type].name : '';
};
