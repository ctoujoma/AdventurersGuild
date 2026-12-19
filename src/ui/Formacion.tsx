/**
 * La formación en la hoja de salida (T4.4; maquetas de F4, lámina a; con Beta): dos columnas,
 * Detrás | Delante, con los enemigos a la derecha (como en la escena). Se coloca arrastrando (o
 * tocando una tarjeta, que la pasa a la otra fila), hasta `POR_LINEA` por fila; el cobarde va con
 * candado, siempre detrás. Un botón alterna entre la de serie (por clase) y la personalizada. Al
 * arrastrar o cambiar, un aviso dice qué cambia. Es de cada salida (L1 b): no se guarda en el héroe.
 */
import { useRef, useState } from 'preact/hooks';
import { audio } from '../audio/audio';
import { combatStats } from '../core/ficha';
import { POR_LINEA, filaFija, formacionDeSerie, type Fila, type Formacion } from '../core/filas';
import type { Facilities, Hero } from '../core/model';
import { CLASS_NAMES } from '../data/labels';
import { t } from '../textos';
import { Icon } from './icons';
import { Portrait } from './Portrait';
import { avisoFila, lineaTarjeta, mover, type EnFila } from './formacion';
import { heroFrame, lookOf, marksOf } from './view';

interface Props {
  heroes: readonly Hero[];
  fac: Facilities;
  /** La formación elegida (sin ella, la de serie). */
  value: Formacion | undefined;
  onChange: (f: Formacion | undefined) => void;
}

/** Lo que hace falta de cada héroe (su ritmo y si pega cuerpo a cuerpo, de su ficha). */
export function enFila(h: Hero, fac?: Pick<Facilities, 'arm'>): EnFila {
  const f = combatStats(h, h.worn, { fac });
  return {
    id: h.id,
    nombre: h.name.split(' ')[0]!,
    cerca: !f.ranged,
    every: f.every,
    fijo: filaFija(h),
  };
}

const FILAS: Fila[] = ['detras', 'delante'];
/** Lo que hay que mover el dedo para que sea arrastrar (y no tocar). */
const UMBRAL = 6;

