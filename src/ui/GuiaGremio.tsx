import type { ComponentChildren, RefObject } from 'preact';
import { useState } from 'preact/hooks';
import { audio } from '../audio/audio';
import type { Action } from '../core/game';
import type { GameState } from '../core/model';
import { isBeta } from '../core/motor/beta';
import { avisosGuia } from '../core/novedades';
import { LETTER } from '../core/tutorial';
import { GLOSSARY } from '../data/glossary';
import { GUIDES, GUIDES_BETA, GUIDE_GROUPS, type GuideId } from '../data/guides';
import { NEWS_DECKS } from '../data/novedades';
import { t } from '../textos';
import { GuideCards } from './GuideCards';
import { NewsSlides } from './NewsSlides';
import { SheetBar } from './SheetBar';
import { SheetGrip } from './SheetGrip';
import { tipsAtrasadas, tipsLista } from './tips';

type Vista = 'lista' | 'notas' | 'novedades' | 'glosario';

interface Props {
  /** Sin partida (desde el título), ni notas ni novedades. */
  game: GameState | null;
  /** Los avisos de novedades leídos en este dispositivo. */
  leidos: readonly string[];
  onAviso: (id: string) => void;
  onAct: (a: Action) => void;
  onClose: () => void;
  /** Al entrenamiento del combate (`Entreno.tsx`). */
  onEntrena: () => void;
  /** Escape y el botón «atrás»: dan un paso atrás (la tarjeta, el apartado y, al final, la guía). */
  atras: RefObject<() => void>;
}

/**
 * La guía del gremio: todo lo que explica el juego, para repasarlo cuando se quiera (las guías, las
 * notas de Fausto, los avisos de novedades y el glosario). Se abre desde el Gremio, el engranaje y
 * Ajustes. Leer no cambia la partida: solo marca lo leído.
 */
