/**
 * El regalo del día para un amigo (`docs/palomar.md`, `core/regalo.ts`): en su hoja, elegirlo y mandarlo (una
 * ronda, un lote de materiales o una pieza del arcón); en la cesta, el que ha llegado, con su botón.
 */
import { useState } from 'preact/hooks';
import type { Regalo } from '../../puente/visitas';
import { materialIcon } from '../art/materials';
import { REGALO_LOTE, RONDA_JARRAS, RONDA_MORAL } from '../core/balance';
import { MATERIAL_LIST, matOf, matsText, type Material } from '../core/materials';
import type { GameState, Item } from '../core/model';
import { hayRegalo, piezaDe, piezasRegalo, regaloDe, vetoRegalo } from '../core/regalo';
import { RARITY_NAMES, itemEffect, itemName } from '../data/items';
import { amigos, type Amigo } from '../platform/amigos';
import { visitas, type Paquete } from '../platform/visitas';
import { t } from '../textos';
import { memo } from '../world/rooms/memo';
import { cosas } from '../world/rooms/palomar/aves';
import { Bloque } from './Bloque';
import { BufferImage } from './BufferImage';
import { nombreDe } from './Envios';
import { ItemImage, itemProps } from './ItemImage';
import { useVisitas } from './Visita';

const pieza = (r: Extract<Regalo, { k: 'pieza' }>): Item | null => {
  const base = piezaDe(r);
  return base && { ...base, id: '' };
};
const conCalidad = (it: Item) =>
  t('visitas.regalo.pieza', { pieza: itemName(it), calidad: RARITY_NAMES[it.rarity ?? 0] });

/** Qué es, en dos palabras: «10 de hierro». */
export function nombreRegalo(r: Regalo): string {
  if (r.k === 'ronda') return t('visitas.regalo.ronda');
  if (r.k === 'mat') return matsText({ [r.m]: r.n });
  const it = pieza(r);
  return it ? conCalidad(it) : t('visitas.regalo.no.raro');
}
/** Y qué hace. */
const queHace = (r: Regalo): string => {
  if (r.k === 'ronda') return t('visitas.regalo.ronda_que', { moral: RONDA_MORAL });
  const it = r.k === 'pieza' && pieza(r);
  return it ? itemEffect(it) : '';
};

function Dibujo({ r }: { r: Regalo }) {
  const it = r.k === 'pieza' && pieza(r);
  return (
    <i class="palomar-regalo">
      {r.k === 'mat' && (MATERIAL_LIST as readonly string[]).includes(r.m) ? (
        <BufferImage buf={materialIcon(r.m as Material)} scale={2} />
      ) : it ? (
        <ItemImage {...itemProps(it)} scale={2} />
      ) : (
        <BufferImage
          buf={memo(`palomar:${r.k === 'ronda' ? 'barril' : 'paquete'}`, () =>
            r.k === 'ronda' ? cosas().barril : cosas().paquete,
          )}
          scale={3}
        />
      )}
    </i>
  );
}

// ---------- Mandar ----------

const RONDA = 'ronda';

export function Regala({ game, amigo: a }: { game: GameState; amigo: Amigo }) {
  useVisitas();
  const [que, setQue] = useState(RONDA);
  const [seguro, setSeguro] = useState(false);
  const piezas = piezasRegalo(game);
  const item = piezas.find((it) => it.id === que);
  const lote = MATERIAL_LIST.find((m) => m === que);
  // (Si la pieza elegida ya no está en el arcón, vuelve a la ronda.)
  const r: Regalo = item
    ? regaloDe(item)!
    : lote
      ? { k: 'mat', m: lote, n: REGALO_LOTE[lote] }
      : { k: 'ronda' };
  const hoy = !visitas.tocaRegalo(a.id);
  const falta = hayRegalo(game, r)
    ? ''
    : lote
      ? t('visitas.regalo.sin_material', { hay: matOf(game, lote) })
      : t('visitas.regalo.sin_jarras', { hay: Math.floor(game.beer) });
  const why = amigos.conVisitas ? falta : t('visitas.hoja.sin_red');
  return (
    <Bloque icono="cofre" titulo={t('visitas.regalo.titulo')}>
      {hoy ? (
        <small>{t('visitas.regalo.hoy')}</small>
      ) : (
        <>
          <div class="palomar-lado">
            <Dibujo r={r} />
            <span class="palomar-que">
              <select
                value={item?.id ?? lote ?? RONDA}
                aria-label={t('visitas.regalo.elige')}
                onChange={(e) => {
                  setQue(e.currentTarget.value);
                  setSeguro(false);
                }}
              >
                <option value={RONDA}>{nombreRegalo({ k: 'ronda' })}</option>
                <optgroup label={t('visitas.regalo.materiales')}>
                  {MATERIAL_LIST.map((m) => (
                    <option key={m} value={m} disabled={matOf(game, m) < REGALO_LOTE[m]}>
                      {matsText({ [m]: REGALO_LOTE[m] })}
                    </option>
                  ))}
                </optgroup>
                {piezas.length > 0 && (
                  <optgroup label={t('visitas.regalo.equipo')}>
                    {piezas.map((it) => (
                      <option key={it.id} value={it.id}>
                        {conCalidad(it)}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </span>
            <button
              class="btn btn-wood"
              disabled={!!why || visitas.mandando}
              onBlur={() => setSeguro(false)}
              // (Una pieza no vuelve: se pregunta.)
              onClick={() => {
                if (item && !seguro) return setSeguro(true);
                setSeguro(false);
                visitas.regala({ a: a.id, r, ...(item ? { item: item.id } : {}) });
              }}
            >
              {t(seguro ? 'visitas.regalo.seguro' : 'visitas.regalo.boton')}
            </button>
          </div>
          <small>
            {why ||
              (r.k === 'mat'
                ? t('visitas.regalo.material_que', { hay: matOf(game, lote!) })
                : item
                  ? `${RARITY_NAMES[item.rarity ?? 0]} · ${itemEffect(item)}`
                  : t('visitas.regalo.jarras_que', { n: RONDA_JARRAS, moral: RONDA_MORAL }))}
          </small>
        </>
      )}
    </Bloque>
  );
}

// ---------- Recibir ----------

/** Uno que espera en la cesta: de quién es, qué es y abrirlo, o por qué aún no. */
export function Llegado({
  game,
  x,
  onAbre,
}: {
  game: GameState;
  x: Paquete;
  onAbre: (x: Paquete) => void;
}) {
  const veto = vetoRegalo(game, x.r);
  return (
    <section class="palomar-bloque is-aviso">
      <div class="palomar-lado">
        <Dibujo r={x.r} />
        <span class="palomar-que">
          <b>{t('visitas.regalo.de', { amigo: nombreDe(x) })}</b>
          <small>{nombreRegalo(x.r)}</small>
        </span>
        <button class="btn btn-gold" disabled={!!veto} onClick={() => onAbre(x)}>
          {t(x.r.k === 'ronda' ? 'visitas.regalo.sirve' : 'visitas.regalo.guarda')}
        </button>
      </div>
      {veto && veto !== 'raro' ? (
        <small class="palomar-aviso">{t(`visitas.regalo.no.${veto}`)}</small>
      ) : (
        queHace(x.r) && <small>{queHace(x.r)}</small>
      )}
    </section>
  );
}
