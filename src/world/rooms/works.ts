/**
 * Sitios donde se puede hacer una obra: cada hueco libre donde cabe una sala nueva, cada sitio
 * al que se puede mover una sala, cada hueco que se puede excavar y cada sitio para otra
 * escalera, con su rectángulo en el corte del edificio. Lógica pura: la escena los marca y la
 * interfaz decide qué hacer con el que se toque.
 */
import {
  GARDEN_W,
  MAX_COLS,
  MAX_DOWN,
  MAX_UP,
  ROOM_COST,
  WING_COL,
  WING_START,
} from '../../core/balance';
import { customOf, type Action } from '../../core/game';
import type { GameState, Room } from '../../core/model';
import { puedeMoverPalomar } from '../../core/palomar';
import {
  planBuild,
  planDig,
  planExtend,
  planMove,
  planPlot,
  planShrink,
  planStair,
  planWing,
  LOCKED,
  planUnstair,
  inPaso,
  lotes,
  isShaft,
  onLot,
  roomAt,
  shafts,
  colsAt,
  spanOf,
  spotIssue,
  trying,
  unsupported,
  type ExtendDir,
  type Plan,
} from '../../core/rooms';
import { GARDEN_PIECES, type GardenLook, type GardenPieceId } from '../../data/custom';
import { ROOMS, type RoomType } from '../../data/rooms';
import { CLOISTER_W, cloisterParts, type CloisterParts } from './jardin';
import {
  CELL_W,
  PITCH,
  ROOM_H,
  STAIR_W,
  colX,
  stairX,
  floorTop,
  roomRect,
  WALL,
  type Rect,
  gardenRect,
  gardenSlots,
} from './layout';
import { list, t } from '../../textos';

/** Qué se está eligiendo en la escena. */
export type Pick =
  | { kind: 'build'; type: RoomType }
  | { kind: 'move'; id: string }
  | { kind: 'dig' }
  | { kind: 'stair' }
  /** El Palomar: detrás de qué otra escalera va. */
  | { kind: 'palomar' }
  /** Ganar sitio tocando la escena: los huecos que se pueden excavar y el solar de al lado. */
  | { kind: 'expand' }
  /** Poner una pieza en un trozo del jardín, o el claustro planta a planta. */
  | { kind: 'garden'; piece: GardenPieceId | 'claustro' | 'quitar' }
  /** Ampliar una sala elegida: casillas a los lados y encima (si crece en alto). */
  | { kind: 'grow'; id: string }
  /** Encoger una sala elegida: sus huecos de los bordes, en coral, con lo que devuelven. */
  | { kind: 'shrink'; id: string };

export interface Target {
  id: string;
  rect: Rect;
  /** Lo que se hace y lo que cuesta, para enseñarlo antes de pagar. */
  label: string;
  cost: number;
  action: Action;
  /** Casilla que se enseña tachada: por qué no se puede (y no hace nada al tocarla). */
  blocked?: string;
  /** Con `blocked`: no está prohibido, solo se enseña el sitio (sin tachar). */
  info?: boolean;
}

const cell = (s: GameState, c: number, f: number): Rect => ({
  x: colX(s.building, c),
  y: floorTop(f),
  w: CELL_W,
  h: ROOM_H,
});

/** La sala que ocupa el hueco al que crecería `r` hacia `dir` (si hay alguna). */
function roomAtRect(b: GameState['building'], r: Room, dir: ExtendDir): Room | undefined {
  if (dir === 'up') {
    for (let c = r.col; c < r.col + r.w; c++) {
      const o = roomAt(b, c, r.floor + r.h);
      if (o) return o;
    }
    return undefined;
  }
  const c = dir === 'left' ? r.col - 1 : r.col + r.w;
  for (let f = r.floor; f < r.floor + r.h; f++) {
    const o = roomAt(b, c, f);
    if (o) return o;
  }
  return undefined;
}

/**
 * Las salas (menos `r`) que pisaría `r` puesta en (`c`, `f`); con `dir`, las del hueco al que
 * crecería.
 */
function occupants(
  b: GameState['building'],
  r: Room,
  c: number,
  f: number,
  dir?: ExtendDir,
): Room[] {
  const box =
    dir === 'up'
      ? { col: c, floor: f + r.h, w: r.w, h: 1 }
      : dir
        ? { col: dir === 'left' ? c - 1 : c + r.w, floor: f, w: 1, h: r.h }
        : { col: c, floor: f, w: r.w, h: r.h };
  return b.rooms.filter(
    (o) =>
      o.id !== r.id &&
      o.col < box.col + box.w &&
      box.col < o.col + o.w &&
      o.floor < box.floor + box.h &&
      box.floor < o.floor + o.h,
  );
}

