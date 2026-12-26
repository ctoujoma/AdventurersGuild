/**
 * Las guaridas (usuario, 25 dic): vencido el jefe de una historia, se sabe dónde vive. Descansa
 * `GUARIDA_DIAS` días y vuelve; se le visita desde su sitio en el mapa. El encargo solo existe
 * con su hoja abierta (no se queda en el tablón). Al repetir: la paga, materiales de más, muy poca
 * fama y, de vez en cuando, una legendaria. Desde Platino vuelve más fuerte y con un golpe nuevo: «(II)» y, con cada rango, una más
 * (`vezDe`, `core/revanchas.ts`).
 */
import type { BossKind } from '../data/bosses';
import { CHAINS } from '../data/chains';
import { clientLabelMsg } from '../data/quests';
import { emptyStats } from './feats';
import { chainDef, chainQuest, jefeDe } from './chains';
import { GUARIDA_DIAS, GUARIDA_LEYENDA, GUARIDA_MATS, rankIndex } from './balance';
import { botin, clasesDe, deLeyenda } from './hilos';
import { QUEST_MATERIAL, gainMats, matMsg } from './materials';
import type { DawnEvent, GameState, Quest, Report, Trophy } from './model';
import { Rng } from './rng';
import { placeMsg } from '../data/places';
import {
  HISTORIA_ARCHIVERO,
  LEYENDAS_REVANCHA,
  PARTE_REVANCHA,
  REVANCHA_CADA,
  vezDe,
  versionDe,
} from './revanchas';
import { type Msg, msg } from '../textos';

/** El orden de las cartas: el del nivel que pide cada uno. */
const ORDEN = Object.keys(LEYENDAS_REVANCHA);

export interface Guarida {
  /** La historia de la que sale. */
  id: string;
  boss: BossKind;
  /** Su lugar en el mapa. */
  lugar: string;
  /** Días desde que se le venció (undefined en las partidas de antes, que no lo apuntaban). */
  hace?: number;
  /** Los que faltan para que vuelva (0: está). */
  faltan: number;
  /** Su versión, por el rango del gremio (`vezDe`). */
  vez: number;
}

/** Las guaridas que ya se conocen: una por historia con jefe cumplida. */
export function guaridas(s: Pick<GameState, 'chains' | 'day' | 'rep'>): Guarida[] {
  const vez = vezDe(s.rep);
  return (s.chains ?? []).flatMap((c) => {
    const j = c.status === 'hecha' ? jefeDe(c.id) : undefined;
    if (!j) return [];
    const hace = c.vencido === undefined ? undefined : s.day - c.vencido;
    return [
      {
        id: c.id,
        boss: j.boss,
        lugar: j.place,
        ...(hace === undefined ? {} : { hace }),
        faltan: hace === undefined ? 0 : Math.max(0, GUARIDA_DIAS - hace),
        vez,
      },
    ];
  });
}

/** Cómo se llama hoy: «La sierpe de Sierra Parda (II)». `cual`: su nombre o el corto, en una frase. */
export function jefeMsg(g: Pick<Guarida, 'boss' | 'vez'>, cual: 'nombre' | 'corto'): Msg {
  const jefe = msg(`jefes.jefes.${g.boss}.${cual}`);
  return g.vez ? msg('jefes.version', { jefe, n: versionDe(g.vez) }) : jefe;
}

/** El encargo de esa guarida, si está en el tablón. */
export const visitaDe = (s: GameState, id: string): Quest | undefined =>
  s.quests.find((q) => q.guarida === id);

/** Si se puede preparar la visita: el jefe está y nadie va ya de camino. */
export const visitable = (s: GameState, id: string): boolean =>
  !s.missions.some((m) => m.quest.guarida === id && !m.done) &&
  guaridas(s).some((g) => g.id === id && g.faltan === 0);

/** Pone la visita en el tablón (si ya está, la misma). Muta `s`. */
export function preparaVisita(s: GameState, id: string): boolean {
  if (!visitable(s, id) || visitaDe(s, id)) return false;
  const g = guaridas(s).find((x) => x.id === id)!;
  const def = chainDef(id);
  const rng = new Rng(s.rng);
  const step = def.steps.findIndex((st) => st.boss === g.boss);
  s.quests.push({
    ...chainQuest(s, rng, def, step, 0),
    chain: undefined,
    title: jefeMsg(g, 'nombre'),
    text: msg('historias.guarida.texto', {
      jefe: jefeMsg(g, 'corto'),
      lugar: placeMsg(g.lugar),
    }),
    ...(g.vez ? { revancha: g.vez } : {}),
    // (Si al final no va nadie, se quita al cerrar su hoja: `ui/App.tsx`.)
    expires: 3,
    guarida: id,
  });
  s.rng = rng.save();
  return true;
}

/** Al vencer a un jefe (en su historia o en su guarida), empieza su descanso. */
export function descansa(s: GameState, q: Quest): void {
  const cs = s.chains?.find((c) => c.id === (q.guarida ?? q.chain?.id));
  if (cs) cs.vencido = s.day;
}

/** Al acabar su historia venciéndolo, el informe cuenta que ya se sabe dónde vive y que volverá. */
export function descubreGuarida(s: GameState, q: Quest, r: Report): void {
  const g = q.chain && r.fight?.won && guaridas(s).find((x) => x.id === q.chain!.id);
  if (!g) return;
  const lugar = placeMsg(g.lugar);
  r.body.push(msg('historias.guarida.descubierta', { lugar, dias: GUARIDA_DIAS }));
  r.chips.push({ t: msg('historias.guarida.chip', { lugar }), k: 'good' });
}

