/**
 * Al elegir un arma en la ventana de equipar (Armas, solo con Beta): su tipo, desde dónde pega y su
 * golpe en segundos de verdad, frente a lo de ahora; las habilidades que lleva y mejoran con ella, y
 * si tiene que soltar el escudo.
 */
import { ARMAS, VA_CON, type VaCon } from '../core/armas';
import { RESPUESTAS } from '../core/clases';
import { sueltaEscudo } from '../core/equipar';
import { maestriaDe } from '../core/maestrias';
import { enMaestria } from './HeroHabilidades';
import { nombreNodo } from './nodos';
import { fichaVisible } from '../core/fichaVista';
import type { GameState, Hero, Item } from '../core/model';
import { itemName } from '../data/items';
import { list, t } from '../textos';
import { TipoIcon, tipoNombre } from './armaVista';
import { cifraNum, ctxOf } from './fichaCombate';
import { Icon } from './icons';

const nombreHab = (id: string) =>
  t(id in RESPUESTAS ? `peleas.respuestas.${id}.nombre` : `peleas.habilidades.${id}.nombre`);

export function ArmaCompara({ game, hero: h, it }: { game: GameState; hero: Hero; it: Item }) {
  const ctx = ctxOf(game);
  const a = fichaVisible(h, h.worn, ctx);
  const b = fichaVisible(h, { ...h.worn, arma: it }, ctx);
  const cada = (f: typeof a) =>
    t('ficha.arma.cada', { n: cifraNum('atk', f, h), s: cifraNum('every', f, h) });
  const linea = (f: typeof a) =>
    t(ARMAS[f.arma].lejos ? 'ficha.arma.linea_lejos' : 'ficha.arma.linea_cerca');
  const tipo = (f: typeof a) => (f.tipo ? tipoNombre(f.tipo) : t('ficha.arma.sin'));
  const filas = [
    { k: 'tipo', antes: tipo(a), ahora: tipo(b) },
    { k: 'pelea', antes: linea(a), ahora: linea(b) },
    { k: 'golpe', antes: cada(a), ahora: cada(b) },
  ];
  const suelta = sueltaEscudo(h, it);
  const mae = maestriaDe(h, it, game.arbol);
  return (
    <>
      <span class="arma-datos">
        {filas.map((x) => (
          <span key={x.k}>
            {t(`ficha.arma.${x.k}`)}
            <b>
              {x.k === 'tipo' && b.tipo && <TipoIcon tipo={b.tipo} size={12} />} {x.ahora}
            </b>
            {x.antes !== x.ahora && <small>{t('ficha.arma.antes', { v: x.antes })}</small>}
          </span>
        ))}
      </span>
      {b.conArma.length > 0 && (
        <span class="arma-va">
          <Icon name="star" size={10} />{' '}
          {t('ficha.arma.le_va', {
            habs: list(
              b.conArma.map((id) =>
                t('ficha.arma.va', { hab: nombreHab(id), da: (VA_CON[id] as VaCon).da }),
              ),
            ),
          })}
        </span>
      )}
      {mae.suya ? (
        enMaestria(mae) && (
          <span class="arma-va">
            <Icon name="star" size={10} />{' '}
            {t('ficha.arma.maestria', { nombre: nombreNodo(enMaestria(mae)!) })}
          </span>
        )
      ) : h.kit?.rama ? (
        <span class="arma-suelta">
          {t('ficha.arma.sin_maestria', {
            arma: t(`peleas.armas.nombre.${b.arma}`),
            rama: t(`peleas.ramas.${h.kit.rama}.nombre`),
          })}
        </span>
      ) : null}
      {suelta && (
        <span class="arma-suelta">{t('ficha.arma.suelta', { escudo: itemName(suelta) })}</span>
      )}
    </>
  );
}
