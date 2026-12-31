/**
 * Quien se une por el camino en una expedición (`unidos`), en el visor: su retrato se toca y sale cómo es, menos lo
 * que aún no se sabe (el rasgo oculto). En la de amigos, tocarlo dice además si lo quieres en tu gremio: marco
 * dorado si sí, en gris si no, y la marca de cada jugador que lo quiere. Al volver se sortea entre ellos.
 */
import { useEffect, useRef } from 'preact/hooks';
import { attr } from '../core/party';
import type { Facilities, Hero } from '../core/model';
import { CREST_COLORS, type CrestColor } from '../data/custom';
import { CLASS_NAMES } from '../data/labels';
import { t } from '../textos';
import { Icon } from './icons';
import { LifeBar } from './LifeBar';
import { Portrait } from './Portrait';
import { TraitChip } from './TraitChip';
import { heroFrame, lookOf, marksOf, memberOf } from './view';

/** Un jugador de los que van. */
export interface Jugador {
  id: string;
  nombre: string;
  /** Su inicial (o dos letras, si coincide con la de otro). */
  letras: string;
  /** El color de su escudo. */
  color: string;
}
export interface Quiere {
  /** Lo que ha dicho él (sin ello, nada aún). */
  mio?: boolean;
  /** Los que lo quieren. */
  quienes: Jugador[];
  /** Los nombres de los demás que lo quieren. */
  otros: { con: string; n: number };
  /** No le quedan camas. */
  lleno: boolean;
  onQuiere: (si: boolean) => void;
}

/** La marca de un jugador: el color de su escudo y su inicial. */
export function Marca({ nombre, letras, color }: Jugador) {
  const { field, dark } = CREST_COLORS[color as CrestColor] ?? CREST_COLORS.vino;
  return (
    <span
      class="marca"
      style={{ background: field, borderColor: dark }}
      title={nombre}
      aria-hidden="true"
    >
      {letras}
    </span>
  );
}

/** Su retrato en el grupo (`grande`: en el visor grande, solo el nombre y la vida). */
export function Unido({
  hero: h,
  abierto,
  quiere: q,
  grande,
  onAbre,
}: {
  hero: Hero;
  /** Se está viendo cómo es. */
  abierto: boolean;
  quiere?: Quiere | undefined;
  grande?: boolean;
  onAbre: (si: boolean) => void;
}) {
  const nombre = h.name.split(' ')[0]!;
  const toca = () => {
    if (!q) return onAbre(!abierto);
    // (Si ya había contestado, el primer toque solo enseña cómo es.)
    if (abierto || q.mio === undefined) q.onQuiere(!q.mio);
    onAbre(true);
  };
  const estado = q?.mio === undefined ? '' : q.mio ? 'is-mio' : 'is-no';
  const marcas = q && (
    <span class="marcas">
      {q.quienes.map((x) => (
        <Marca key={x.id} {...x} />
      ))}
    </span>
  );
  const tag = <span class="exp-guest-tag">{t('expediciones.expeditionview.nuevo')}</span>;
  return (
    <button
      type="button"
      class={`${grande ? 'exp-big-member' : 'exp-member'} is-guest ${estado}`}
      aria-expanded={abierto}
      aria-label={
        q
          ? t('expediciones.unido.toca', {
              nombre: h.name,
              mio: q.mio === undefined ? 'nada' : q.mio ? 'si' : 'no',
              con: q.otros.con,
              n: q.otros.n,
            })
          : t('expediciones.expeditionview.nuevo_ayuda', { nombre: h.name })
      }
      onClick={toca}
    >
      {grande ? (
        <>
          <span class="pick-name">
            {nombre} {tag}
          </span>
          {marcas}
        </>
      ) : (
        <>
          <span class="exp-cara">
            <Portrait
              look={lookOf(h)}
              marks={marksOf(h)}
              frame={heroFrame(h)}
              scale={1}
              alive={false}
            />
            {tag}
            {marcas}
          </span>
          <span class="pick-name">{nombre}</span>
        </>
      )}
      <LifeBar hero={h} />
    </button>
  );
}

const ATRIBUTOS = ['F', 'D', 'M'] as const;

/** Cómo es, y qué pasará con él al volver. */
export function FichaUnido({
  hero: h,
  fac,
  quiere: q,
  onCierra,
}: {
  hero: Hero;
  fac: Facilities;
  quiere?: Quiere | undefined;
  onCierra: () => void;
}) {
  const m = memberOf(h, fac);
  // Sale debajo de los retratos: que se vea entera.
  const caja = useRef<HTMLElement>(null);
  useEffect(() => caja.current?.scrollIntoView({ block: 'nearest' }), [h.id, q?.mio, q?.otros.n]);
  return (
    <section ref={caja} class="unido" aria-label={h.name}>
      <header>
        <b>{h.name}</b>
        <small>
          {t('ficha.habilidades.clase_nivel', { clase: CLASS_NAMES[h.cls][h.sex], n: h.lvl })}
        </small>
        <button
          type="button"
          class="btn-icon"
          aria-label={t('expediciones.expeditionview.cerrar')}
          onClick={onCierra}
        >
          <Icon name="close" size={10} />
        </button>
      </header>
      <p class="unido-cifras">
        {ATRIBUTOS.map((k) => (
          <span key={k}>
            {t(`expediciones.unido.atributo.${k}`)} <b>{attr(m, k)}</b>
          </span>
        ))}
        <span>
          <Icon name="coin" size={12} /> {t('expediciones.unido.pide', { n: h.fee })}
        </span>
      </p>
      <div class="chips">
        {h.traits.map((x) => (
          <TraitChip key={x.id} trait={x} sex={h.sex} />
        ))}
      </div>
      <p class="unido-luego" role="status">
        {!q
          ? t('expediciones.unido.al_volver')
          : q.mio
            ? t('expediciones.unido.quieres', { ...q.otros, sexo: h.sex })
            : t('expediciones.unido.no_quieres', { ...q.otros, sexo: h.sex })}
        {q?.mio && q.lleno && <> {t('expediciones.unido.sin_cama')}</>}
      </p>
    </section>
  );
}
