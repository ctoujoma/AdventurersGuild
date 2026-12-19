/**
 * Aprender a pelear (T3.3, segunda parte; maquetas aprobadas, láminas g y g2):
 *
 * - **La leyenda «Qué para qué»** (`QueParaQue`): cada familia de intención con su color, sus
 *   movimientos y los botones que la paran; lo que el grupo no lleva, apagado. Sale en la pelea (la
 *   «i» de los mandos, que la pausa), en Ajustes › «Repetir tutoriales» › «Combate» y en el
 *   Bestiario.
 * - **La nota de la primera vez** (`LessonNote`): la primera vez que se ve cada familia de intención
 *   en una pelea en directo (nunca en repeticiones ni con «Auto»), la pelea se para y Fausto
 *   explica qué es y qué botón la para; el icono y el botón se iluminan.
 *
 * `useFightHelp` lo junta para una pelea: dice cuándo está parada (`hold`), mira si hay una nota
 * nueva (`check`, a cada fotograma; también apunta las intenciones vistas, para el Bestiario) y
 * pinta la nota o la leyenda (`view`). Solo con Beta (las
 * peleas que lo usan, `BossFight` y el asalto nuevo, ya lo son).
 */
import { useRef, useState } from 'preact/hooks';
import { FAMILY_HEX, intentIcon } from '../art/intenciones';
import type { FightUnit } from '../core/fight';
import { MOVES, intentName, type MoveFamily, type MoveId } from '../core/movimientos';
import { CLASS_NAMES } from '../data/labels';
import { list, t } from '../textos';
import { Icon } from './icons';
import {
  LEGEND_FAMS,
  apuntarIntenciones,
  botonVista,
  botonesDelGrupo,
  botonesDe,
  botonesFam,
  claseDe,
  colorLeccion,
  leccionNueva,
  leccionesVistas,
  movesOf,
  verLeccion,
  type Leccion,
} from './leyenda';
import { IntentRing, PixIcon } from './PixIcon';
import { faustoLook, Speaker, Typed, VOICE } from './Speaker';

/** Lo que va entre asteriscos, en negrita (como en las notas del tutorial). */
function marked(text: string) {
  return text.split('*').map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part));
}

interface LegendProps {
  /** Los botones que lleva el grupo (ids); sin él, todos encendidos y con su clase. */
  has?: ReadonlySet<string>;
  /** Los movimientos que ya ha visto (el Bestiario): los demás, en sombra. Sin él, todos. */
  seen?: ReadonlySet<MoveId>;
  /** Solo estas familias (el Bestiario de un enemigo). */
  only?: readonly MoveFamily[];
}

