import { trophyIcon } from '../../art/items';
import { arconCap, arconExtra, shelfOf } from '../../core/arcon';
import { TROPHY_APPEAL, TROPHY_SLOTS } from '../../core/balance';
import { MatShelf } from '../mats';
import { enPared } from '../../core/salon';
import { trofeoJefe } from '../trofeoJefe';
import { BufferImage } from '../BufferImage';
import { help } from '../HoldHelp';
import { Tabs } from '../Tabs';
import { t, tx } from '../../textos';
import { placeName } from '../../data/places';
import { EstaNoche, PiezasArcon, Sell, type PiezasProps } from './PiezasArcon';
import { TesorosArcon } from './TesorosArcon';

export type ArconTab = 'equipo' | 'tesoros' | 'trofeos';

interface Props extends PiezasProps {
  tab: ArconTab;
  onTab: (t: ArconTab) => void;
  onSellTrophy: (id: string) => void;
}

/**
 * El arcón del gremio: los materiales en una línea, el equipo en rejilla (`PiezasArcon`), los tesoros
 * para vender (`TesorosArcon`) y los trofeos de la pared del salón. Cada pestaña dice cuánto cabe.
 */
export function ArconPanel({ game, tab, onTab, onSell, onSellTrophy, ...piezas }: Props) {
  const treasures = game.inventory.filter((i) => shelfOf(i) === 'tesoro');
  const n = { equipo: game.inventory.length - treasures.length, tesoro: treasures.length };
  const cap = {
    equipo: arconCap(game.building, 'equipo'),
    tesoro: arconCap(game.building, 'tesoro'),
  };

  return (
    <>
      <MatShelf game={game} plegado />
      <Tabs
        label={t('paneles.arcon.arcon')}
        value={tab}
        onChange={onTab}
        tabs={[
          {
            id: 'equipo',
            label: t('paneles.arcon.piezas'),
            icon: 'espadas',
            tope: { n: n.equipo, de: cap.equipo },
            help: t('paneles.room.estante.equipo_ayuda'),
          },
          {
            id: 'tesoros',
            label: t('paneles.arcon.tesoros'),
            icon: 'cofre',
            tope: { n: n.tesoro, de: cap.tesoro },
            help: t('paneles.room.estante.tesoros_ayuda'),
          },
          {
            id: 'trofeos',
            label: t('paneles.arcon.trofeos'),
            icon: 'trofeo',
            tope: { n: game.trophies.length },
            help: t('paneles.arcon.caben_en_la_pared', {
              trophy_slots: TROPHY_SLOTS,
              trophy_appeal: TROPHY_APPEAL,
            }),
          },
        ]}
      />

      {tab === 'equipo' && <PiezasArcon game={game} cap={cap.equipo} onSell={onSell} {...piezas} />}

      {tab === 'tesoros' && (
        <>
          <EstaNoche
            items={arconExtra(game).filter((it) => shelfOf(it) === 'tesoro')}
            n={n.tesoro}
            cap={cap.tesoro}
          />
          <TesorosArcon items={treasures} onSell={onSell} />
        </>
      )}

      {tab === 'trofeos' && (
        <>
          {!game.trophies.length && (
            <p class="panel-note">{t('paneles.arcon.un_exito_brillante_en')}</p>
          )}
          <div class="rows">
            {[...game.trophies.filter((x) => x.jefe), ...enPared(game)].map((trophy) => (
              <article key={trophy.id} class="row">
                {trophy.jefe ? (
                  <BufferImage buf={trofeoJefe(trophy.jefe.boss, trophy.jefe.vez)} scale={2} />
                ) : (
                  <BufferImage buf={trophyIcon(trophy.icon)} scale={2} />
                )}
                <span
                  class="row-info"
                  {...help(
                    trophy.temporada
                      ? tx(trophy.desc)
                      : t('paneles.arcon.lo_trajeron_de_el', {
                          desc: tx(trophy.desc),
                          quien: tx(trophy.who),
                          lugar: placeName(trophy.place),
                          dia: trophy.day,
                        }),
                  )}
                >
                  <b>{tx(trophy.name)}</b>
                  <span class="row-sub">
                    {trophy.jefe
                      ? t('paneles.arcon.trofeo_de_jefe')
                      : enPared(game).indexOf(trophy) < TROPHY_SLOTS
                        ? t('paneles.arcon.en_la_pared_del')
                        : t('paneles.arcon.guardado_no_queda_pared')}
                  </span>
                </span>
                {!trophy.jefe && (
                  <Sell
                    name={tx(trophy.name)}
                    value={trophy.value}
                    onSell={() => onSellTrophy(trophy.id)}
                  />
                )}
              </article>
            ))}
          </div>
        </>
      )}
    </>
  );
}