/** «el dormitorio» o «el dormitorio y la capilla»: lo que iría al cajón. */
const whoGo = (rooms: Room[]) => list(rooms.map((o) => ROOMS[o.type].name.toLowerCase()));

/** Una frase corta de lo que se va a hacer, para el aviso de abajo. */
export function pickTitle(s: GameState, pick: Pick): string {
  switch (pick.kind) {
    case 'build':
      return ROOMS[pick.type].unique && s.building.rooms.some((r) => r.type === pick.type)
        ? t('escena.works.elige_por_donde_ampliar', { cosa: ROOMS[pick.type].name.toLowerCase() })
        : t('escena.works.elige_donde_construir', { cosa: ROOMS[pick.type].name.toLowerCase() });
    case 'move': {
      const r = [...s.building.rooms, ...(s.building.stash ?? [])].find((x) => x.id === pick.id);
      return r
        ? t('escena.works.elige_a_donde_mover', { cosa: ROOMS[r.type].name.toLowerCase() })
        : t('escena.works.elige_sitio');
    }
    case 'dig':
      return t('escena.works.elige_que_hueco_excavar');
    case 'stair':
      return t('escena.works.toca_para_poner_o');
    case 'palomar':
      return t('palomar.mueve.elige');
    case 'expand':
      return t('escena.works.toca_un_hueco_para');
    case 'grow':
      return t('escena.works.toca_un_para_ampliar');
    case 'shrink':
      return t('escena.works.toca_un_hueco_encoger');
    case 'garden':
      return pick.piece === 'claustro'
        ? t('escena.works.claustro_toca_una_planta')
        : pick.piece === 'quitar'
          ? t('escena.works.toca_lo_que_quitas')
          : t('escena.works.elige_donde_poner', { cosa: GARDEN_PIECES[pick.piece].toLowerCase() });
  }
}

/**
 * Por qué no sale ningún sitio para construir `type`: el motivo que más se repite entre los
 * huecos (el rango, si es eso, va primero).
 */
export function whyNoSpot(s: GameState, type: RoomType): string {
  const b = s.building;
  const seen = new Map<string, number>();
  const note = (p: Plan) => {
    if ('error' in p) seen.set(p.error, (seen.get(p.error) ?? 0) + 1);
  };
  const own = ROOMS[type].unique ? b.rooms.find((r) => r.type === type) : undefined;
  if (own) for (const d of ['left', 'right', 'up'] as const) note(planExtend(s, own.id, d));
  else {
    const hi = type === 'torre' ? MAX_UP + 1 : MAX_UP;
    for (let f = -MAX_DOWN; f <= hi; f++)
      for (const c of colsAt(b, f)) {
        if (roomAt(b, c, f)) continue;
        const quick = spotIssue(b, type, c, f);
        note(quick ? { error: quick } : planBuild(s, type, c, f));
      }
  }
  const all = [...seen].sort((x, y) => y[1] - x[1]).map(([e]) => e);
  return all.find((e) => /rango/.test(e)) ?? all[0] ?? t('escena.works.no_queda_ningun_sitio');
}

/**
 * Para la hoja de obras: si hay algún sitio para `type` y lo que cuesta (lo más barato, al
 * ampliar una única). Para en el primer sitio que vale en vez de calcularlos todos: la hoja lo
 * pregunta para cada sala con cada cambio del borrador.
 */
export function buildChoice(s: GameState, type: RoomType): { ok: boolean; cost: number } {
  const b = s.building;
  const own = ROOMS[type].unique ? b.rooms.find((r) => r.type === type) : undefined;
  if (own) {
    const costs = (['left', 'right', 'up'] as const)
      .map((d) => planExtend(s, own.id, d))
      .flatMap((p) => ('error' in p ? [] : [p.cost]));
    return { ok: costs.length > 0, cost: costs.length ? Math.min(...costs) : 0 };
  }
  const hi = type === 'torre' ? MAX_UP + 1 : MAX_UP;
  for (let f = -MAX_DOWN; f <= hi; f++)
    for (const c of colsAt(b, f)) {
      if (spotIssue(b, type, c, f)) continue;
      if (!('error' in planBuild(s, type, c, f))) return { ok: true, cost: ROOM_COST[type][1]! };
    }
  return { ok: false, cost: ROOM_COST[type][1]! };
}

