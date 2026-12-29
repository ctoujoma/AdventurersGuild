/**
 * Las armas en la interfaz («Armas» en `docs/combate-rumbo.md`; solo con Beta): su dibujo (los que
 * faltan, provisionales con el que llevan en la mano en la pelea), el icono de su tipo, el nombre
 * de la de serie y la marca de quien va sin arma.
 */
import type { PixelBuffer } from '../art/pixel';
import { PixelBuffer as Buf } from '../art/pixel';
import {
  ARMAS,
  ARMAS_DE,
  armaDe,
  armaDeObjeto,
  serieDe,
  type ArmaId,
  type ConArma,
  type TipoArma,
} from '../core/armas';
import type { ClassId } from '../core/party';
import { CLASS_NAMES } from '../data/labels';
import { sinArma } from '../core/equipar';
import type { Gear } from '../core/gear';
import { hashString } from '../core/rng';
import type { Item } from '../core/model';
import { itemName } from '../data/items';
import { ARMA_MANO } from '../world/armaMano';
import { WEAPONS } from '../world/weapons';
import { list, t, tl } from '../textos';
import { BufferImage } from './BufferImage';
import { PixIcon } from './PixIcon';

type Quien = ConArma & { worn?: Gear };

const LADO = 18;
const bufs = new Map<ArmaId, PixelBuffer>();
/** El arma en un cuadro de 18 × 18 (provisional, hasta que estén los iconos de cada una). */
export function armaBuf(a: ArmaId): PixelBuffer {
  let b = bufs.get(a);
  if (!b) {
    b = new Buf(LADO, LADO);
    const id = ARMA_MANO[a];
    if (id) {
      const { img } = WEAPONS[id];
      b.blit(img, (LADO - img.w) >> 1, (LADO - img.h) >> 1);
    }
    bufs.set(a, b);
  }
  return b;
}

export const ArmaDibujo = ({ arma, scale = 2 }: { arma: ArmaId; scale?: number }) =>
  arma === 'punos' ? (
    <PixIcon id="sin_arma" color="#ffffff" size={LADO * scale * 0.7} />
  ) : (
    <BufferImage buf={armaBuf(arma)} scale={scale} />
  );

/** El color de cada tipo sobre fondo oscuro (sobre pergamino, los de `.tipo-*` en los estilos). */
export const TIPO_HEX: Readonly<Record<TipoArma, string>> = {
  pesada: '#f77622',
  ligera: '#63c74d',
  magica: '#c77dff',
};

export const tipoNombre = (x: TipoArma) => t(`peleas.armas.tipo.${x}`);

/** El icono del tipo de un arma (o de un enemigo), con su nombre para quien no lo ve. */
export const TipoIcon = ({ tipo, size = 14 }: { tipo: TipoArma; size?: number }) => (
  <span class="tipo-ic" role="img" aria-label={tipoNombre(tipo)} title={tipoNombre(tipo)}>
    <PixIcon id={`tipo_${tipo}`} color={TIPO_HEX[tipo]} size={size} />
  </span>
);

/** El nombre de la de serie de un héroe: sale de su id, siempre el mismo («Espada mellada»). */
export function nombreSerie(h: ConArma): string {
  const a = serieDe(h);
  const xs = tl(`objetos.armas_serie.${a}`);
  return xs[hashString(`nombre-arma-${h.id ?? ''}`) % xs.length] ?? t(`peleas.armas.nombre.${a}`);
}

/** Lo que lleva en la mano: con qué pega, su nombre y si es la de serie. */
export function armaVista(h: Quien, worn: Gear | undefined = h.worn) {
  const { arma, puesta } = armaDe(h, worn?.arma);
  const def = ARMAS[arma];
  return {
    arma,
    def,
    item: puesta ? worn!.arma! : (undefined as Item | undefined),
    serie: !puesta && arma !== 'punos',
    nombre: puesta
      ? itemName(worn!.arma!)
      : arma === 'punos'
        ? t('ficha.arma.sin')
        : nombreSerie(h),
  };
}

/** «Cuerpo a cuerpo · dos manos · de serie». */
export function armaRasgos(a: ArmaId, serie = false): string {
  const d = ARMAS[a];
  return [
    t(d.lejos ? 'ficha.arma.lejos' : 'ficha.arma.cerca'),
    ...(d.dos ? [t('ficha.arma.dos')] : []),
    ...(serie ? [t('ficha.arma.serie')] : []),
  ].join(' · ');
}

export const armaNombre = (a: ArmaId | 'escudo') => t(`peleas.armas.nombre.${a}`);
export const armasLista = (xs: readonly (ArmaId | 'escudo')[]) => list(xs.map(armaNombre));

/** La marca de quien va sin arma, en la esquina del retrato (listas, grupos y ficha). */
export const SinArma = ({ hero }: { hero: Quien }) =>
  sinArma(hero) ? (
    <span
      class="sin-arma"
      role="img"
      aria-label={t('ficha.arma.aviso')}
      title={t('ficha.arma.aviso')}
    >
      <PixIcon id="sin_arma" color="#ffffff" size={12} />
    </span>
  ) : null;

/** Las clases que llevan un arma: «guerrero y pícaro». */
export const clasesDe = (a: ArmaId): string =>
  list(
    (Object.keys(ARMAS_DE) as ClassId[])
      .filter((c) => ARMAS_DE[c].includes(a))
      .map((c) => CLASS_NAMES[c].m.toLowerCase()),
  );

/** El tipo (con su icono) y los rasgos de un arma, en una línea: «Pesada · cuerpo a cuerpo». */
export const ArmaTipo = ({ arma, serie }: { arma: ArmaId; serie?: boolean }) => {
  const { tipo } = ARMAS[arma];
  return (
    <span class="arma-tipo">
      {tipo && (
        <b class={`tipo-${tipo}`}>
          <TipoIcon tipo={tipo} size={12} /> {tipoNombre(tipo)}
        </b>
      )}
      <span>{armaRasgos(arma, serie)}</span>
    </span>
  );
};

/** En el recuadro de un arma del arcón: su tipo, sus rasgos y quién la lleva. */
export function ArmaLinea({ it }: { it: Item }) {
  const a = armaDeObjeto(it);
  if (!a) return null;
  return (
    <p class="arma-linea">
      <ArmaTipo arma={a} />
      <small>{t('ficha.arma.de_clase', { clases: clasesDe(a) })}</small>
    </p>
  );
}
