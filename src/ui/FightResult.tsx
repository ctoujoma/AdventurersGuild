/**
 * La pantalla de resultado de una pelea (T1.2, maquetas aprobadas), ganando y perdiendo: quién
 * destacó, el daño y las curas de cada uno (del registro de la pelea), la experiencia y los
 * niveles, cómo queda cada uno, el botín y, al perder, una línea de lo que pasó. Solo cifras que
 * el juego ya calcula (el registro, el informe y los héroes). En escritorio, un panel a la derecha
 * que deja ver al grupo en la escena; en el móvil, una hoja abajo que deja ver algo de la escena.
 */
import type { HeroLook, HeroMarks } from '../art/heroes/look';
import { ganaA, ventaja } from '../core/armas';
import { tipoDe } from '../data/enemigos';
import { XP, XP_PER_LEVEL } from '../core/balance';
import type { FightEvent, FightUnit } from '../core/fight';
import type { BossFight, Gana, GameState, Hero, Report } from '../core/model';
import type { Trait, TraitId } from '../core/party';
import { rasgoDesc, traitLabel } from '../data/traits';
import { EligeGesta } from './EligeGesta';
import { CLASS_NAMES } from '../data/labels';
import { clock, foesLeft, lesson, standout, tallyFight } from './fightLog';
import { Portrait } from './Portrait';
import { t, tx } from '../textos';
import { fighterLook, lookOf, marksOf } from './view';

type Tone = 'bien' | 'aviso' | 'mal' | 'oro' | 'raro';

export interface ResultRow {
  id: string;
  name: string;
  /** Su clase. */
  sub: string;
  look: HeroLook;
  marks: HeroMarks;
  dealt: number;
  healed: number;
  /** Experiencia ganada y cómo va la barra (0–1), si se sabe; y el nivel nuevo, si subió. */
  xp?: number;
  xpBar?: number;
  level?: number;
  state: { text: string; k: Tone };
}

export interface ResultData {
  won: boolean;
  eyebrow: string;
  sub: string;
  best?: { id: string; motive: string; detail: string };
  rows: ResultRow[];
  /** El botín (null: esta pelea no da botín propio, como las de expedición). */
  loot: { text: string; k: Tone }[] | null;
  lesson?: string;
  /** Al perder contra un jefe con más de la mitad de las armas en contra: cuáles le van mejor. */
  armas?: string;
  /** Los rasgos ganados en ella (Beta). */
  gana: Nuevo[];
}

/** Un rasgo ganado, como se enseña; `elige`, si aún espera a que se diga cuál deja. */
interface Nuevo {
  g: Gana;
  rasgo: Trait;
  hero: Hero;
  elige: boolean;
}

/** Los rasgos ganados en una pelea: de su informe o, en las de expedición, de lo guardado en ella. */
function ganados(game: GameState, f: BossFight, report?: Report): Nuevo[] {
  const seed = f.sim?.setup.seed;
  const enDiario = () => {
    const logs = [
      ...(game.expeditions ?? []).map((e) => e.log),
      ...game.reports.flatMap((r) => (r.exp ? [r.exp.log] : [])),
    ];
    for (const l of logs.flat()) if (seed && l.fight?.sim?.setup.seed === seed) return l.fight.gana;
    return undefined;
  };
  return (report?.gana ?? enDiario() ?? f.gana ?? []).flatMap((g) => {
    const hero = game.heroes.find((h) => h.id === g.id);
    if (!hero) return [];
    const elige = !!g.elige && !!hero.gestas?.espera?.some((x) => x.id === g.rasgo);
    // La que se rechazó en la ficha ya no se enseña.
    if (g.elige && !elige && !hero.traits.some((x) => x.id === g.rasgo)) return [];
    return [{ g, rasgo: { id: g.rasgo, ...(g.de ? { de: g.de } : {}) }, hero, elige }];
  });
}

/** El informe de una pelea guardada, si lo hay (por su semilla: la partida se copia a cada paso). */
export function reportOf(game: GameState, f: BossFight): Report | undefined {
  const seed = f.sim?.setup.seed;
  const qs = f.quest?.seed;
  if (!seed && !qs) return undefined;
  return game.reports.find(
    (r) => !!r.fight && (seed ? r.fight.sim?.setup.seed === seed : r.fight.quest?.seed === qs),
  );
}