export function GuiaGremio({ game, leidos, onAviso, onAct, onClose, onEntrena, atras }: Props) {
  const [vista, setVista] = useState<Vista>('lista');
  const [guide, setGuide] = useState<GuideId | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const cierraAviso = () => {
    if (aviso) onAviso(aviso);
    setAviso(null);
  };
  atras.current = () => {
    if (guide) setGuide(null);
    else if (aviso) cierraAviso();
    else if (vista !== 'lista') setVista('lista');
    else onClose();
  };
  const beta = isBeta();
  const abre = (f: () => void) => {
    audio.play('select');
    f();
  };
  const notas = game ? tipsLista(game) : [];
  const avisos = game ? avisosGuia(game) : [];
  const nuevos = avisos.filter((id) => !leidos.includes(id)).length;
  const glosario = GLOSSARY.filter((g) => beta || !g.beta);
  const fila = (key: string, titulo: string, sub: string, cuenta: string, f: () => void) => (
    <button key={key} class="guia-fila" onClick={() => abre(f)}>
      <span>
        <b>{titulo}</b>
        <small>{sub}</small>
      </span>
      <em>{cuenta}</em>
    </button>
  );
  const titulo = vista === 'lista' ? t('guias.ui.nombre') : t(`guias.${vista}.nombre`);
  return (
    <div class="card-backdrop save-backdrop as-sheet" onClick={onClose}>
      <article
        class="herocard settings guia"
        role="dialog"
        aria-label={titulo}
        onClick={(e) => e.stopPropagation()}
      >
        <SheetGrip onDown={onClose} />
        <SheetBar
          title={titulo}
          {...(vista !== 'lista' && {
            back: { label: t('guias.ui.nombre'), onBack: () => setVista('lista') },
          })}
          onClose={onClose}
          closeLabel={t('guias.ui.cerrar')}
        />
        <div class="qs-scroll" key={vista}>
          {vista === 'lista' && (
            <>
              {GUIDE_GROUPS.map((g) => (
                <section key={g.key}>
                  <h4 class="qs-sub">{t(`guias.grupo.${g.key}`)}</h4>
                  {g.guides
                    .filter((id) => beta || !GUIDES_BETA.includes(id))
                    .map((id) =>
                      fila(
                        id,
                        t(`guias.${id}.nombre`),
                        t(`guias.${id}.lema`),
                        String(GUIDES[id].length),
                        () => setGuide(id),
                      ),
                    )}
                </section>
              ))}
              <section>
                <h4 class="qs-sub">{t('guias.grupo.releer')}</h4>
                {game &&
                  fila(
                    'novedades',
                    t('guias.novedades.nombre'),
                    t('guias.novedades.lema'),
                    nuevos ? t('guias.novedades.cuantas', { n: nuevos }) : String(avisos.length),
                    () => setVista('novedades'),
                  )}
                {fila(
                  'glosario',
                  t('guias.glosario.nombre'),
                  t('guias.glosario.lema'),
                  String(glosario.length),
                  () => setVista('glosario'),
                )}
                {game &&
                  fila(
                    'notas',
                    t('guias.notas.nombre'),
                    t('guias.notas.lema'),
                    `${notas.filter((n) => n.estado === 'leida').length}/${notas.length}`,
                    () => setVista('notas'),
                  )}
              </section>
            </>
          )}
          {vista === 'novedades' &&
            avisos.map((id) => {
              const leido = leidos.includes(id);
              return (
                <button key={id} class="guia-fila" onClick={() => abre(() => setAviso(id))}>
                  <span>
                    <b>{t(`novedades.${id}.nombre`)}</b>
                    <small>{t(`novedades.${id}.${NEWS_DECKS[id]!.slides[0]!.key}.titulo`)}</small>
                  </span>
                  <em class={leido ? '' : 'is-nuevo'}>
                    {t(leido ? 'guias.novedades.leido' : 'guias.novedades.sin_leer')}
                  </em>
                </button>
              );
            })}
          {vista === 'glosario' && (
            <>
              <p class="tiny">{t('pantallas.settingsmenu.manten_pulsado_un_boton')}</p>
              <dl class="glossary">
                {glosario.map((g) => (
                  <div key={g.term}>
                    <dt>{g.term}</dt>
                    <dd>{g.text}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
          {vista === 'notas' && game && <Notas game={game} notas={notas} onAct={onAct} />}
        </div>
      </article>
      {guide && (
        <Encima>
          <GuideCards guide={guide} onClose={() => setGuide(null)} onEntrena={onEntrena} />
        </Encima>
      )}
      {aviso && (
        <Encima>
          <NewsSlides
            id={aviso}
            onEntrena={() => {
              cierraAviso();
              onEntrena();
            }}
            onClose={(g) => {
              cierraAviso();
              if (g) setGuide(g);
            }}
          />
        </Encima>
      )}
    </div>
  );
}

/** Lo que se abre encima: tocar fuera lo cierra a él, no a la guía entera. */
const Encima = ({ children }: { children: ComponentChildren }) => (
  <div onClick={(e) => e.stopPropagation()}>{children}</div>
);

/** Las notas de Fausto, con lo leído y lo que no, y volver a recibirlas si aún queda alguna. */
function Notas({
  game,
  notas,
  onAct,
}: {
  game: GameState;
  notas: ReturnType<typeof tipsLista>;
  onAct: (a: Action) => void;
}) {
  const quedan = notas.filter((n) => n.estado === 'por_salir').length;
  return (
    <>
      {game.tips?.includes('*') && (
        <div class="guia-apagadas">
          <p>{t(quedan ? 'guias.notas.apagadas' : 'guias.notas.no_quedan', { n: quedan })}</p>
          {quedan > 0 && (
            <button
              class="btn btn-gold"
              onClick={() => {
                audio.play('select');
                onAct({ type: 'tipsOn', calladas: tipsAtrasadas(game) });
              }}
            >
              {t('guias.notas.volver')}
            </button>
          )}
        </div>
      )}
      <details class="set-fold guia-nota">
        <summary>
          <b>{t('guias.notas.carta')}</b>
        </summary>
        {LETTER.body.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
        <p>{LETTER.sign}</p>
      </details>
      {notas
        .filter((n) => n.estado !== 'por_salir')
        .map(({ tip, estado }) => (
          <details
            key={tip.id}
            class="set-fold guia-nota"
            onToggle={(e) => {
              if (e.currentTarget.open && estado === 'sin_leer')
                onAct({ type: 'tipRead', id: tip.id });
            }}
          >
            <summary>
              <b>{t(`guias.notas.titulos.${tip.id}`)}</b>
              <em class={estado === 'leida' ? '' : 'is-nuevo'}>{t(`guias.notas.${estado}`)}</em>
            </summary>
            <p>{tip.text}</p>
          </details>
        ))}
      {quedan > 0 && <p class="tiny">{t('guias.notas.por_salir', { n: quedan })}</p>}
    </>
  );
}
