import { useState } from 'preact/hooks';
import { t } from '../textos';

/**
 * Publicado, la invitación va como enlace a la página suelta del duelo (`/duelo/`): el amigo la abre
 * y ya está, sin tener el juego. Desde el disco, en desarrollo o metido en otra página, el código.
 */
const enlaceDe = (codigo: string): string | null => {
  if (import.meta.env.DEV || location.protocol !== 'https:' || window.top !== window) return null;
  const aqui = location.pathname.replace(/[^/]*$/, '');
  return `${location.origin}${aqui.endsWith('/duelo/') ? aqui : `${aqui}duelo/`}#${codigo}`;
};

/** Un código para mandar: se copia de un toque (o se comparte, en el móvil). */
export function Codigo({ codigo, invita }: { codigo: string; invita?: boolean }) {
  const [copiado, setCopiado] = useState(false);
  const enlace = invita ? enlaceDe(codigo) : null;
  const texto = enlace ?? codigo;
  const copia = async (campo: HTMLTextAreaElement | null) => {
    try {
      await navigator.clipboard.writeText(texto);
    } catch {
      // Sin permiso para el portapapeles (desde el disco, a veces): a la antigua.
      campo?.select();
      document.execCommand('copy');
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };
  return (
    <section class="duelo-codigo">
      <h2>
        {invita
          ? t(enlace ? 'duelo.conecta.paso1_enlace' : 'duelo.conecta.paso1')
          : t('duelo.conecta.devuelve')}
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
            void copia(e.currentTarget.closest('section')?.querySelector('textarea') ?? null)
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
        <button class="btn btn-gold" type="submit" disabled={ocupado || !texto.trim()}>
          {ocupado ? t('duelo.conecta.conectando') : t('duelo.conecta.conecta')}
        </button>
      </div>
    </form>
  );
}