/** Lo que se gana de más al vencerlo en su guarida (la paga y la fama, en `resolve.ts`). */
export function botinGuarida(s: GameState, rng: Rng, q: Quest, r: Report): void {
  const m = QUEST_MATERIAL[q.type];
  const got = gainMats(s, { [m]: GUARIDA_MATS });
  if (got.kept[m])
    r.chips.push({
      t: msg('informes.chip_material', { n: got.kept[m], material: matMsg(m) }),
      k: 'info',
    });
  if (got.warn) r.chips.push({ t: got.warn, k: 'warn' });
  if (!rng.chance(GUARIDA_LEYENDA)) return;
  const pieza = { ...botin(rng, 4, clasesDe(s)), id: `i${s.uid++}` };
  s.inventory.push(pieza);
  r.chips.push({ t: msg('informes.chip_botin', { objeto: pieza.name }), k: 'good' });
}

/**
 * Al ganarle una versión nueva (`ChainState.vez`): su trofeo grande, con el marco de ese metal, y la
 * primera vez, además, una legendaria a elegir entre las dos suyas y parte de lo que dio su historia.
 */
export function premioRevancha(s: GameState, q: Quest, r: Report): void {
  const vez = q.revancha ?? 0;
  const cs = s.chains?.find((c) => c.id === q.guarida);
  const boss = q.guarida && jefeDe(q.guarida)?.boss;
  if (!cs || !boss || vez <= (cs.vez ?? 0)) return;
  const primera = !cs.vez;
  cs.vez = vez;
  const def = chainDef(cs.id);
  const suyo = CHAINS.find((c) => c.id === cs.id)?.reward;
  const jefe = jefeMsg({ boss, vez }, 'corto');
  const nombre = msg('historias.revancha.trofeo', { jefe });
  const antes = s.trophies.find((x) => x.jefe?.boss === boss);
  const nuevo: Trophy = {
    id: antes?.id ?? `t${s.uid++}`,
    name: nombre,
    desc: msg('historias.revancha.trofeo_desc'),
    icon: suyo?.trophy?.icon ?? 'idolo',
    who: r.who,
    place: q.place,
    day: s.day,
    value: 0,
    jefe: { boss, vez },
  };
  if (antes) Object.assign(antes, nuevo);
  else {
    s.trophies.push(nuevo);
    (s.stats ??= emptyStats()).trophies++;
  }
  r.chips.push({
    t: antes
      ? msg('historias.revancha.chip_marco', { jefe })
      : msg('informes.chip_trofeo', { trofeo: nombre }),
    k: 'good',
  });
  if (!primera) return;
  const { gold, rep } = suyo ?? HISTORIA_ARCHIVERO;
  const oro = Math.round(gold * PARTE_REVANCHA);
  const fama = Math.round(rep * PARTE_REVANCHA);
  s.gold += oro;
  s.rep += fama;
  r.body.push(msg(`historias.revancha.jefes.${boss}.final`));
  r.chips.push(
    {
      t: msg('historias.revancha.chip_oro', { n: oro, cliente: clientLabelMsg(def.client) }),
      k: 'good',
    },
    { t: msg('asaltos.chip_mas_rep', { n: fama }), k: 'good' },
    { t: msg('historias.revancha.chip_elige'), k: 'good' },
  );
  (s.premios ??= []).push({
    rango: rankIndex(s.rep),
    piezas: LEYENDAS_REVANCHA[boss].map((id) => ({ ...deLeyenda(id), id: `i${s.uid++}` })),
    jefe: { boss, vez },
  });
}

/**
 * Al amanecer, la carta que avisa de que un jefe vencido ha vuelto más fuerte (desde Platino): una
 * cada `REVANCHA_CADA` días, con el jefe en su guarida y si aún no se le ha ganado así. Muta `s`.
 */
export function avisaRevancha(s: GameState, events: DawnEvent[]): void {
  const cs = s.chains ?? [];
  if (cs.some((c) => c.avisado !== undefined && s.day - c.avisado < REVANCHA_CADA)) return;
  const de = (id: string) => cs.find((c) => c.id === id)!;
  const g = guaridas(s)
    .filter((x) => x.vez && !de(x.id).vez && de(x.id).avisado === undefined && visitable(s, x.id))
    .sort((a, b) => ORDEN.indexOf(a.boss) - ORDEN.indexOf(b.boss))[0];
  if (!g) return;
  de(g.id).avisado = s.day;
  const cliente = clientLabelMsg(chainDef(g.id).client);
  const jefe = jefeMsg(g, 'corto');
  s.reports.unshift({
    id: `r${s.uid++}`,
    day: s.day,
    title: msg('historias.revancha.titulo', { jefe }),
    heroIds: [],
    who: cliente,
    outcome: 'Éxito',
    heading: msg('historias.revancha.cabecera'),
    body: [
      msg(`historias.revancha.jefes.${g.boss}.carta`),
      msg('historias.revancha.como', { lugar: placeMsg(g.lugar) }),
    ],
    chips: [
      { t: msg('historias.revancha.chip_golpe'), k: 'warn' },
      { t: msg('historias.revancha.chip_trofeo'), k: 'good' },
      { t: msg('historias.revancha.chip_legendaria'), k: 'good' },
    ],
    read: false,
    guarida: g.id,
  });
  events.push({ t: msg('historias.revancha.aviso', { jefe }), k: 'info' });
}

/** Al amanecer, los que acaban de volver a su guarida. */
export function vuelvenJefes(s: GameState, events: DawnEvent[]): void {
  for (const g of guaridas(s))
    if (g.hace === GUARIDA_DIAS)
      events.push({
        t: msg('historias.guarida.vuelve', {
          jefe: jefeMsg(g, 'corto'),
          lugar: placeMsg(g.lugar),
        }),
        k: 'info',
      });
}
