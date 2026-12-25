/**
 * La nota de Fausto en la pelea (R1: sin la leyenda «Qué para qué» ni las notas de la primera vez
 * de cada intención, que paraban la pelea; vuelven, si hace falta, con las reacciones de R3).
 */
import { t } from '../textos';
import { leccionesVistas } from './leyenda';
import { faustoLook, Speaker, Typed, VOICE } from './Speaker';

/** Lo que va entre asteriscos, en negrita (como en las notas del tutorial). */
function marked(text: string) {
  return text.split('*').map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part));
}

/**
 * Una nota de Fausto en la pelea: la pista de la cámara (T4.4), pequeña y en una esquina (no para
 * la pelea).
 */
export function NotaFausto({
  titulo,
  texto,
  onOk,
  pista,
}: {
  titulo: string;
  texto: string;
  onOk: () => void;
  pista?: boolean;
}) {
  return (
    <aside
      class={`notebook has-speaker fhelp-note ${pista ? 'is-pista' : 'is-pausa'}`}
      style={{ '--c': '#feae34' }}
      role="dialog"
      aria-label={titulo}
    >
      <Speaker look={faustoLook('serio')} name={t('pantallas.tutorialnote.fausto')} charcoal />
      <span class="notebook-head fhelp-note-head">{titulo}</span>
      <Typed text={texto} voice={VOICE.fausto} render={marked} />
      <div class="notebook-actions">
        <button class="btn btn-gold" onClick={onOk}>
          {t('peleas.nota.entendido')}
        </button>
      </div>
    </aside>
  );
}

/** La pista de la cámara: sale la primera pelea (lo visto se recuerda en este navegador). */
export const NOTA_CAMARA = 'f4-camara';
export const notaVista = (k: string): boolean => leccionesVistas().has(k);
