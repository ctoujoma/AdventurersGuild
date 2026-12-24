/**
 * «Crear» en un taller (Beta; maqueta B elegida por el usuario, 24 dic): una fila por cada tipo de
 * pieza con sus modelos (en las armas, los hilos) y, al tocar uno, su ficha justo debajo: cómo
 * puede salir, lo que pide y «Crear». Los que no se saben salen en gris y dicen cómo se aprenden.
 */
import { useState } from 'preact/hooks';
import {
  QUALITY_NAME,
  canCraft,
  clockHours,
  crafted,
  knownRecipes,
  qualityOdds,
  recipesFor,
  type Quality,
} from '../../core/crafting';
import type { Action } from '../../core/game';
import type { GameState, Item, ItemIcon, Room } from '../../core/model';
import { ARMAS_REALES, HILOS, type ArmaReal } from '../../data/hilos';
import { RECIPES, type RecipeId } from '../../data/recipes';
import { tierOf } from '../../art/tiers';
import { t, tx } from '../../textos';
import { ItemTile, ItemTip, useCierraTip } from '../ItemGrid';
import { LeyendaEquipo, PiezaCifras } from '../PiezaCifras';
import { Icon } from '../icons';
import { MatCost } from '../mats';
import { Why, apagado } from '../Why';
import { ArmaTipo, armaNombre, clasesDe } from '../armaVista';

type Familia = 'armas' | 'cuerpo' | 'otros';
const CUERPO: readonly ItemIcon[] = ['coraza', 'escudo', 'capa'];
const CALIDADES: readonly Quality[] = ['comun', 'bueno', 'raro'];

const pct = (p: number) => `${Math.round(p * 100)} %`;
const pieza = (id: RecipeId, q: Quality): Item => ({ ...crafted(RECIPES[id], q), id });
const familiaDe = (id: RecipeId): Familia => {
  const rc = RECIPES[id];
  return rc.hilo ? 'armas' : CUERPO.includes(rc.icon) ? 'cuerpo' : 'otros';
};

/** Las filas de una familia: cada arma o cada dibujo, con sus recetas en orden. */
function filas(ids: readonly RecipeId[]): { nombre: string; ids: RecipeId[] }[] {
  const por = new Map<string, RecipeId[]>();
  for (const id of ids) {
    const { hilo, icon } = RECIPES[id];
    const k = hilo ? HILOS[hilo].arma : icon;
    por.set(k, [...(por.get(k) ?? []), id]);
  }
  return [...por].map(([k, xs]) => ({
    nombre: ARMAS_REALES.includes(k as ArmaReal)
      ? armaNombre(k as ArmaReal)
      : t(`talleres.tipo.${k}`),
    ids: xs,
  }));
}

export function TallerCrear({
  game,
  room,
  onAct,
}: {
  game: GameState;
  room: Room;
  onAct?: (a: Action) => void;
}) {
  const known = knownRecipes(game);
  const all = recipesFor(room.type);
  const familias = (['armas', 'cuerpo', 'otros'] as const).filter((f) =>
    all.some((id) => familiaDe(id) === f),
  );
  const [fam, setFam] = useState<Familia>(familias[0] ?? 'armas');
  const [sel, setSel] = useState<RecipeId | null>(null);
  const [tip, setTip] = useState<{ it: Item; at: DOMRect } | null>(null);
  useCierraTip(tip, () => setTip(null));
  return (
    <div class="crear">
      <div class="crear-top">
        {familias.length > 1 && (
          <div class="crear-fam" role="group" aria-label={t('talleres.familia.cual')}>
            {familias.map((f) => (
              <button
                key={f}
                type="button"
                class="crear-chip"
                aria-pressed={fam === f}
                onClick={() => {
                  setFam(f);
                  setSel(null);
                }}
              >
                {t(`talleres.familia.${f}`)}
              </button>
            ))}
          </div>
        )}
        <LeyendaEquipo />
      </div>
      {filas(all.filter((id) => familiaDe(id) === fam)).map((fila) => (
        <section key={fila.nombre} class="crear-fila">
          <h5>{fila.nombre}</h5>
          <div class="crear-hilos">
            {fila.ids.map((id) => {
              const sabe = known.includes(id);
              const it = pieza(id, 'comun');
              return (
                <div key={id} class={`crear-uno ${sabe ? '' : 'is-lock'}`}>
                  <ItemTile
                    e={{ it, key: id }}
                    selected={sel === id}
                    onPick={() => setSel(sel === id ? null : id)}
                    onTip={(el) => setTip(el ? { it, at: el.getBoundingClientRect() } : null)}
                  />
                  <span class="crear-nombre">{tx(it.name)}</span>
                  {sabe ? (
                    <span class="crear-oro">
                      <Icon name="coin" size={10} /> {RECIPES[id].gold}
                    </span>
                  ) : (
                    <span class="crear-oro is-lock">
                      <Icon name="pergamino" size={11} /> {t('talleres.por_aprender')}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          {sel && fila.ids.includes(sel) && (
            <Ficha
              key={sel}
              game={game}
              room={room}
              id={sel}
              sabe={known.includes(sel)}
              onAct={onAct}
            />
          )}
        </section>
      ))}
      {tip && <ItemTip e={{ it: tip.it }} at={tip.at} />}
    </div>
  );
}

/** Lo de una receta: qué es, cómo puede salir, lo que pide y el botón. */
function Ficha({
  game,
  room,
  id,
  sabe,
  onAct,
}: {
  game: GameState;
  room: Room;
  id: RecipeId;
  sabe: boolean;
  onAct?: (a: Action) => void;
}) {
  const rc = RECIPES[id];
  const odds = qualityOdds(game, room.id);
  const why = sabe ? canCraft(game, room.id, id) : null;
  const arma = rc.hilo && HILOS[rc.hilo].arma;
  const nombre = tx(rc.common.name);
  const h = clockHours(rc.hours);
  return (
    <article class="crear-ficha" aria-label={nombre}>
      <b>{nombre}</b>
      <span class="row-sub">{tx(rc.common.desc)}</span>
      {arma && (
        <span class="row-sub">
          <ArmaTipo arma={arma} /> · {t('talleres.la_usan', { quien: clasesDe(arma) })}
        </span>
      )}
      <div class="crear-calidades">
        {CALIDADES.map((q) => {
          const it = pieza(id, q);
          return (
            <span key={q} class={`crear-cal tier-${tierOf(it.rarity)}`}>
              <em>{QUALITY_NAME[q]}</em>
              {sabe && <b>{pct(odds[q])}</b>}
              <PiezaCifras it={it} size={14} />
            </span>
          );
        })}
      </div>
      {sabe ? (
        <div class="crear-pie">
          <span class="row-info">
            <MatCost game={game} mats={rc.mats} />
            <span class="row-sub">
              {h < 1
                ? t('paneles.workshopinfo.menos_de_1_h')
                : t('paneles.workshopinfo.unas_h', { n: Math.round(h) })}
            </span>
          </span>
          {onAct && (
            <button
              class="btn btn-gold"
              {...apagado(why)}
              aria-label={t('paneles.workshopinfo.crear_por_monedas', { nombre, oro: rc.gold })}
              onClick={() => onAct({ type: 'craft', room: room.id, recipe: id })}
            >
              {t('paneles.workshopinfo.crear_2')} <Icon name="coin" size={10} /> {rc.gold}
            </button>
          )}
        </div>
      ) : (
        <span class="crear-aprende">
          <Icon name="pergamino" size={12} />
          <span class="row-sub">{t('talleres.como_se_aprende')}</span>
        </span>
      )}
      <Why why={onAct && why} />
    </article>
  );
}