/** Si hay algún tramo de escalera que poner o quitar: igual, para en el primero (son cientos). */
export function algunTramo(s: GameState): boolean {
  for (let at = 1; at <= spanOf(s.building); at++)
    for (let f = -MAX_DOWN; f < MAX_UP; f++)
      if (!('error' in planStair(s, at, f)) || !('error' in planUnstair(s, at, f))) return true;
  return false;
}

/**
 * Los huecos ya comprados y sin sala: la planta baja del solar (no el jardín), lo excavado y, en
 * las plantas de arriba, los que tienen sala debajo y salas a los dos lados o sala encima.
 */
export function freeCells(b: GameState['building']): [number, number][] {
  const out: [number, number][] = [];
  const span = spanOf(b);
  for (let c = 0; c < span; c++)
    if (onLot(b, c) && !inPaso(b, c) && !roomAt(b, c, 0)) out.push([c, 0]);
  for (const k of b.dug) {
    const [c, f] = k.split(',').map(Number) as [number, number];
    if (!roomAt(b, c, f)) out.push([c, f]);
  }
  for (let f = 1; f <= MAX_UP; f++)
    for (let c = 0; c < span; c++) {
      if (roomAt(b, c, f) || !roomAt(b, c, f - 1)) continue;
      const room = (x: number) => !!roomAt(b, x, f) && roomAt(b, x, f)!.type !== 'torre';
      let left = false;
      let right = false;
      for (let x = c - 1; x >= 0 && !left; x--) left = room(x);
      for (let x = c + 1; x < span && !right; x++) right = room(x);
      // Con sala encima también es un hueco de la casa (al mover o derribar una del borde).
      if ((left && right) || roomAt(b, c, f + 1)) out.push([c, f]);
    }
  return out;
}

/**
 * Las plantas de cada lado del jardín donde cabe el claustro: las que tenga ese edificio pegadas
 * al jardín, seguidas desde la baja.
 */
export function cloisterRoom(b: GameState['building']): CloisterParts {
  const up = (c: number) => {
    let n = 0;
    while (n <= MAX_UP && roomAt(b, c, n) && roomAt(b, c, n)!.type !== 'torre') n++;
    return n;
  };
  return { edificio: up(b.cols - 1), anexo: up(WING_COL) };
}

/** Los sitios del jardín: los 3 trozos para una pieza, o las plantas del claustro. */
function gardenTargets(s: GameState, piece: GardenPieceId | 'claustro' | 'quitar'): Target[] {
  const b = s.building;
  const g = gardenRect(b);
  if (!g) return [];
  const look = customOf(s).garden ?? {};
  const out: Target[] = [];
  const push = (rect: Rect, label: string, patch: GardenLook, blocked?: string) =>
    out.push({
      id: `obra:${out.length}`,
      rect,
      label,
      cost: 0,
      action: { type: 'gardenLook', patch },
      ...(blocked ? { blocked } : {}),
    });
  // Quitar: solo lo que hay puesto (cada pieza y la planta de arriba de cada lado del claustro).
  if (piece === 'quitar') {
    const now = Array.from({ length: GARDEN_W }, (_, j) => look.slots?.[j] ?? null);
    gardenSlots(b).forEach((rect, i) => {
      const had = now[i];
      if (!had) return;
      const slots = now.map((x, j) => (j === i ? null : x));
      push(rect, t('escena.works.quitar', { nombre: GARDEN_PIECES[had].toLowerCase() }), { slots });
    });
    const room = cloisterRoom(b);
    const had = cloisterParts(look.cloister);
    const top = {
      edificio: Math.min(had.edificio, room.edificio),
      anexo: Math.min(had.anexo, room.anexo),
    };
    for (const side of ['edificio', 'anexo'] as const) {
      const n = top[side];
      if (!n) continue;
      const x = side === 'edificio' ? g.x : g.x + g.w - CLOISTER_W;
      push(
        { x, y: floorTop(n - 1), w: CLOISTER_W, h: ROOM_H },
        t('escena.works.quitar_esta_planta_del'),
        { cloister: { ...top, [side]: n - 1 } },
      );
    }
    return out;
  }
  if (piece !== 'claustro') {
    const name = GARDEN_PIECES[piece].toLowerCase();
    gardenSlots(b).forEach((rect, i) => {
      const slots = Array.from({ length: GARDEN_W }, (_, j) => look.slots?.[j] ?? null);
      const now = slots[i];
      slots[i] = now === piece ? null : piece;
      const label =
        now === piece
          ? t('escena.works.quitar', { nombre: name })
          : now
            ? t('escena.works.cambiar_por', {
                cosa: GARDEN_PIECES[now].toLowerCase(),
                nombre: name,
              })
            : t('escena.works.poner', { nombre: name });
      push(rect, label, { slots });
    });
    return out;
  }
  const room = cloisterRoom(b);
  const had = cloisterParts(look.cloister);
  const now = {
    edificio: Math.min(had.edificio, room.edificio),
    anexo: Math.min(had.anexo, room.anexo),
  };
  for (const side of ['edificio', 'anexo'] as const) {
    const x = side === 'edificio' ? g.x : g.x + g.w - CLOISTER_W;
    for (let f = 0; f < room[side]; f++) {
      const rect = { x, y: floorTop(f), w: CLOISTER_W, h: ROOM_H };
      const n = now[side];
      const set = (k: number) => ({ cloister: { ...now, [side]: k } });
      if (f === n)
        push(rect, `Claustro: ${f ? `planta ${f}` : t('escena.works.planta_baja')}`, set(f + 1));
      else if (f === n - 1) push(rect, t('escena.works.quitar_esta_planta_del'), set(f));
      else if (f > n)
        push(
          rect,
          t('escena.works.primero_la_planta_de'),
          set(n),
          t('escena.works.primero_la_planta_de'),
        );
    }
  }
  return out;
}

