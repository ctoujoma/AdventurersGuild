import { Icon } from './icons';
import type { Tip } from './tips';
import { faustoLook, moodOf, Speaker, Typed, VOICE } from './Speaker';
import { t } from '../textos';

interface Props {
  tip: Tip;
  onOk: () => void;
  /** Lo que propone, si propone algo. */
  onReto: () => void;
  onOff: () => void;
}

/** Una nota del cuaderno de Fausto: un consejo que dejó escrito, sin tapar la partida. */
export function UncleNote({ tip, onOk, onReto, onOff }: Props) {
  return (
    <aside
      key={tip.id}
      class={`notebook has-speaker ${tip.reto ? 'is-reto' : ''}`}
      role="status"
      aria-label={t('pantallas.unclenote.cuaderno_de_fausto')}
    >
      <Speaker
        look={faustoLook(moodOf(tip.text))}
        name={t('pantallas.tutorialnote.fausto')}
        charcoal
      />
      <span class="notebook-head">
        <Icon name="libro" size={12} /> {t('pantallas.unclenote.del_cuaderno_de_fausto')}
      </span>
      <Typed text={tip.text} voice={VOICE.fausto} />
      <div class="notebook-actions">
        {tip.reto && (
          <button class="btn btn-gold" onClick={onReto}>
            {t('palomar.primero.reta')}
          </button>
        )}
        <button class={`btn ${tip.reto ? 'btn-wood' : 'btn-gold'}`} onClick={onOk}>
          {t(tip.reto ? 'palomar.primero.no' : 'pantallas.unclenote.seguir')}
        </button>
        <button class="notebook-skip" onClick={onOff}>
          {t('pantallas.unclenote.no_leer_mas_notas')}
        </button>
      </div>
    </aside>
  );
}
