/**
 * La ficha de un arma en «Templar» (Beta; maqueta aprobada por el usuario, 25 dic): lo que gana si
 * se mejora o, en su tope, si sube de calidad (con otra igual o sin ella), y lo que da si sobra.
 * Las cuentas, en `core/templado.ts`.
 */
import type { ComponentChildren } from 'preact';
import {
  canSubir,
  canTemper,
  canUndo,
  clockHours,
  ensena,
  temperCost,
  undoChance,
} from '../../core/crafting';
import type { Action } from '../../core/game';
import { priceOf } from '../../core/gear';
import { MAT_SELL } from '../../core/balance';
import { MATERIALS, MATERIAL_LIST, matsMsg, noCaben, type Mats } from '../../core/materials';
import type { GameState, Hero, Item, Room } from '../../core/model';
import { TOPE_LEYENDA, devuelveDe, repetidasDe, subidaDe, topeDe } from '../../core/templado';
import { itemName } from '../../data/items';
import { t, tx } from '../../textos';
import { ItemImage, itemProps } from '../ItemImage';
import { CifraIcono } from '../PiezaCifras';
import { Why, apagado } from '../Why';
import { DespiertaLinea, piezaGana } from '../fichaCombate';
import { Icon } from '../icons';
import { Portrait } from '../Portrait';
import { heroFrame, lookOf } from '../view';
import { MatCost, MatIcon } from '../mats';

/** «Común», «Buena»… (de un arma). */
export const calidadArma = (r = 0) => t('talleres.templar.calidad', { r: String(r) });

const horas = (h: number) =>
  t('paneles.workshopinfo.unas_h', { n: Math.max(1, Math.round(clockHours(h))) });

/** Lo que se saca de desmontar: cada material con su nombre y, si no cabe, el aviso. */
function Da({ game, mats }: { game: GameState; mats: Mats }) {
  const fuera = noCaben(game, mats);
  const n = Object.values(fuera).reduce((a, x) => a + x, 0);
  return (
    <>
      <span class="templar-da">
        {MATERIAL_LIST.filter((m) => mats[m]).map((m) => (
          <span key={m}>
            <MatIcon m={m} size={14} /> {mats[m]} {MATERIALS[m].name.toLowerCase()}
          </span>
        ))}
      </span>
      {n > 0 && (
        <small class="room-bad">
          {t('talleres.templar.no_cabe', { mats: matsMsg(fuera), oro: n * MAT_SELL })}
        </small>
      )}
    </>
  );
}

const Gana = ({ de, a }: { de: Item; a: Item }) => (
  <span class="templar-gana">
    {piezaGana(de, a).map((x) => (
      <span key={x.k}>
        <CifraIcono k={x.k} size={16} /> <b>{x.texto}</b>
      </span>
    ))}
  </span>
);

/** De quién es la pieza que se va a mejorar: su retrato y que le volverá. */
export const DeQuien = ({ h }: { h: Hero }) => (
  <span class="templar-dueno">
    <Portrait look={lookOf(h)} scale={1} alive={false} frame={heroFrame(h)} />
    <span class="row-sub">{t('talleres.templar.puesta', { heroe: h.name })}</span>
  </span>
);

function Parte({ titulo, children }: { titulo: string; children: ComponentChildren }) {
  return (
    <section class="templar-parte">
      <h5>{titulo}</h5>
      {children}
    </section>
  );
}

