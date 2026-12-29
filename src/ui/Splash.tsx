import { useEffect, useState } from 'preact/hooks';
import splashUrl from '../assets/splash.webp';
import { t } from '../textos';
import { hideLoader } from './loader';

/**
 * Pantalla del desarrollador antes del título. La animación es `assets-src/splash-logo.gif`
 * convertida a WebP animado de una sola vuelta (se queda en el último fotograma).
 * El tiempo cuenta desde que la imagen ha cargado, y la salida empieza poco después del final.
 */
const ANIM = 3000;
/** Salida: fundido rápido mientras la imagen se estira hacia la pantalla. */
const OUT = 420;
/**
 * El WebP es de una sola vuelta y se queda quieto en el último fotograma. La salida empieza
 * un poco antes del final de la animación: así no se queda parado esperando el zoom.
 */
const HOLD = ANIM - 1300;
/** Si la imagen tarda demasiado en cargar, se pasa al título igualmente. */
const LOAD_TIMEOUT = 6000;

interface Props {
  /** Ya está todo preparado: hasta entonces sigue la pantalla de carga. */
  ready: boolean;
  onDone: () => void;
}

export function Splash({ ready, onDone }: Props) {
  const [phase, setPhase] = useState<'load' | 'in' | 'out'>('load');

  // Se va trayendo, pero no se pone hasta que se va a ver: la animación es de una sola vuelta.
  useEffect(() => {
    new Image().src = splashUrl;
  }, []);

  useEffect(() => {
    if (phase !== 'load') hideLoader();
    else if (!ready) return;
    const t =
      phase === 'load'
        ? setTimeout(() => setPhase('out'), LOAD_TIMEOUT)
        : phase === 'in'
          ? setTimeout(() => setPhase('out'), HOLD)
          : setTimeout(onDone, OUT);
    return () => clearTimeout(t);
  }, [phase, ready]);

  return (
    <div
      class={`splash splash-${phase}`}
      role="img"
      aria-label={t('pantallas.splash.presenta_el_desarrollador')}
      onClick={() => setPhase('out')}
    >
      {ready && (
        <img
          src={splashUrl}
          alt=""
          draggable={false}
          onLoad={() => setPhase((p) => (p === 'load' ? 'in' : p))}
        />
      )}
    </div>
  );
}