export function Formacion({ heroes, fac, value, onChange }: Props) {
  const serie = formacionDeSerie(heroes);
  const mano = !!value;
  // La personalizada de antes, para volver a ella desde «De serie».
  const guardada = useRef<Formacion | undefined>(value);
  if (value) guardada.current = value;
  const ahora: Record<string, Fila> = { ...serie };
  if (value) for (const h of heroes) if (value[h.id] && !filaFija(h)) ahora[h.id] = value[h.id]!;
  const info = new Map(heroes.map((h) => [h.id, enFila(h, fac)]));
  const [aviso, setAviso] = useState<{ titulo?: string; texto: string; mal?: boolean } | null>(
    null,
  );
  const [drag, setDrag] = useState<{ id: string; x: number; y: number; over?: Fila } | null>(null);
  const press = useRef<{ id: string; x: number; y: number; moved: boolean } | null>(null);

  const pon = (id: string, fila: Fila) => {
    const q = info.get(id)!;
    const r = mover(ahora, q, fila);
    if ('why' in r) {
      audio.play('deselect');
      setAviso({ texto: r.why, mal: true });
      return;
    }
    if (ahora[id] === fila) return;
    audio.play('select');
    setAviso(avisoFila(q, fila));
    onChange(r.f);
  };
  const filaEn = (x: number, y: number): Fila | undefined => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-fila]');
    return (el?.dataset.fila as Fila | undefined) ?? undefined;
  };

  const tarjeta = (h: Hero, fila: Fila) => {
    const q = info.get(h.id)!;
    const linea = lineaTarjeta(q, fila, CLASS_NAMES[h.cls][h.sex]);
    const lifting = drag?.id === h.id;
    return (
      <li key={h.id}>
        <button
          type="button"
          class={`fm-card ${q.fijo ? 'is-fixed' : ''} ${lifting ? 'is-lifting' : ''}`}
          aria-label={t('peleas.formacion.pasar', { nombre: q.nombre, fila })}
          onPointerDown={(e) => {
            if (q.fijo) return;
            press.current = { id: h.id, x: e.clientX, y: e.clientY, moved: false };
            (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
          }}
          onPointerMove={(e) => {
            const p = press.current;
            if (!p || p.id !== h.id) return;
            if (!p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) < UMBRAL) return;
            p.moved = true;
            const over = filaEn(e.clientX, e.clientY);
            setDrag({ id: h.id, x: e.clientX, y: e.clientY, ...(over ? { over } : {}) });
            if (over && over !== ahora[h.id]) setAviso(avisoFila(q, over));
          }}
          onPointerUp={(e) => {
            const p = press.current;
            press.current = null;
            setDrag(null);
            if (!p || p.id !== h.id) return;
            if (!p.moved) return pon(h.id, fila === 'delante' ? 'detras' : 'delante');
            const over = filaEn(e.clientX, e.clientY);
            if (over) pon(h.id, over);
          }}
          onPointerCancel={() => {
            press.current = null;
            setDrag(null);
          }}
          onClick={(e) => {
            // Con el teclado (sin puntero): pasa a la otra fila.
            if (e.detail === 0 && !q.fijo) pon(h.id, fila === 'delante' ? 'detras' : 'delante');
            else if (q.fijo)
              setAviso({
                texto: t('peleas.formacion.aviso_cobarde', { nombre: q.nombre }),
                mal: true,
              });
          }}
        >
          <Portrait
            look={lookOf(h)}
            marks={marksOf(h)}
            frame={heroFrame(h)}
            scale={1}
            alive={false}
          />
          <span class="fm-card-txt">
            <b>{q.nombre}</b>
            <small>{linea.texto}</small>
            {linea.sale && <small class="fm-sale">{linea.sale}</small>}
          </span>
          {q.fijo && (
            <span class="fm-lock" aria-hidden="true">
              <Icon name="candado" size={12} />
            </span>
          )}
        </button>
      </li>
    );
  };

  const draggedHero = drag ? heroes.find((h) => h.id === drag.id) : undefined;
  return (
    <section class="fm" aria-label={t('peleas.formacion.titulo')}>
      <header class="fm-head">
        <h4 class="qs-sub">
          {t('peleas.formacion.titulo')} <small>{t('peleas.formacion.ayuda')}</small>
        </h4>
        <span class="fm-modo" role="group">
          <button
            type="button"
            class="btn btn-wood"
            aria-pressed={!mano}
            onClick={() => {
              if (!mano) return;
              audio.play('select');
              setAviso(null);
              onChange(undefined);
            }}
          >
            {t('peleas.formacion.de_serie')}
          </button>
          <button
            type="button"
            class="btn btn-wood"
            aria-pressed={mano}
            onClick={() => {
              if (mano) return;
              audio.play('select');
              onChange(guardada.current ?? { ...serie });
            }}
          >
            {t('peleas.formacion.personalizada')}
          </button>
        </span>
      </header>
      <div class={`fm-grid ${drag ? 'is-dragging' : ''}`}>
        {FILAS.map((fila) => {
          const ids = heroes.filter((h) => ahora[h.id] === fila);
          const libres = Math.max(0, POR_LINEA - ids.length);
          const aqui = drag?.over === fila && ahora[drag.id] !== fila;
          return (
            <div key={fila} class={`fm-col is-${fila} ${aqui ? 'is-over' : ''}`} data-fila={fila}>
              <span class="fm-col-head">
                <b>{t(`peleas.formacion.${fila}`)}</b>
                <small>{t(`peleas.formacion.${fila}_sub`)}</small>
              </span>
              <ul class="fm-list">
                {ids.map((h) => tarjeta(h, fila))}
                {Array.from({ length: libres }, (_, k) => (
                  <li key={`l${k}`} class={`fm-free ${aqui && k === 0 ? 'is-drop' : ''}`}>
                    {aqui && k === 0 ? t('peleas.formacion.suelta') : t('peleas.formacion.libre')}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
        <span class="fm-foes" aria-hidden="true">
          {t('peleas.formacion.enemigos')} ▸
        </span>
      </div>
      {aviso && (
        <p class={`fm-aviso ${aviso.mal ? 'is-bad' : ''}`} role="status">
          {aviso.titulo && <b>{aviso.titulo}</b>}
          <span>{aviso.texto}</span>
        </p>
      )}
      <p class="tiny fm-serie">{t('peleas.formacion.serie_texto')}</p>
      <p class="tiny fm-tope">{t('peleas.formacion.tope', { n: POR_LINEA })}</p>
      {drag && draggedHero && (
        <span
          class="fm-ghost"
          style={{ left: `${drag.x}px`, top: `${drag.y}px` }}
          aria-hidden="true"
        >
          <Portrait
            look={lookOf(draggedHero)}
            marks={marksOf(draggedHero)}
            frame={heroFrame(draggedHero)}
            scale={1}
            alive={false}
          />
          <b>{info.get(draggedHero.id)!.nombre}</b>
        </span>
      )}
    </section>
  );
}