export function TemplarArma({
  game,
  room,
  it,
  dueno,
  onAct,
  onHecho,
}: {
  game: GameState;
  room: Room;
  it: Item;
  /** Quien la lleva puesta (si no está en el arcón): se le quita mientras dura y le vuelve. */
  dueno?: Hero;
  onAct?: (a: Action) => void;
  /** Ya se ha encargado (o vendido): deja de estar elegida. */
  onHecho: () => void;
}) {
  const plus = it.plus ?? 0;
  const tope = it.rarity === 4 && plus >= topeDe(it) ? TOPE_LEYENDA : topeDe(it);
  const mejora = temperCost(it);
  const sube = subidaDe(it);
  const otra = repetidasDe(it, game.inventory)[0];
  const calidad = calidadArma(it.rarity);
  const nombre = itemName(it);
  const suyo = dueno ? { heroId: dueno.id } : {};
  const haz = (a: Action) => {
    onAct?.(a);
    onHecho();
  };
  const estado = mejora
    ? tope === 1
      ? t('talleres.templar.lleva_una', { calidad })
      : t('talleres.templar.lleva', { calidad, n: plus, tope })
    : !sube
      ? t('talleres.templar.al_maximo', { calidad })
      : sube.sin
        ? t('talleres.templar.en_tope', { calidad, a: calidadArma(sube.queda.rarity) })
        : t(otra ? 'talleres.templar.tienes_igual' : 'talleres.templar.falta_igual', {
            calidad,
            n: TOPE_LEYENDA,
          });

  /** El botón de subir, con la repetida o sin ella, y por qué no se puede. */
  const subir = (con?: Item) => {
    const coste = con ? sube!.con : sube!.sin!;
    const why = canSubir(game, room.id, it.id, con?.id, dueno?.id);
    return (
      <>
        <button
          class="btn btn-gold"
          {...apagado(why)}
          aria-label={t(con ? 'talleres.templar.fundir_oro' : 'talleres.templar.subir_oro', {
            objeto: nombre,
            oro: coste.gold,
          })}
          onClick={() =>
            haz({
              type: 'subir',
              room: room.id,
              itemId: it.id,
              ...suyo,
              ...(con ? { con: con.id } : {}),
            })
          }
        >
          {t(con ? 'talleres.templar.fundir' : 'talleres.templar.subir')}{' '}
          <Icon name="coin" size={10} /> {coste.gold}
        </button>
        <Why why={why} />
      </>
    );
  };
  const gastada = (x: Item) => (
    <span class="templar-gastada">
      <ItemImage {...itemProps(x)} scale={2} />
      <small>
        {t('talleres.templar.se_gasta', { calidad: calidadArma(x.rarity), plus: x.plus ?? 0 })}
      </small>
    </span>
  );
  const desmontar = (x: Item) => (
    <button
      class="btn btn-wood"
      {...apagado(canUndo(game, room.id, x.id))}
      onClick={() => haz({ type: 'undoItem', room: room.id, itemId: x.id })}
    >
      {t('paneles.workshopinfo.desmontar')}
    </button>
  );
  const fundeLeyenda = sube && !sube.sin && otra;

  return (
    <article class="templar" aria-label={nombre}>
      <header>
        <span class="row-sub">{estado}</span>
        <span
          class="templar-rombos"
          role="img"
          aria-label={t('talleres.templar.rombos', { n: plus, tope })}
        >
          {Array.from({ length: Math.max(tope, plus) }, (_, i) => (
            <i key={i} class={i < plus ? 'on' : ''} />
          ))}
        </span>
      </header>
      {dueno && (mejora || sube) && <DeQuien h={dueno} />}

      {mejora && (
        <Parte titulo={t('talleres.templar.mejorar_a', { n: mejora.to })}>
          <div class="templar-fila">
            <Gana de={it} a={{ ...it, plus: mejora.to }} />
            <span class="row-sub">{horas(mejora.hours)}</span>
          </div>
          <div class="templar-fila">
            <MatCost game={game} mats={mejora.mats} />
            {onAct && (
              <button
                class="btn btn-gold"
                {...apagado(canTemper(game, room.id, it.id, dueno?.id))}
                aria-label={t('paneles.workshopinfo.mejorar_a_por_monedas', {
                  item_name: nombre,
                  to: mejora.to,
                  oro: mejora.gold,
                })}
                onClick={() => haz({ type: 'temper', room: room.id, itemId: it.id, ...suyo })}
              >
                {t('paneles.workshopinfo.mejorar')} <Icon name="coin" size={10} /> {mejora.gold}
              </button>
            )}
          </div>
          {onAct && <Why why={canTemper(game, room.id, it.id, dueno?.id)} />}
        </Parte>
      )}

      {sube?.sin && (
        <Parte titulo={t('talleres.templar.subir_a', { calidad: calidadArma(sube.queda.rarity) })}>
          <div class="templar-fila">
            <Gana de={it} a={sube.queda} />
            <span class="row-sub">
              {[plus < topeDe(sube.queda) && t('talleres.templar.cabe_otra'), horas(sube.con.hours)]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </div>
          <div class="templar-dos">
            <div>
              <span class="row-sub">{t('talleres.templar.con_otra')}</span>
              {otra ? (
                <>
                  {gastada(otra)}
                  <MatCost game={game} mats={sube.con.mats} />
                  {onAct && subir(otra)}
                </>
              ) : (
                <>
                  <MatCost game={game} mats={sube.con.mats} />
                  <small>{t('talleres.templar.no_hay_otra')}</small>
                </>
              )}
            </div>
            <div>
              <span class="row-sub">{t('talleres.templar.sin_otra')}</span>
              <MatCost game={game} mats={sube.sin.mats} />
              {onAct && subir()}
            </div>
          </div>
        </Parte>
      )}

      {fundeLeyenda && (
        <>
          <Parte titulo={t('talleres.templar.fundir_leyenda', { n: TOPE_LEYENDA })}>
            <div class="templar-fila">
              <Gana de={it} a={sube.queda} />
              <span class="row-sub">
                {t('talleres.templar.solo_leyendas', { n: TOPE_LEYENDA })} · {horas(sube.con.hours)}
              </span>
            </div>
            <DespiertaLinea it={it} />
            {gastada(otra)}
            <MatCost game={game} mats={sube.con.mats} />
            {onAct && subir(otra)}
          </Parte>
          <Parte titulo={t('talleres.templar.o_desmontar')}>
            <div class="templar-fila">
              <Da game={game} mats={devuelveDe(otra)} />
              {onAct && desmontar(otra)}
            </div>
          </Parte>
        </>
      )}

      {!fundeLeyenda && !dueno && (
        <Parte titulo={t('talleres.templar.sobra')}>
          <div class="templar-dos">
            <div>
              <span class="row-sub">{t('talleres.templar.da')}</span>
              <Da game={game} mats={devuelveDe(it)} />
              {ensena(game, it) && (
                <small>
                  {t('talleres.templar.receta', {
                    pct: `${Math.round(undoChance(game, room.id) * 100)} %`,
                  })}
                </small>
              )}
              {onAct && desmontar(it)}
            </div>
            <div>
              <span class="row-sub">{t('talleres.templar.vender_da')}</span>
              <span class="templar-da">
                <span>
                  <Icon name="coin" size={12} /> {priceOf(it)}
                </span>
              </span>
              {onAct && (
                <button
                  class="btn btn-wood"
                  aria-label={t('paneles.arcon.vender_por_monedas', {
                    nombre: tx(it.name),
                    valor: priceOf(it),
                  })}
                  onClick={() => haz({ type: 'sell', itemId: it.id })}
                >
                  {t('talleres.templar.vender')}
                </button>
              )}
            </div>
          </div>
        </Parte>
      )}
    </article>
  );
}
