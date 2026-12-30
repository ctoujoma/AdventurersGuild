import { useEffect, useMemo, useState } from 'preact/hooks';
import { audio } from '../audio/audio';
import type { GameState } from '../core/model';
import { customOf } from '../core/game';
import { CREST_COLORS, DEFAULT_NAME } from '../data/custom';
import { crestBoard } from '../world/props';
import { BufferImage } from './BufferImage';
import { TitleBackdrop } from './TitleBackdrop';
import { VERSION } from '../version';
import { NEWS, loadSeenNews, saveSeenNews, unseenNews } from '../platform/news';
import { t } from '../textos';

interface Props {
  /** Partida guardada, si la hay. */
  saved: GameState | null;
  onContinue: () => void;
  onNew: () => void;
  onSaves: () => void;
  onSettings: () => void;
  /** El Campo de pruebas (solo con Beta). */
  onCampo: () => void;
  /** Las pruebas del multijugador (solo en el modo prueba): el duelo en directo, sin la torre. */
  onDuelo?: (() => void) | undefined;
  /** Con El Palomar reparado: a su panel, y un duelo con el primer amigo que acepte. */
  onAmigos?: (() => void) | undefined;
  onRapido?: (() => void) | undefined;
  /** Beta: el combate nuevo, en pruebas (botón de la esquina). */
  beta: boolean;
  onBeta: () => void;
}

/** Pantalla de título sobre un paisaje de noche (sin la taberna): el rótulo cae con un golpe seco. */
export function Title({
  saved,
  onContinue,
  onNew,
  onSaves,
  onSettings,
  onCampo,
  onDuelo,
  onAmigos,
  onRapido,
  beta,
  onBeta,
}: Props) {
  const [confirm, setConfirm] = useState(false);
  const [news, setNews] = useState(() => unseenNews(NEWS, loadSeenNews()));
  // U17: las novedades, en una cinta bajo la versión que se abre al tocar (no encima del logo).
  const [newsOpen, setNewsOpen] = useState(false);
  const closeNews = () => {
    if (NEWS[0]) saveSeenNews(NEWS[0].pr);
    setNews([]);
    setNewsOpen(false);
  };
  const custom = saved ? customOf(saved) : null;
  const sign = useMemo(() => {
    const col = CREST_COLORS[custom?.color ?? 'vino'];
    return crestBoard(col.field, col.dark, custom?.symbol ?? 'jarra');
  }, [custom?.color, custom?.symbol]);

  useEffect(() => {
    const t = setTimeout(() => audio.play('impact'), 160);
    return () => clearTimeout(t);
  }, []);

  return (
    <div class="title-screen">
      <TitleBackdrop />
      <button
        class={`title-beta${beta ? ' on' : ''}`}
        aria-pressed={beta}
        title={t('pantallas.title.beta_ayuda', { on: beta ? 'si' : 'no' })}
        onClick={onBeta}
      >
        {t('pantallas.title.beta', { on: beta ? 'si' : 'no' })}
      </button>
      <div class="title-flash" aria-hidden="true" />
      <div class="title-shake">
        <div class="title-logo">
          <span class="title-dust" aria-hidden="true" />
          <BufferImage buf={sign} scale={4} class="title-sign" />
          <span class="title-small">{t('pantallas.title.el_gremio_de')}</span>
          <h1 class="title-big">{t('pantallas.title.aventureros')}</h1>
          <span class="title-plaque">{custom?.name ?? DEFAULT_NAME}</span>
        </div>
        <nav class="title-menu" aria-label={t('pantallas.title.menu_principal')}>
          {saved && !confirm && (
            <button class="btn btn-gold" onClick={onContinue}>
              {t('pantallas.title.continuar_dia', { dia: saved.day })}
            </button>
          )}
          {confirm ? (
            <div class="title-confirm">
              <span>{t('pantallas.title.ya_tienes_una_partida', { dia: saved?.day })}</span>
              <div class="herocard-actions">
                <button class="btn btn-red" onClick={onNew}>
                  {t('pantallas.title.empezar_otra')}
                </button>
                <button class="btn btn-wood" onClick={() => setConfirm(false)}>
                  {t('pantallas.title.cancelar')}
                </button>
              </div>
            </div>
          ) : (
            <button
              class={`btn ${saved ? 'btn-wood' : 'btn-gold'}`}
              onClick={() => (saved ? setConfirm(true) : onNew())}
            >
              {t('pantallas.title.nueva_partida')}
            </button>
          )}
          {!confirm && onAmigos && onRapido && (
            <div class="title-pruebas">
              <button class="btn btn-wood" onClick={onAmigos}>
                {t('palomar.menu.amigos')}
              </button>
              <button class="btn btn-wood" onClick={onRapido}>
                {t('palomar.menu.rapido')}
              </button>
            </div>
          )}
          {!confirm && (
            <button class="btn btn-wood" onClick={onSaves}>
              {t('pantallas.title.guardar_y_cargar')}
            </button>
          )}
          {!confirm && (
            <button class="btn btn-wood" onClick={onSettings}>
              {t('pantallas.title.ajustes')}
            </button>
          )}
          {!confirm && beta && (
            <div class="title-pruebas">
              <button class="btn btn-wood" onClick={onCampo} title={t('campo.abrir_ayuda')}>
                {t('campo.abrir')}
              </button>
              {onDuelo && (
                <button class="btn btn-wood" onClick={onDuelo} title={t('duelo.abrir_ayuda')}>
                  {t('duelo.abrir')}
                </button>
              )}
            </div>
          )}
        </nav>
      </div>
      <span class="title-foot">
        {t('pantallas.title.toca_un_boton_para')}
        <small class="title-version">{t('pantallas.title.version', { version: VERSION })}</small>
        {news.length > 0 && (
          <button
            class="title-news-tag"
            aria-expanded={newsOpen}
            onClick={() => setNewsOpen(!newsOpen)}
          >
            {t('pantallas.title.novedades_n', { n: news.length })}
          </button>
        )}
      </span>
      {newsOpen && news.length > 0 && (
        <div
          class="title-confirm title-news"
          role="dialog"
          aria-label={t('pantallas.title.novedades')}
        >
          <strong>{t('pantallas.title.novedades')}</strong>
          <ul>
            {news.map((n) => (
              <li key={n.pr}>
                {n.title} <small>({n.date})</small>
              </li>
            ))}
          </ul>
          <button class="btn btn-gold" onClick={closeNews}>
            {t('pantallas.title.entendido')}
          </button>
        </div>
      )}
    </div>
  );
}
