import { useMemo } from 'preact/hooks';
import type { GameState, Quest } from '../core/model';
import { guardianDe } from '../data/rivales';
import { caraDe, guardianCara } from './jefeVisor';
import { jefeMsg, visitable, type Guarida } from '../core/guaridas';
import { bossCara } from '../art/bossCalco';
import type { BossKind } from '../data/bosses';
import { ganaA, type TipoArma } from '../core/armas';
import { bichoOf, foeOf } from '../core/journey';
import { PLACE_INFO } from '../data/places';
import { t, tx } from '../textos';
import { stripFoes } from '../world/tripStrip';
import { TipoIcon, tipoNombre } from './armaVista';
import { BufferImage } from './BufferImage';

/**
 * El emblema de una guarida: la cara de su jefe. Si está, en oro y latiendo, con un «!»; si descansa,
 * en gris y con los días que le faltan; si ya va alguien, sin aviso.
 */
export function Emblema({ game, g, scale = 1 }: { game: GameState; g: Guarida; scale?: number }) {
  const lista = visitable(game, g.id);
  return (
    <span class={`emblema ${lista ? 'is-lista' : g.faltan ? 'is-duerme' : ''}`} aria-hidden="true">
      <BufferImage buf={bossCara(g.boss)} scale={scale} />
      {lista ? <b>!</b> : g.faltan ? <b>{g.faltan}</b> : null}
    </span>
  );
}

/**
 * El jefe del final de una historia: su cara, o un «?» si aún no os habéis enfrentado, y por qué
 * paso se va («2/3»), para que nadie crea que ya toca pelear con él.
 */
export function RetratoJefe({
  boss,
  visto,
  paso,
}: {
  boss: BossKind;
  visto: boolean;
  /** «2/3»: este encargo y el del jefe. */
  paso: string;
}) {
  return (
    <span class={`emblema ${visto ? 'is-lista' : 'is-oculto'}`} aria-hidden="true">
      {visto ? <BufferImage buf={bossCara(boss)} scale={2} /> : '?'}
      <b>{paso}</b>
    </span>
  );
}

/** El enemigo de un gran encargo: la cara del jefe o el guardián entero, quieto. */
export function CaraRival({ q, boss }: { q: Quest; boss: BossKind }) {
  const g = guardianDe(q.grande?.guardian ?? '');
  return (
    <span class="emblema is-lista" aria-hidden="true">
      <BufferImage buf={g ? guardianCara(g.heading, g.n) : bossCara(boss)} scale={2} />
    </span>
  );
}

/** El enemigo de un encargo corriente, con el dibujo con el que sale en la pelea. */
export function CaraEnemigo({ q }: { q: Quest }) {
  const buf = useMemo(() => {
    const bicho = bichoOf(q);
    const terrain = PLACE_INFO[q.place]?.terrain;
    return caraDe(stripFoes({ seed: q.id, foe: foeOf(q), bicho, cuantos: 1, terrain })[0]!);
  }, [q.id]);
  return (
    <span class="emblema is-lista" aria-hidden="true">
      <BufferImage buf={buf} scale={2} />
    </span>
  );
}

/** El tipo de un enemigo y qué armas le van mejor. */
export const TipoEnemigo = ({ tipo }: { tipo: TipoArma }) => (
  <span class="row-sub tipo-enemigo">
    <span>
      <TipoIcon tipo={tipo} size={14} /> {tipoNombre(tipo)}
    </span>
    <span>
      <TipoIcon tipo={ganaA(tipo)} size={14} />{' '}
      {t('paneles.questsheet.van_mejor', { tipo: ganaA(tipo) })}
    </span>
  </span>
);

export const guaridaNombre = (g: Guarida) =>
  t('paneles.map.guarida', { jefe: tx(jefeMsg(g, 'corto')) });

/** Si está, si descansa o si ya va alguien. */
export function guaridaEstado(game: GameState, g: Guarida): string {
  if (g.faltan > 0)
    return t('paneles.map.guarida_descansa', { hace: g.hace ?? 0, faltan: g.faltan });
  return t(visitable(game, g.id) ? 'paneles.map.guarida_vuelto' : 'paneles.map.guarida_en_camino');
}

/** Lo de la guarida en la ficha de su lugar. */
export function GuaridaFicha({
  game,
  g,
  onVisita,
}: {
  game: GameState;
  g: Guarida;
  onVisita: (id: string) => void;
}) {
  const lista = visitable(game, g.id);
  return (
    <div class="mc-guarida">
      <Emblema game={game} g={g} scale={2} />
      <span>
        <b>{guaridaNombre(g)}</b>
        <span class="row-sub">{guaridaEstado(game, g)}</span>
      </span>
      {lista && (
        <button class="btn btn-gold" onClick={() => onVisita(g.id)}>
          {t('paneles.map.guarida_visita')}
        </button>
      )}
    </div>
  );
}