const TONE: Record<string, Tone> = { good: 'bien', bad: 'mal', warn: 'aviso', info: 'raro' };

interface Input {
  fight: BossFight;
  /** El registro de la pelea (tal como se vio) y cómo acabaron las unidades. */
  events: readonly FightEvent[];
  units: readonly FightUnit[];
  won: boolean;
  /** Héroes en el suelo al acabar y su vida (0–1). */
  downed: readonly string[];
  hp?: Record<string, number>;
  seconds: number;
  foe: string;
  eyebrow: string;
  game: GameState;
}

/** Arma lo que enseña la pantalla de resultado. */
export function resultOf(x: Input): ResultData {
  const { fight: f, game } = x;
  const report = reportOf(game, f);
  // Lo que quedó de cada uno sale del informe (si ya se ha resuelto) o de lo guardado.
  const roster = report?.fight?.heroes ?? f.heroes;
  const tally = tallyFight(
    x.events,
    f.heroes.map((h) => h.id),
  );
  // La experiencia y el botín, solo si la pelea tiene su informe (jefes y encargos); la barra,
  // solo si es de hoy (la de días atrás ya no es la de entonces).
  const xp = report ? XP[report.outcome] : undefined;
  const fresh = !!report && report.day === game.day;
  const levels = new Map<string, number>();
  for (const c of report?.chips ?? [])
    if (typeof c.t !== 'string' && c.t.k === 'informes.sube_nivel')
      levels.set(String(c.t.p?.heroe), Number(c.t.p?.nivel));
  const rows: ResultRow[] = f.heroes.map((h) => {
    const r = roster.find((y) => y.id === h.id) ?? h;
    const hero = game.heroes.find((y) => y.id === h.id);
    const mine = tally.heroes.find((y) => y.id === h.id)!;
    const gone = r.fate === 'muerto' || r.fate === 'desaparecido';
    const end = x.hp?.[h.id];
    const state: ResultRow['state'] = gone
      ? { text: t(`etiquetas.estado.${r.fate}`, { sexo: h.sex }), k: 'mal' }
      : x.downed.includes(h.id)
        ? { text: t('paneles.resultado.suelo'), k: 'mal' }
        : end !== undefined && end < 0.5
          ? {
              text: t('paneles.resultado.tocado', { sexo: h.sex, pct: Math.round(end * 100) }),
              k: 'aviso',
            }
          : { text: t('paneles.resultado.en_pie'), k: 'bien' };
    return {
      id: h.id,
      name: h.name.split(' ')[0]!,
      sub: CLASS_NAMES[h.cls][h.sex],
      look: fighterLook(game, h),
      marks: { eyepatch: h.eyepatch, scar: h.scar, gear: h.gear },
      dealt: mine.dealt,
      healed: mine.healed,
      xp: gone ? undefined : xp,
      xpBar: fresh && hero && !gone ? Math.min(1, hero.xp / XP_PER_LEVEL) : undefined,
      level: levels.get(h.name),
      state,
    };
  });
  const top = standout(tally, x.won);
  const who = top ? f.heroes.find((h) => h.id === top.id) : undefined;
  const best =
    top && who
      ? {
          id: top.id,
          motive: t('paneles.resultado.motivo', {
            final: top.final,
            por: top.why,
            sexo: who.sex,
          }),
          detail: t('paneles.resultado.detalle', { por: top.why, n: top.n }),
        }
      : undefined;
  const time = clock(x.seconds);
  // El jefe es uno; los de una expedición o un encargo pueden ser varios («Alimañas»): sin verbo.
  const many = !!f.foe;
  const sub = x.won
    ? t(many ? 'paneles.resultado.contra' : 'paneles.resultado.cae', {
        enemigo: x.foe,
        tiempo: time,
      })
    : t(many ? 'paneles.resultado.contra_queda' : 'paneles.resultado.sigue', {
        enemigo: x.foe,
        pct: Math.max(1, Math.round(foesLeft(x.units) * 100)),
        tiempo: time,
      });
  let line: string | undefined;
  if (!x.won) {
    const standing = f.heroes.length - x.downed.length;
    const l = lesson(tally, standing);
    const first = l.key === 'primero' ? f.heroes.find((h) => h.id === l.id) : undefined;
    line =
      l.key === 'fuertes'
        ? t('paneles.resultado.paso_fuertes', { n: l.n })
        : l.key === 'tiempo'
          ? t('paneles.resultado.paso_tiempo', { enemigo: x.foe })
          : first
            ? t('paneles.resultado.paso_primero', {
                heroe: first.name.split(' ')[0]!,
                sexo: first.sex,
              })
            : t('paneles.resultado.paso_fuerza', { enemigo: x.foe });
  }
  // El botín: las chapas del informe, menos las heridas y los niveles (van en cada fila).
  const loot = report
    ? report.chips
        .filter(
          (c) =>
            typeof c.t === 'string' ||
            !/^informes\.(sube_nivel|chip_herida|chip_herido|chip_grave|chip_desaparecido|chip_caido)$|^rasgos\.gestas\./.test(
              c.t.k,
            ),
        )
        .map((c) => ({
          text: tx(c.t),
          k:
            typeof c.t !== 'string' && c.t.k === 'informes.chip_monedas'
              ? ('oro' as const)
              : (TONE[c.k] ?? 'bien'),
        }))
    : null;
  return {
    won: x.won,
    eyebrow: x.eyebrow,
    sub,
    best,
    rows,
    loot,
    lesson: line,
    armas: x.won ? undefined : armasMal(f, x.foe),
    gana: ganados(game, f, report),
  };
}