/** Los sitios donde se puede hacer la obra elegida, con lo que cuesta cada uno. */
export function targetsFor(s: GameState, pick: Pick): Target[] {
  const b = s.building;
  const out: Target[] = [];
  const add = (plan: Plan, rect: Rect, label: string, action: Action) => {
    if ('error' in plan) return;
    out.push({ id: `obra:${out.length}`, rect, label, cost: plan.cost, action });
  };
  const floors = (lo: number, hi: number) => {
    const list: number[] = [];
    for (let f = lo; f <= hi; f++) list.push(f);
    return list;
  };
  switch (pick.kind) {
    case 'build': {
      const name = ROOMS[pick.type].name;
      // Las salas que solo puede haber una (salón, cámara…) crecen desde la que ya hay: a los
      // lados y, el salón, hacia arriba.
      const own = ROOMS[pick.type].unique ? b.rooms.find((r) => r.type === pick.type) : undefined;
      if (own) {
        const grow: [ExtendDir, Rect][] = [
          ['left', roomRect(b, { ...own, col: own.col - 1, w: 1 })],
          ['right', roomRect(b, { ...own, col: own.col + own.w, w: 1 })],
          ['up', roomRect(b, { ...own, floor: own.floor + own.h, h: 1 })],
        ];
        for (const [dir, rect] of grow)
          add(
            planExtend(s, own.id, dir),
            rect,
            t('escena.works.ampliar', { cosa: name.toLowerCase() }),
            {
              type: 'extend',
              id: own.id,
              dir,
            },
          );
        break;
      }
      const hi = pick.type === 'torre' ? MAX_UP + 1 : MAX_UP;
      for (const f of floors(-MAX_DOWN, hi))
        for (const c of colsAt(b, f)) {
          if (roomAt(b, c, f)) continue;
          const plan = planBuild(s, pick.type, c, f);
          // Junto a una igual y del mismo nivel no sale otra sala: se amplía la de al lado.
          const grows = !('error' in plan) && plan.b.rooms.length === b.rooms.length;
          add(
            plan,
            cell(s, c, f),
            grows ? t('escena.works.ampliar', { cosa: name.toLowerCase() }) : name,
            {
              type: 'build',
              room: pick.type,
              col: c,
              floor: f,
            },
          );
        }
      break;
    }
    case 'move': {
      const inStash = b.stash?.find((x) => x.id === pick.id);
      const r = b.rooms.find((x) => x.id === pick.id) ?? inStash;
      if (!r) break;
      const stashed = !!inStash;
      const name = ROOMS[r.type].name;
      const hi = r.type === 'torre' ? MAX_UP + 1 : MAX_UP;
      for (const f of floors(-MAX_DOWN, hi))
        for (const c of colsAt(b, f)) {
          if (c + r.w - 1 > colsAt(b, f).at(-1)!) break;
          if (!stashed && c === r.col && f === r.floor) continue;
          // Encima de otra sala se puede soltar (se cambian o va al cajón), salvo el recibidor.
          const under = occupants(b, r, c, f);
          if (under.some((o) => ROOMS[o.type].fixed)) continue;
          const plan = trying(() => planMove(s, r.id, c, f));
          const one = under[0];
          const swap = !stashed && under.length === 1 && one!.w === r.w && one!.h === r.h;
          const what = name.toLowerCase();
          add(
            plan,
            roomRect(b, { ...r, col: c, floor: f }),
            swap
              ? t('escena.works.cambiar_con', { cosa: ROOMS[one!.type].name.toLowerCase() })
              : one
                ? t(stashed ? 'escena.works.colocar_empuja' : 'escena.works.mover_empuja', {
                    cosa: what,
                    otra: whoGo(under),
                  })
                : t(stashed ? 'escena.works.colocar' : 'escena.works.mover', { cosa: what }),
            {
              type: 'move',
              id: r.id,
              col: c,
              floor: f,
            },
          );
        }
      break;
    }
    case 'grow': {
      const r = b.rooms.find((x) => x.id === pick.id);
      if (!r || r.type === 'torre') break;
      const def = ROOMS[r.type];
      const name = def.name.toLowerCase();
      const sides: [ExtendDir, Rect, boolean][] = [
        [
          'left',
          roomRect(b, { ...r, col: r.col - 1, w: 1 }),
          r.col > colsAt(b, r.floor)[0]! && r.w < def.maxW,
        ],
        [
          'right',
          roomRect(b, { ...r, col: r.col + r.w, w: 1 }),
          r.col + r.w <= colsAt(b, r.floor).at(-1)! && r.w < def.maxW,
        ],
        [
          'up',
          roomRect(b, { ...r, floor: r.floor + r.h, h: 1 }),
          r.h < def.maxH && r.floor + r.h <= MAX_UP,
        ],
      ];
      for (const [dir, rect, fits] of sides) {
        if (!fits) continue;
        const action: Action = { type: 'extend', id: r.id, dir };
        const plan = planExtend(s, r.id, dir);
        const pushed = roomAtRect(b, r, dir);
        if (!('error' in plan) && pushed) {
          const label = t('escena.works.ampliar_empuja', {
            nombre: name,
            otra: whoGo(occupants(b, r, r.col, r.floor, dir)),
          });
          add(plan, rect, label, action);
          continue;
        }
        if ('error' in plan) {
          const why = roomAtRect(b, r, dir)
            ? t('escena.works.ahi_esta', {
                cosa: ROOMS[roomAtRect(b, r, dir)!.type].name.toLowerCase(),
              })
            : plan.error;
          out.push({ id: `obra:${out.length}`, rect, label: why, cost: 0, action, blocked: why });
        } else add(plan, rect, t('escena.works.ampliar_2', { nombre: name }), action);
      }
      break;
    }
    case 'shrink': {
      const r = b.rooms.find((x) => x.id === pick.id);
      if (!r) break;
      const name = ROOMS[r.type].name.toLowerCase();
      // Una franja en el borde que se quita (no la columna entera: se pisarían): los lados, a lo
      // alto; arriba, entre los dos lados.
      const R = roomRect(b, r);
      const side = r.w > 1 ? Math.round(CELL_W * 0.3) : 0;
      const top = r.h > 1 ? Math.round(ROOM_H * 0.3) : 0;
      const sides: [ExtendDir, Rect, boolean][] = [
        ['left', { x: R.x, y: R.y + top, w: side, h: R.h - top }, r.w > 1],
        ['right', { x: R.x + R.w - side, y: R.y + top, w: side, h: R.h - top }, r.w > 1],
        ['up', { x: R.x + side, y: R.y, w: R.w - side * 2, h: top }, r.h > 1],
      ];
      for (const [dir, rect, fits] of sides)
        if (fits)
          add(planShrink(s, r.id, dir), rect, t('escena.works.encoger', { nombre: name }), {
            type: 'shrink',
            id: r.id,
            dir,
          });
      break;
    }
    case 'expand': {
      // Las salas que se han quedado en el aire, en rojo: al tocarlas se elige la sala (y su
      // tarjeta dice que hay que moverla o guardarla en el cajón).
      for (const r of unsupported(b)) {
        const why = t('escena.works.sin_apoyo', { cosa: ROOMS[r.type].name });
        out.push({
          id: `obra:${out.length}`,
          rect: roomRect(b, r),
          label: why,
          cost: 0,
          action: { type: 'stash', id: r.id },
          blocked: why,
        });
      }
      const dig = targetsFor(s, { kind: 'dig' });
      out.push(...dig);
      // El solar de al lado: el hueco de la planta baja a la derecha del edificio (o del anexo).
      // Con el edificio a todo lo ancho, en ese hueco se compra el patio trasero.
      // (El solar de El Roble, si está, va aparte: el de al lado es el del último que se compra.)
      const last = lotes(b)
        .filter((l) => l.tipo !== 'roble')
        .at(-1)!;
      const plotX = colX(b, last.desde + last.w) + WALL + 4;
      const plot = { x: plotX, y: floorTop(0), w: CELL_W - 8, h: ROOM_H };
      add(planPlot(s), plot, t('escena.works.comprar_solar'), { type: 'buyPlot' });
      // El patio trasero se marca con el jardín: 3 huecos de ancho y 2 plantas de alto, para que se
      // vea que no es un solar más.
      const fake = { ...b, cols: MAX_COLS, wing: WING_START };
      const x0 = colX(fake, MAX_COLS) + 4;
      const yard = {
        x: x0,
        y: floorTop(1),
        w: GARDEN_W * CELL_W - 8,
        h: floorTop(0) + ROOM_H - floorTop(1),
      };
      const wing = planWing(s);
      add(wing, yard, t('escena.works.comprar_el_patio_trasero'), { type: 'buyWing' });
      // Si aún no se puede, se enseña con candado y el porqué.
      if ('error' in wing && !b.wing && wing.error !== LOCKED) {
        const why = wing.error;
        out.push({
          id: `obra:${out.length}`,
          rect: yard,
          label: why,
          cost: 0,
          action: { type: 'buyWing' },
          blocked: why,
        });
      }
      // Los huecos vacíos no se dibujan: se marcan los que ya son tuyos y no tienen sala (la
      // planta baja del solar y del anexo, lo excavado y los que quedan entre salas al derribar).
      for (const [c, f] of freeCells(b)) {
        const why = t('escena.works.disponible_elige_una_sala');
        out.push({
          id: `obra:${out.length}`,
          rect: cell(s, c, f),
          label: why,
          cost: 0,
          action: { type: 'build', room: 'despensa', col: c, floor: f },
          blocked: why,
          info: true,
        });
      }
      break;
    }
    case 'garden':
      out.push(...gardenTargets(s, pick.piece));
      break;
    case 'dig':
      for (const f of floors(-MAX_DOWN, -1))
        for (const c of colsAt(b, f))
          add(planDig(s, c, f), cell(s, c, f), t('escena.works.excavar'), {
            type: 'dig',
            col: c,
            floor: f,
          });
      break;
    case 'palomar': {
      // Cada otra escalera, por su último rellano.
      for (const at of shafts(b))
        if (puedeMoverPalomar(s, at)) {
          const alto = Math.max(...b.stairs.filter((x) => x.at === at).map((x) => x.floor + 1));
          out.push({
            id: `obra:${out.length}`,
            rect: { x: stairX(b, at), y: floorTop(alto), w: STAIR_W, h: ROOM_H },
            label: t('palomar.mueve.aqui'),
            cost: 0,
            action: { type: 'palomarMueve', at },
          });
        }
      break;
    }
    case 'stair': {
      // Cada tramo, de la mitad de su rellano de abajo a la del de arriba (no se pisan).
      for (let at = 1; at <= spanOf(b); at++) {
        const x = isShaft(b, at) ? stairX(b, at) : colX(b, at) - STAIR_W / 2;
        for (const f of floors(-MAX_DOWN, MAX_UP - 1)) {
          const y = floorTop(f + 1) + ROOM_H / 2;
          const rect = { x, y, w: STAIR_W, h: PITCH };
          add(planStair(s, at, f), rect, t('escena.works.tramo_de_escalera'), {
            type: 'addStair',
            at,
            floor: f,
          });
          // Los que ya hay se pueden quitar (devuelven algo), si no dejan otro en el aire.
          add(planUnstair(s, at, f), rect, t('escena.works.quitar_tramo'), {
            type: 'removeStair',
            at,
            floor: f,
          });
        }
      }
      break;
    }
  }
  return out;
}