/** La leyenda: una fila por familia, con sus movimientos y los botones que la paran. */
export function QueParaQue({ has, seen, only }: LegendProps) {
  const fams = only ? LEGEND_FAMS.filter((f) => only.includes(f)) : LEGEND_FAMS;
  return (
    <ul class="qpq">
      {fams.map((fam) => {
        const color = FAMILY_HEX[fam];
        const btns = botonesFam(fam);
        return (
          <li key={fam} class="qpq-row" style={{ '--c': color }}>
            <span class="qpq-moves" aria-hidden="true">
              {movesOf(fam).map((m) => (
                <span
                  key={m}
                  class={`qpq-move ${seen && !seen.has(m) ? 'is-shadow' : ''}`}
                  title={seen && !seen.has(m) ? '?' : t(`peleas.movimientos.${m}.nombre`)}
                >
                  <PixIcon
                    id={intentIcon({ move: m })}
                    color={seen && !seen.has(m) ? '#3a4466' : color}
                    size={18}
                  />
                </span>
              ))}
            </span>
            <span class="qpq-what">
              <b>{t(`peleas.leyenda.familias.${fam}.nombre`)}</b>
              <small>
                {list(
                  movesOf(fam).map((m) =>
                    seen && !seen.has(m) ? '?' : t(`peleas.movimientos.${m}.nombre`).toLowerCase(),
                  ),
                )}
              </small>
              <small class="qpq-text">{t(`peleas.leyenda.familias.${fam}.texto`)}</small>
            </span>
            <span class="qpq-btns">
              {btns.length ? (
                btns.map((b) => {
                  const v = botonVista(b);
                  const off = has && !has.has(b.id);
                  const cls = claseDe(b);
                  return (
                    <span key={b.id} class={`qpq-btn ${off ? 'is-off' : ''}`}>
                      <PixIcon id={v.icon} color={off ? '#8b9bb4' : color} size={14} />
                      <span>{v.name}</span>
                      {off ? (
                        <small>{t('peleas.leyenda.falta')}</small>
                      ) : (
                        !has &&
                        cls && (
                          <small>
                            {t('peleas.leyenda.de_clase', {
                              clase: CLASS_NAMES[cls].m.toLowerCase(),
                            })}
                          </small>
                        )
                      )}
                    </span>
                  );
                })
              ) : (
                <small class="qpq-none">{t('peleas.leyenda.no_se_para')}</small>
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** La leyenda en la pelea, con la pelea en pausa: «Seguir» la quita. */
function LegendDialog({
  has,
  tip,
  onClose,
}: {
  has?: ReadonlySet<string>;
  tip?: string;
  onClose: () => void;
}) {
  return (
    <div class="fhelp-back" onClick={onClose}>
      <span class="fhelp-pause" aria-hidden="true">
        {t('peleas.leyenda.pausa')}
      </span>
      <article
        class="fhelp-legend"
        role="dialog"
        aria-label={t('peleas.leyenda.titulo')}
        onClick={(e) => e.stopPropagation()}
      >
        <header class="fhelp-head">
          <b>{t('peleas.leyenda.titulo')}</b>
          <button class="btn-icon" aria-label={t('peleas.leyenda.cerrar')} onClick={onClose}>
            <Icon name="close" size={14} />
          </button>
        </header>
        <p class="fhelp-rule">{t('peleas.leyenda.regla')}</p>
        <QueParaQue has={has} />
        {has && <p class="fhelp-foot">{t('peleas.leyenda.apagado')}</p>}
        {tip && (
          <p class="fhelp-foot">
            <b>{t('peleas.leyenda.como')}:</b> {tip}
          </p>
        )}
        <button class="btn btn-gold fhelp-go" onClick={onClose}>
          {t('peleas.leyenda.seguir')}
        </button>
      </article>
    </div>
  );
}

/** Una nota de la primera vez, ya escrita. */
interface LessonView {
  key: string;
  move: MoveId;
  name?: string;
  color: string;
  text: string;
  /** Los botones que se iluminan (ids). */
  btns: string[];
}

/** La nota de Fausto la primera vez de una familia de intención (la pelea, en pausa). */
function LessonNote({ l, onOk, onAll }: { l: LessonView; onOk: () => void; onAll: () => void }) {
  return (
    <>
      <span class="fhelp-pause" aria-hidden="true">
        {t('peleas.nota.pausa')}
      </span>
      <aside
        class="notebook has-speaker fhelp-note"
        style={{ '--c': l.color }}
        role="dialog"
        aria-label={t('pantallas.tutorialnote.cuaderno_de_fausto')}
      >
        <Speaker look={faustoLook('serio')} name={t('pantallas.tutorialnote.fausto')} charcoal />
        <span class="notebook-head fhelp-note-head">
          <IntentRing
            icon={intentIcon(l)}
            color={l.color}
            frac={1}
            size={30}
            plain={MOVES[l.move].family === 'furia'}
          />
          {intentName(l)}
        </span>
        <Typed text={l.text} voice={VOICE.fausto} render={marked} />
        <div class="notebook-actions">
          <button class="btn btn-gold" onClick={onOk}>
            {t('peleas.nota.entendido')}
          </button>
          <button class="btn btn-wood" onClick={onAll}>
            {t('peleas.nota.ver_todas')}
          </button>
        </div>
      </aside>
    </>
  );
}

/** Escribe la nota de una intención: qué es y quién del grupo la para (o que nadie). */
export function lessonText(
  l: Leccion,
  heroes: readonly FightUnit[],
  nameOf: (id: string) => string,
): string {
  const head = t(`peleas.nota.${l.key}`, {
    enemigo: nameOf(l.from),
    intencion: intentName(l),
  });
  if (MOVES[l.move].family === 'furia') return head;
  const ids = botonesDe(l.move).map((b) => b.id);
  const who: string[] = [];
  for (const h of heroes) {
    if (h.hp <= 0) continue;
    for (const id of [h.response, h.ability])
      if (id && ids.includes(id))
        who.push(
          t('peleas.nota.con', {
            nombre: nameOf(h.id),
            boton: botonVista({ kind: id === h.response ? 'respuesta' : 'ataque', id }).name,
          }),
        );
  }
  const tail = who.length
    ? t('peleas.nota.quien', { quien: list(who, 'o') })
    : t('peleas.nota.nadie');
  return `${head} ${tail}`;
}

interface HelpOpts {
  /** Salen notas ahora: pelea en directo y sin «Auto». */
  lessons: boolean;
  /** Los nuestros (para lo que lleva el grupo y quién la para). */
  heroes: () => readonly FightUnit[];
  /** El nombre corto de cualquiera de la pelea. */
  nameOf: (id: string) => string;
  /** «Cómo se manda» al pie de la leyenda (en directo). */
  tip?: string;
}

/**
 * La ayuda de una pelea: la nota de la primera vez y la leyenda, las dos con la pelea en pausa
 * (`hold`, que la pelea lee a cada fotograma). `check(foes)`, a cada fotograma: si hay una
 * intención cuya nota no se ha visto, para la pelea y la enseña (y la apunta como vista).
 */
export function useFightHelp(opts: HelpOpts) {
  const o = useRef(opts);
  o.current = opts;
  const hold = useRef(false);
  const seen = useRef<Set<string> | null>(null);
  const [lesson, setLesson] = useState<LessonView | null>(null);
  const [legend, setLegend] = useState(false);

  const check = (foes: readonly FightUnit[]) => {
    apuntarIntenciones(foes);
    if (hold.current || !o.current.lessons) return;
    seen.current ??= leccionesVistas();
    const l = leccionNueva(foes, seen.current);
    if (!l) return;
    seen.current.add(l.key);
    verLeccion(l.key);
    hold.current = true;
    setLesson({
      key: l.key,
      move: l.move,
      ...(l.name ? { name: l.name } : {}),
      color: colorLeccion(l.key),
      text: lessonText(l, o.current.heroes(), o.current.nameOf),
      btns: botonesDe(l.move).map((b) => b.id),
    });
  };
  const close = () => {
    hold.current = false;
    setLesson(null);
    setLegend(false);
  };
  const open = () => {
    hold.current = true;
    setLegend(true);
  };
  // Lo que lleva el grupo, al abrir la leyenda.
  const has = legend ? botonesDelGrupo(o.current.heroes()) : undefined;
  // Mientras sale la nota: el icono de la intención y los botones que la paran, iluminados.
  const glow = lesson && !legend && (
    <style>
      {`.fscene-badge, .fintent:not(.is-plain) { filter: drop-shadow(0 0 4px ${lesson.color}) drop-shadow(0 0 2px #fff); }
${lesson.btns.map((id) => `.tc-act[data-act="${id}"]`).join(', ') || '.fhelp-none'} { box-shadow: 0 0 0 2px #fff, 0 0 12px 3px ${lesson.color}; z-index: 2; }`}
    </style>
  );
  const view = (
    <>
      {glow}
      {lesson && !legend && <LessonNote l={lesson} onOk={close} onAll={() => setLegend(true)} />}
      {legend && <LegendDialog has={has} tip={o.current.tip} onClose={close} />}
    </>
  );
  return { hold, check, open, close, view, busy: !!lesson || legend };
}

/**
 * Una nota de Fausto de la primera vez que no es de una intención (T4.4): la pausa del principio
 * y la formación, y la pista de la cámara. Como las de las intenciones; `pista`, pequeña y en una
 * esquina (no para la pelea).
 */
export function NotaFausto({
  titulo,
  texto,
  onOk,
  pista,
}: {
  titulo: string;
  texto: string;
  onOk: () => void;
  pista?: boolean;
}) {
  return (
    <aside
      class={`notebook has-speaker fhelp-note ${pista ? 'is-pista' : 'is-pausa'}`}
      style={{ '--c': '#feae34' }}
      role="dialog"
      aria-label={titulo}
    >
      <Speaker look={faustoLook('serio')} name={t('pantallas.tutorialnote.fausto')} charcoal />
      <span class="notebook-head fhelp-note-head">{titulo}</span>
      <Typed text={texto} voice={VOICE.fausto} render={marked} />
      <div class="notebook-actions">
        <button class="btn btn-gold" onClick={onOk}>
          {t('peleas.nota.entendido')}
        </button>
      </div>
    </aside>
  );
}

/** Las notas de la primera vez de T4.4 (se guardan con las de las intenciones: Ajustes las olvida). */
export const NOTA_PAUSA = 'f4-pausa';
export const NOTA_CAMARA = 'f4-camara';
export const notaVista = (k: string): boolean => leccionesVistas().has(k);