/** El aviso de las armas, si más de la mitad del grupo las llevaba en contra ante un jefe. */
function armasMal(f: BossFight, enemigo: string): string | undefined {
  const units = f.sim?.setup.units ?? [];
  const tipo = f.foe ? undefined : tipoDe(units.find((u) => u.side === 'e')?.foe);
  const van = units.filter((u) => u.side === 'h');
  const mal = van.filter((u) => ventaja(u.tipo, tipo) < 1).length;
  if (!tipo || mal * 2 <= van.length) return undefined;
  return t('paneles.resultado.armas_en_contra', {
    n: mal,
    total: van.length,
    enemigo,
    tipo: ganaA(tipo),
  });
}

interface Props {
  data: ResultData;
  onAgain: () => void;
  onClose: () => void;
  onGesta?: (id: string, rasgo: TraitId, quita: TraitId | null) => void;
}

export function FightResult({ data: d, onAgain, onClose, onGesta }: Props) {
  const best = d.best && d.rows.find((r) => r.id === d.best!.id);
  return (
    <section
      class={`fres ${d.won ? 'is-won' : 'is-lost'}`}
      role="dialog"
      aria-label={d.won ? t('paneles.resultado.victoria') : t('paneles.resultado.derrota')}
    >
      <div class="fres-scroll">
        <span class="eyebrow">{d.eyebrow}</span>
        <h2 class="fres-title">
          {d.won ? t('paneles.resultado.victoria') : t('paneles.resultado.derrota')}
        </h2>
        <p class="fres-sub">{d.sub}</p>
        {best && d.best && (
          <>
            <h3 class="fres-sec">{t('paneles.resultado.destaco')}</h3>
            <div class="fres-best">
              <Portrait look={best.look} marks={best.marks} scale={1} />
              <span>
                <small>{d.best.motive}</small>
                <b>{best.name}</b>
                <span>{d.best.detail}</span>
              </span>
            </div>
          </>
        )}
        {d.gana.length > 0 && (
          <>
            <h3 class="fres-sec">{t('rasgos.gestas.nuevos')}</h3>
            {d.gana.map(({ g, rasgo, hero, elige }) =>
              elige && onGesta ? (
                <EligeGesta
                  key={`${g.id}-${g.rasgo}`}
                  hero={hero}
                  gesta={rasgo}
                  onElige={(q) => onGesta(g.id, g.rasgo, q)}
                />
              ) : (
                <div
                  key={`${g.id}-${g.rasgo}`}
                  class={`fres-best ${g.tipo === 'secuela' ? 'is-secuela' : ''}`}
                >
                  <Portrait look={lookOf(hero)} marks={marksOf(hero)} scale={1} />
                  <span>
                    <small>{t(`rasgos.gestas.${g.tipo}`)}</small>
                    <b>
                      {t(`rasgos.gestas.${elige ? 'puede' : 'gana'}`, {
                        nombre: hero.name.split(' ')[0]!,
                        rasgo: traitLabel(rasgo, hero.sex),
                      })}
                    </b>
                    <span>
                      {rasgoDesc(rasgo)}
                      {g.quita &&
                        ` ${t('rasgos.gestas.pierde', { rasgo: traitLabel({ id: g.quita }, hero.sex) })}`}
                      {elige && ` ${t('rasgos.gestas.luego')}`}
                    </span>
                  </span>
                </div>
              ),
            )}
          </>
        )}
        <h3 class="fres-sec">{t('paneles.resultado.el_grupo')}</h3>
        <table class="fres-table">
          <thead>
            <tr>
              <th>{t('paneles.resultado.quien')}</th>
              <th class="n">{t('paneles.resultado.dano')}</th>
              <th class="n">{t('paneles.resultado.curas')}</th>
              <th>{t('paneles.resultado.experiencia')}</th>
              <th>{t('paneles.resultado.como_queda')}</th>
            </tr>
          </thead>
          <tbody>
            {d.rows.map((r) => (
              <tr key={r.id}>
                <td class="fres-who">
                  <div>
                    <Portrait look={r.look} marks={r.marks} scale={1} alive={false} />
                    <span>
                      {r.name}
                      <small>{r.sub}</small>
                    </span>
                  </div>
                </td>
                <td class="n">
                  <small>{t('paneles.resultado.dano_corto')}</small>
                  <b>{r.dealt || '–'}</b>
                </td>
                <td class={`n ${r.healed ? '' : 'is-none'}`}>
                  <small>{t('paneles.resultado.curas_corto')}</small>
                  <b>{r.healed || '–'}</b>
                </td>
                <td class="fres-xp">
                  <div>
                    {r.xp !== undefined && (
                      <>
                        <b>{t('paneles.resultado.exp', { n: r.xp })}</b>
                        <small>{t('paneles.resultado.exp_corto', { n: r.xp })}</small>
                      </>
                    )}
                    {r.xpBar !== undefined && (
                      <span class="fres-bar" aria-hidden="true">
                        <i style={{ width: `${r.xpBar * 100}%` }} />
                      </span>
                    )}
                    {r.level !== undefined && (
                      <span class="fres-chip is-bien">
                        {t('paneles.resultado.nivel', { n: r.level })}
                      </span>
                    )}
                  </div>
                </td>
                <td class="fres-state">
                  <span class={`fres-chip is-${r.state.k}`}>{r.state.text}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {d.armas && (
          <p class="fres-armas">
            <span class="arma-va is-no" aria-hidden="true">
              ▼
            </span>
            <span>{d.armas}</span>
          </p>
        )}
        {(d.loot || d.lesson) && (
          <>
            {d.loot && <h3 class="fres-sec">{t('paneles.resultado.botin')}</h3>}
            <div class="fres-loot">
              {d.loot &&
                (d.loot.length ? (
                  d.loot.map((c, i) => (
                    <span key={i} class={`fres-chip is-${c.k}`}>
                      {c.text}
                    </span>
                  ))
                ) : (
                  <span class="fres-chip">{t('paneles.resultado.sin_botin')}</span>
                ))}
              {d.lesson && <p class="fres-lesson">{d.lesson}</p>}
            </div>
          </>
        )}
      </div>
      <div class="fres-acts">
        <button class="btn btn-wood" onClick={onAgain}>
          {t('paneles.resultado.ver_otra_vez')}
        </button>
        <button class="btn btn-gold" onClick={onClose}>
          {t('paneles.resultado.seguir')}
        </button>
      </div>
    </section>
  );
}
