import { useState } from 'preact/hooks';
import { t } from '../textos';

/**
 * Quien invita lleva el juego instalado como app: un enlace le abriría la página encima de la que
 * espera, así que se le devuelve el código a pelo. Va detrás del suyo.
 */
const APP = '.app';
const instalada = () => matchMedia('(display-mode: standalone)').matches;
export const admiteEnlace = (codigoDelOtro: string) => !codigoDelOtro.includes(APP);

/**
 * Publicado, los códigos van como enlace a la página suelta del duelo (`/duelo/`): la invitación abre
 * el duelo (sin tener el juego) y la respuesta se la da sola a la pestaña que espera
 * (`platform/entrega.ts`). Desde el disco, en desarrollo o metido en otra página, el código.
 */
export const enlaceDe = (codigo: string): string | null => {
  if (import.meta.env.DEV || location.protocol !== 'https:' || window.top !== window) return null;
  const aqui = location.pathname.replace(/[^/]*$/, '');
  return `${location.origin}${aqui.endsWith('/duelo/') ? aqui : `${aqui}duelo/`}#${codigo}`;
};

export async function copia(texto: string, campo?: HTMLTextAreaElement | null): Promise<void> {
  try {
    await navigator.clipboard.writeText(texto);
  } catch {
    // Sin permiso para el portapapeles (desde el disco, a veces): a la antigua.
    campo?.select();
    document.execCommand('copy');
  }
}

/** Un código para mandar: se copia de un toque (o se comparte, en el móvil). */
export function Codigo({
  codigo,
  invita,
  conEnlace = true,
}: {
  codigo: string;
  invita?: boolean;
  conEnlace?: boolean;
}) {
  const [copiado, setCopiado] = useState(false);
  const suyo = invita && instalada() ? codigo + APP : codigo;
  const enlace = conEnlace ? enlaceDe(suyo) : null;
  const texto = enlace ?? suyo;
  const alCopiar = async (campo: HTMLTextAreaElement | null) => {
    await copia(texto, campo);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };
  return (
    <section class="duelo-codigo">
      <h2>
        {invita
          ? t(enlace ? 'duelo.conecta.paso1_enlace' : 'duelo.conecta.paso1')
          : t(enlace ? 'duelo.conecta.devuelve_enlace' : 'duelo.conecta.devuelve')}
      </h2>
      <textarea
        readOnly
        rows={4}
        value={texto}
        aria-label={t('duelo.conecta.copia')}
        onFocus={(e) => e.currentTarget.select()}
      />
      <div class="duelo-botones">
        <button
          class="btn btn-gold"
          onClick={(e) =>
            void alCopiar(e.currentTarget.closest('section')?.querySelector('textarea') ?? null)
          }
        >
          {copiado ? t('duelo.conecta.copiado') : t('duelo.conecta.copia')}
        </button>
        {'share' in navigator && (
          <button
            class="btn btn-wood"
            onClick={() => void navigator.share({ text: texto }).catch(() => {})}
          >
            {t('duelo.conecta.comparte')}
          </button>
        )}
      </div>
    </section>
  );
}

/** Donde se pega el código del otro. */
export function PegaCodigo({
  titulo,
  ocupado,
  onPega,
}: {
  titulo: string;
  ocupado?: boolean;
  onPega: (codigo: string) => void;
}) {
  const [texto, setTexto] = useState('');
  return (
    <form
      class="duelo-codigo"
      onSubmit={(e) => {
        e.preventDefault();
        onPega(texto);
      }}
    >
      <h2>{titulo}</h2>
      <textarea
        rows={4}
        value={texto}
        aria-label={titulo}
        autocomplete="off"
        spellcheck={false}
        onInput={(e) => setTexto(e.currentTarget.value)}
      />
      <div class="duelo-botones">
        {!ocupado && !texto.trim() && !!navigator.clipboard?.readText && (
          <button
            class="btn btn-gold"
            type="button"
            onClick={() =>
              void navigator.clipboard.readText().then(
                (x) => {
                  setTexto(x);
                  if (x.trim()) onPega(x);
                },
                () => {},
              )
            }
          >
            {t('duelo.conecta.pegar')}
          </button>
        )}
        <button
          class={`btn ${ocupado || texto.trim() ? 'btn-gold' : 'btn-wood'}`}
          type="submit"
          disabled={ocupado || !texto.trim()}
        >
          {ocupado ? t('duelo.conecta.conectando') : t('duelo.conecta.conecta')}
        </button>
      </div>
    </form>
  );
}
