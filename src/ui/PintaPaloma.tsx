/**
 * Pintar la paloma (El Palomar, desde el nivel 2): por zonas y con los colores del juego, gratis y cuando se
 * quiera. Se guarda sola en la partida, y los amigos la ven así, con el escudo de la taberna.
 */
import { useMemo, useState } from 'preact/hooks';
import { customOf } from '../core/custom';
import type { Action } from '../core/game';
import type { GameState } from '../core/model';
import { TINTES, ZONAS, palomarDe, type Zona } from '../core/palomar';
import { Escudo } from '../duelo/Tablon';
import { amigos } from '../platform/amigos';
import { t } from '../textos';
import { LETRAS, TONOS, VUELO, palomaTira, pintada } from '../world/rooms/palomar/aves';
import { nidoDe, razaDe } from '../world/rooms/palomar/nidos';
import { Bloque } from './Bloque';
import { BufferImage } from './BufferImage';

const quien = (game: GameState) => ({ id: amigos.id ?? '', paloma: palomarDe(game).paloma });

/** En los nidos: la suya, y el botón de pintarla. */
export function MiPaloma({ game, onPinta }: { game: GameState; onPinta: () => void }) {
  const yo = quien(game);
  return (
    <Bloque icono="brocha" titulo={t('palomar.paloma.tuya')}>
      <div class="palomar-lado">
        <BufferImage buf={nidoDe(yo, true)} scale={2} />
        <small>{t(yo.paloma ? 'palomar.paloma.asi' : 'palomar.paloma.sin_pintar')}</small>
        <button class="btn btn-wood" onClick={onPinta}>
          {t('palomar.paloma.pinta')}
        </button>
      </div>
    </Bloque>
  );
}

export function PintaPaloma({ game, onAct }: { game: GameState; onAct: (a: Action) => void }) {
  const [zona, setZona] = useState<Zona>('cuerpo');
  const yo = quien(game);
  const c = customOf(game);
  // Sin pintar aún, se empieza por la que le ha tocado.
  const letras = yo.paloma ?? LETRAS[razaDe(yo.id)];
  const vuela = useMemo(() => {
    const { img, w, h } = palomaTira(pintada(letras));
    return img.crop(VUELO.sube * w, 0, w, h);
  }, [letras]);
  const pinta = (paloma: string) => onAct({ type: 'palomarPinta', paloma });
  const i = ZONAS.indexOf(zona);
  const azar = () =>
    pinta(ZONAS.map(() => TINTES[Math.floor(Math.random() * TINTES.length)]!).join(''));
  return (
    <>
      <div class="paloma-vista">
        <BufferImage
          buf={nidoDe({ id: yo.id, paloma: letras }, true)}
          scale={5}
          label={t('palomar.paloma.nido')}
        />
        <div>
          <BufferImage buf={vuela} scale={4} />
          <span>
            <Escudo escudo={[c.color, c.symbol]} />
            <b>{c.name}</b>
          </span>
        </div>
      </div>
      <p>{t('palomar.paloma.que')}</p>
      <div class="paloma-zonas" role="group" aria-label={t('palomar.paloma.zonas')}>
        {ZONAS.map((z, j) => (
          <button key={z} class="btn btn-wood" aria-pressed={z === zona} onClick={() => setZona(z)}>
            <i style={{ background: TONOS[letras[j] as keyof typeof TONOS][0] }} />
            {t(`palomar.paloma.zona.${z}`)}
          </button>
        ))}
      </div>
      <div class="paloma-tintes" role="group" aria-label={t(`palomar.paloma.zona.${zona}`)}>
        {TINTES.map((x) => (
          <button
            key={x}
            class={`tav-swatch ${letras[i] === x ? 'on' : ''}`}
            style={{ background: TONOS[x][0] }}
            aria-pressed={letras[i] === x}
            aria-label={t(`palomar.paloma.tinte.${x}`)}
            title={t(`palomar.paloma.tinte.${x}`)}
            onClick={() => pinta(letras.slice(0, i) + x + letras.slice(i + 1))}
          />
        ))}
      </div>
      <button class="btn btn-wood" onClick={azar}>
        {t('palomar.paloma.azar')}
      </button>
    </>
  );
}
